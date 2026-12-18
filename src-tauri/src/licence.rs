// Nerdy licence keys, confirmed online once and then checked on the teacher's computer offline.
//
// The formats are written once in scripts/licence/format.mjs. A KEY ("NERDY-" + base64url(payload ‖ Ed25519 signature)) is
// made offline by the seller: an id, the first and last day, the teacher's name, signed by the seller's private key (only
// its public half is here). To be used, a key is ACTIVATED: the page sends it with this computer's code to the activation
// server (licence-server/), which ties the key to the first computer that asks and answers with a PROOF (the key's id, this
// computer, the day it checked, signed by the server's own key; its public half is here too). The page passes the proof
// here, which checks it and keeps it with the key.
//
// A proof is trusted for OFFLINE_DAYS after the server's check; the page checks again whenever it can (any day it is
// online), and past those days the app is read-only until it can ("check-needed"). A key works up to its last day, then
// GRACE_DAYS more ("grace"), then the app is read-only ("expired"). The page decides what each state allows (app/_licence/).
//
// Files in the app's data folder: licence.key, licence.proof, licence.seen (the latest day the app has seen, so setting the
// clock back does not bring a licence back; a proof sets it to the server's day), licence.lost (why the server took the
// licence away: freed, moved, blocked; shown on the activation screen).

use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use ed25519_dalek::{Signature, VerifyingKey};
use serde::Serialize;
use sha2::{Digest, Sha256};
use std::{fs, path::PathBuf};
use tauri::Manager;

/// The seller's public key (scripts/licence/keygen.mjs, 2026-12-17): keys are signed by its private half.
const PUBLIC_KEY: [u8; 32] = [
    0xf6, 0x8a, 0xad, 0xaf, 0x75, 0x55, 0x6f, 0x25, 0xc0, 0xae, 0x66, 0x3a, 0xa7, 0xb8, 0x70, 0x78, 0x6e, 0x1e, 0x5f, 0x45,
    0x48, 0x84, 0xd6, 0x67, 0xd4, 0x9e, 0x94, 0xf8, 0x0e, 0xea, 0x40, 0x0b,
];
/// The activation server's public key (scripts/licence/serverkey.mjs, 2026-12-18): proofs are signed by its private half.
const SERVER_PUBLIC: [u8; 32] = [
    0x7c, 0xef, 0xfd, 0xf1, 0x5b, 0xe1, 0x2d, 0x37, 0x2c, 0x16, 0xba, 0x13, 0xc4, 0xfd, 0x33, 0x4f, 0xc8, 0x1f, 0x0b, 0xb3,
    0x01, 0x8d, 0x11, 0x2b, 0x76, 0x78, 0xdd, 0x79, 0x38, 0x70, 0x95, 0x72,
];
const PREFIX: &str = "NERDY-";
const VERSION: u8 = 2;
const PROOF_VERSION: u8 = 1;
/// 2026-01-01 as days since 1970-01-01: licence days count from here
const EPOCH_DAY: i64 = 20454;
pub const GRACE_DAYS: i64 = 14;
pub const OFFLINE_DAYS: i64 = 30;
const B32: &[u8; 32] = b"0123456789ABCDEFGHJKMNPQRSTVWXYZ";

#[derive(Debug, Clone, PartialEq)]
pub struct Licence {
    pub id: [u8; 8],
    pub issued: i64,
    pub expires: i64,
    pub name: String,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum KeyError {
    /// not a Nerdy key at all (cut short when copied, another text)
    Format,
    /// shaped like a key, but not signed by us (made up, or changed)
    Signature,
}

fn verify(public: &[u8; 32], payload: &[u8], sig: &[u8]) -> bool {
    let (Ok(key), Ok(sig)) = (VerifyingKey::from_bytes(public), Signature::from_slice(sig)) else { return false };
    key.verify_strict(payload, &sig).is_ok()
}

/// Reads and checks a key's text (spaces and line breaks ignored, as a chat app may wrap it).
pub fn read_key(text: &str, public: &[u8; 32]) -> Result<Licence, KeyError> {
    let s: String = text.chars().filter(|c| !c.is_whitespace()).collect();
    let body = match s.get(..PREFIX.len()) {
        Some(p) if p.eq_ignore_ascii_case(PREFIX) => &s[PREFIX.len()..],
        _ => return Err(KeyError::Format),
    };
    let bytes = URL_SAFE_NO_PAD.decode(body.trim_end_matches('=')).map_err(|_| KeyError::Format)?;
    if bytes.len() < 15 + 64 {
        return Err(KeyError::Format);
    }
    let (payload, sig) = bytes.split_at(bytes.len() - 64);
    if payload[0] != VERSION || payload.len() != 14 + payload[13] as usize {
        return Err(KeyError::Format);
    }
    if !verify(public, payload, sig) {
        return Err(KeyError::Signature);
    }
    let mut id = [0u8; 8];
    id.copy_from_slice(&payload[1..9]);
    Ok(Licence {
        id,
        issued: u16::from_be_bytes([payload[9], payload[10]]) as i64,
        expires: u16::from_be_bytes([payload[11], payload[12]]) as i64,
        name: String::from_utf8(payload[14..].to_vec()).map_err(|_| KeyError::Format)?,
    })
}

#[derive(Debug, Clone, PartialEq)]
pub struct Proof {
    pub id: [u8; 8],
    pub machine: [u8; 5],
    /// the day the server checked (licence days)
    pub checked: i64,
}

/// Reads a proof from the activation server; None if it is not one, or not signed by the server.
pub fn read_proof(text: &str, server: &[u8; 32]) -> Option<Proof> {
    let bytes = URL_SAFE_NO_PAD.decode(text.trim().trim_end_matches('=')).ok()?;
    if bytes.len() != 16 + 64 || bytes[0] != PROOF_VERSION {
        return None;
    }
    let (payload, sig) = bytes.split_at(16);
    if !verify(server, payload, sig) {
        return None;
    }
    let mut id = [0u8; 8];
    id.copy_from_slice(&payload[1..9]);
    let mut machine = [0u8; 5];
    machine.copy_from_slice(&payload[9..14]);
    Some(Proof { id, machine, checked: u16::from_be_bytes([payload[14], payload[15]]) as i64 })
}

/// The computer's 5 bytes, from its MachineGuid (or another id of the system).
pub fn machine_bytes(id: &str) -> [u8; 5] {
    let hash = Sha256::digest(format!("nerdy-machine-v1:{}", id.trim().to_lowercase()).as_bytes());
    let mut out = [0u8; 5];
    out.copy_from_slice(&hash[..5]);
    out
}

/// "XXXX-XXXX": sent to the server, shown to the teacher and in the seller's key maker
pub fn machine_code(bytes: &[u8; 5]) -> String {
    let n = bytes.iter().fold(0u64, |n, b| (n << 8) | *b as u64);
    let s: String = (0..8).rev().map(|i| B32[((n >> (i * 5)) & 31) as usize] as char).collect();
    format!("{}-{}", &s[..4], &s[4..])
}

#[cfg(windows)]
fn system_id() -> Option<String> {
    use winreg::{enums::*, RegKey};
    RegKey::predef(HKEY_LOCAL_MACHINE)
        .open_subkey_with_flags(r"SOFTWARE\Microsoft\Cryptography", KEY_READ | KEY_WOW64_64KEY)
        .and_then(|k| k.get_value::<String, _>("MachineGuid"))
        .ok()
        .filter(|s| !s.trim().is_empty())
}

#[cfg(not(windows))]
fn system_id() -> Option<String> {
    ["/etc/machine-id", "/var/lib/dbus/machine-id"]
        .iter()
        .find_map(|p| fs::read_to_string(p).ok())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

fn this_machine() -> [u8; 5] {
    let id = system_id()
        .or_else(|| std::env::var("COMPUTERNAME").ok())
        .or_else(|| std::env::var("HOSTNAME").ok())
        .unwrap_or_default();
    machine_bytes(&id)
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    /// "none" | "invalid" | "other-machine" | "active" | "grace" | "expired" | "check-needed"
    pub state: &'static str,
    /// this computer's code
    pub machine: String,
    pub name: Option<String>,
    /// days since 1970-01-01 (UTC): first and last day of the key
    pub issued: Option<i64>,
    pub expires: Option<i64>,
    /// days to the last day (negative once past it)
    pub days_left: Option<i64>,
    pub grace_days: i64,
    /// the key kept here, for the page to check it again online
    pub key: Option<String>,
    /// the day the server last confirmed it (days since 1970)
    pub checked: Option<i64>,
    /// days the app may still go without a check (negative once past)
    pub offline_left: Option<i64>,
    pub offline_days: i64,
    /// why the server took the licence away: "freed" | "moved" | "blocked"
    pub lost: Option<String>,
}

/// The state of a key and its proof on a computer on a day (`today` in licence days).
pub fn status_of(key: Option<&str>, proof: Option<&str>, machine: &[u8; 5], today: i64, master: &[u8; 32], server: &[u8; 32]) -> Status {
    let mut s = Status {
        state: "none",
        machine: machine_code(machine),
        name: None,
        issued: None,
        expires: None,
        days_left: None,
        grace_days: GRACE_DAYS,
        key: None,
        checked: None,
        offline_left: None,
        offline_days: OFFLINE_DAYS,
        lost: None,
    };
    let Some(text) = key.filter(|t| !t.trim().is_empty()) else { return s };
    let Ok(l) = read_key(text, master) else {
        s.state = "invalid";
        return s;
    };
    s.name = Some(l.name.clone());
    s.issued = Some(l.issued + EPOCH_DAY);
    s.expires = Some(l.expires + EPOCH_DAY);
    s.key = Some(text.to_string());
    // a key never confirmed by the server (or whose proof is not its own) is not activated
    let Some(p) = proof.and_then(|t| read_proof(t, server)).filter(|p| p.id == l.id) else { return s };
    if &p.machine != machine {
        s.state = "other-machine";
        return s;
    }
    let left = l.expires - today;
    let offline_left = p.checked + OFFLINE_DAYS - today;
    s.days_left = Some(left);
    s.checked = Some(p.checked + EPOCH_DAY);
    s.offline_left = Some(offline_left);
    s.state = state_for(left, offline_left);
    s
}

/// An activated key's state from the days to its last day and the days it may still go without a check. Ended beats a
/// missing check, so a read-only app says why.
pub fn state_for(left: i64, offline_left: i64) -> &'static str {
    if left < -GRACE_DAYS {
        "expired"
    } else if offline_left < 0 {
        "check-needed"
    } else if left >= 0 {
        "active"
    } else {
        "grace"
    }
}

fn real_today() -> i64 {
    let secs = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0);
    secs / 86400 - EPOCH_DAY
}

fn folder(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

/// today, never earlier than a day the app has already seen (the clock set back)
fn today(dir: &PathBuf) -> i64 {
    let seen_file = dir.join("licence.seen");
    let seen = fs::read_to_string(&seen_file).ok().and_then(|s| s.trim().parse::<i64>().ok()).unwrap_or(i64::MIN);
    let now = real_today();
    if now > seen {
        let _ = fs::write(&seen_file, now.to_string());
        now
    } else {
        seen
    }
}

fn read(dir: &PathBuf, name: &str) -> Option<String> {
    fs::read_to_string(dir.join(name)).ok().filter(|s| !s.trim().is_empty())
}

fn current(dir: &PathBuf) -> Status {
    let mut s = status_of(read(dir, "licence.key").as_deref(), read(dir, "licence.proof").as_deref(), &this_machine(), today(dir), &PUBLIC_KEY, &SERVER_PUBLIC);
    s.lost = read(dir, "licence.lost").map(|t| t.trim().to_string());
    s
}

#[tauri::command]
pub fn licence_status(app: tauri::AppHandle) -> Result<Status, String> {
    Ok(current(&folder(&app)?))
}

/// Why a key typed in cannot be used, before asking the server: "format" | "signature" | "expired"
pub fn key_error(key: &str, today: i64, master: &[u8; 32]) -> Option<&'static str> {
    match read_key(key, master) {
        Err(KeyError::Format) => Some("format"),
        Err(KeyError::Signature) => Some("signature"),
        Ok(l) if today > l.expires + GRACE_DAYS => Some("expired"),
        Ok(_) => None,
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Prepared {
    pub error: Option<&'static str>,
    /// this computer's code, to send to the server with the key
    pub machine: String,
}

/// Checks a key typed in (offline) before the page sends it to the server.
#[tauri::command]
pub fn licence_prepare(key: String) -> Prepared {
    Prepared { error: key_error(&key, real_today(), &PUBLIC_KEY), machine: machine_code(&this_machine()) }
}

/// Whether a proof from the server belongs to this key and this computer.
pub fn proof_fits(key: &str, proof: &str, machine: &[u8; 5], master: &[u8; 32], server: &[u8; 32]) -> Option<Proof> {
    let l = read_key(key, master).ok()?;
    read_proof(proof, server).filter(|p| p.id == l.id && &p.machine == machine)
}

fn keep(dir: &PathBuf, key: &str, p: &Proof, proof: &str) -> Result<(), String> {
    let clean: String = key.chars().filter(|c| !c.is_whitespace()).collect();
    fs::write(dir.join("licence.key"), clean).map_err(|e| e.to_string())?;
    fs::write(dir.join("licence.proof"), proof.trim()).map_err(|e| e.to_string())?;
    // the server's day: also the way back from a clock once set too far ahead
    fs::write(dir.join("licence.seen"), p.checked.to_string()).map_err(|e| e.to_string())?;
    let _ = fs::remove_file(dir.join("licence.lost"));
    Ok(())
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Activation {
    pub ok: bool,
    /// why it was refused: "format" | "signature" | "expired" | "proof"
    pub error: Option<&'static str>,
    pub status: Status,
}

/// Keeps a key with the server's proof that it is activated on this computer. A refused one leaves the licence already
/// there untouched.
#[tauri::command]
pub fn licence_activate(app: tauri::AppHandle, key: String, proof: String) -> Result<Activation, String> {
    let dir = folder(&app)?;
    let machine = this_machine();
    let error = key_error(&key, real_today(), &PUBLIC_KEY);
    let fits = proof_fits(&key, &proof, &machine, &PUBLIC_KEY, &SERVER_PUBLIC);
    match (error, fits) {
        (None, Some(p)) => {
            keep(&dir, &key, &p, &proof)?;
            Ok(Activation { ok: true, error: None, status: current(&dir) })
        }
        (error, _) => Ok(Activation { ok: false, error: error.or(Some("proof")), status: current(&dir) }),
    }
}

/// A new proof from a check: kept if it fits the key kept here and this computer.
#[tauri::command]
pub fn licence_confirm(app: tauri::AppHandle, proof: String) -> Result<Status, String> {
    let dir = folder(&app)?;
    let key = read(&dir, "licence.key").ok_or("no licence key")?;
    let p = proof_fits(&key, &proof, &this_machine(), &PUBLIC_KEY, &SERVER_PUBLIC).ok_or("the proof does not fit this licence")?;
    keep(&dir, &key, &p, &proof)?;
    Ok(current(&dir))
}

/// The server took the licence away (freed for another computer, moved, blocked): the key and its proof are removed, and
/// the reason kept for the activation screen.
#[tauri::command]
pub fn licence_drop(app: tauri::AppHandle, reason: String) -> Result<Status, String> {
    let dir = folder(&app)?;
    let reason = match reason.as_str() {
        "freed" | "moved" | "blocked" => reason,
        _ => return Err("unknown reason".into()),
    };
    let _ = fs::remove_file(dir.join("licence.proof"));
    let _ = fs::remove_file(dir.join("licence.key"));
    fs::write(dir.join("licence.lost"), reason).map_err(|e| e.to_string())?;
    Ok(current(&dir))
}

#[cfg(test)]
mod tests {
    use super::*;

    // made with scripts/licence/format.mjs + signer.mjs from THROWAWAY key pairs (not the real ones)
    const TEST_MASTER: [u8; 32] = [
        0x19, 0xff, 0x4f, 0xf9, 0x77, 0xff, 0xd0, 0x43, 0xe0, 0x37, 0x63, 0x08, 0x73, 0x07, 0xb4, 0x28, 0x80, 0xc6, 0xb0,
        0xe6, 0xc9, 0x5a, 0x1a, 0xb8, 0xfa, 0x27, 0x42, 0xf7, 0x04, 0x34, 0x7f, 0x96,
    ];
    const TEST_SERVER: [u8; 32] = [
        0x30, 0x69, 0xb5, 0x87, 0x44, 0x2b, 0xfc, 0xb6, 0x7a, 0x2e, 0x5e, 0xf3, 0xae, 0x4d, 0xe3, 0x0e, 0x5d, 0x8e, 0x1d,
        0xa3, 0xf9, 0x3a, 0x44, 0xd6, 0xd0, 0x78, 0xd7, 0x32, 0x1c, 0x5c, 0xae, 0xe8,
    ];
    const GOOD: &str = "NERDY-AgEjRWeJq83vAWMC0BTYo9it2YXYryDYqNmGINi52YTZikUA56rVJaNnDSu_WQ2QRholGC-Wye7F2sf84PVcBeltBTGJV24K2QLNXyAArJrhCBYwDMGpyiDKH49WMP75JAs";
    const TAMPERED: &str = "NERDY-AgEjRWeJq83vAWMC0BTYo9itAYXYryDYqNmGINi52YTZikUA56rVJaNnDSu_WQ2QRholGC-Wye7F2sf84PVcBeltBTGJV24K2QLNXyAArJrhCBYwDMGpyiDKH49WMP75JAs";
    const PROOF: &str = "AQEjRWeJq83vGqmAO9wBY-k9Vi0As1dlPUhigDXpO9q2MYi2wjXFZ_4nN8HwZkHUzFnPHjEeCKo3qVt2tbthK9YMOxFW0kSwwC8YvN7Kkg0"; // checked 2026-12-22
    const PROOF_OTHER_MACHINE: &str = "AQEjRWeJq83viErfKC4BY8XPB4ORk9c6UrZSrOKmvpQN5PQ8xbdxBRbh7NaFb9lOROYq6aw_MqN-FE7MtOt6YplpO-Ql9RB1p-w8UogB1Qs";
    const PROOF_OTHER_KEY: &str = "Af7cuph2VDIQGqmAO9wBY53HqNCfAYRWlcAlow943K9-1y2ynWyFan7iVy9yi6gnGNiDPWk2VcHrPsssTs6-QRA7hYXSIkbRQrra6l0y0wY";
    const PROOF_BY_MASTER: &str = "AQEjRWeJq83vGqmAO9wBY4WTNj3jaGyWz7-gIThxjiGJYVhj8KnYaQNXetEjgPedLYBZTD_dadnJ72Xv3I90I0fy_nxRgz9Q4Syu-Q5CrgI";
    const GUID: &str = "3F2504E0-4F89-11D3-9A0C-0305E82C3301";
    const MACHINE_CODE: &str = "3AMR-0EYW";
    const ISSUED: i64 = 355; // 2026-12-22, also the proof's day
    const EXPIRES: i64 = 720; // 2027-12-22

    fn m() -> [u8; 5] {
        machine_bytes(GUID)
    }
    fn st(key: Option<&str>, proof: Option<&str>, day: i64) -> Status {
        status_of(key, proof, &m(), day, &TEST_MASTER, &TEST_SERVER)
    }

    #[test]
    fn machine_code_is_the_one_the_server_decodes() {
        assert_eq!(machine_code(&m()), MACHINE_CODE);
        assert_eq!(machine_bytes(&GUID.to_lowercase()), m());
    }

    #[test]
    fn reads_a_key_made_by_the_seller_tool() {
        let l = read_key(GOOD, &TEST_MASTER).unwrap();
        assert_eq!(l.name, "أحمد بن علي");
        assert_eq!((l.issued, l.expires), (ISSUED, EXPIRES));
        assert_eq!(l.id, [0x01, 0x23, 0x45, 0x67, 0x89, 0xab, 0xcd, 0xef]);
    }

    #[test]
    fn a_key_wrapped_by_a_chat_app_still_reads() {
        let wrapped = format!("  nerdy-{}\n{} ", &GOOD[6..40], &GOOD[40..]);
        assert!(read_key(&wrapped, &TEST_MASTER).is_ok());
    }

    #[test]
    fn refuses_changed_made_up_and_cut_keys() {
        assert_eq!(read_key(TAMPERED, &TEST_MASTER), Err(KeyError::Signature));
        assert_eq!(read_key(GOOD, &PUBLIC_KEY), Err(KeyError::Signature)); // signed by another key pair
        assert_eq!(read_key(&GOOD[..60], &TEST_MASTER), Err(KeyError::Format));
        assert_eq!(read_key("hello", &TEST_MASTER), Err(KeyError::Format));
        assert_eq!(read_key("NERDY-", &TEST_MASTER), Err(KeyError::Format));
        assert_eq!(read_key("", &TEST_MASTER), Err(KeyError::Format));
    }

    #[test]
    fn reads_only_the_servers_proofs() {
        let p = read_proof(PROOF, &TEST_SERVER).unwrap();
        assert_eq!((p.machine, p.checked), (m(), ISSUED));
        assert_eq!(read_proof(PROOF_BY_MASTER, &TEST_SERVER), None);
        assert_eq!(read_proof(PROOF, &SERVER_PUBLIC), None);
        assert_eq!(read_proof("abc", &TEST_SERVER), None);
        assert!(proof_fits(GOOD, PROOF, &m(), &TEST_MASTER, &TEST_SERVER).is_some());
        assert!(proof_fits(GOOD, PROOF_OTHER_MACHINE, &m(), &TEST_MASTER, &TEST_SERVER).is_none());
        assert!(proof_fits(GOOD, PROOF_OTHER_KEY, &m(), &TEST_MASTER, &TEST_SERVER).is_none());
    }

    #[test]
    fn states() {
        assert_eq!(st(None, None, ISSUED).state, "none");
        assert_eq!(st(Some("  "), Some(PROOF), ISSUED).state, "none");
        assert_eq!(st(Some("NERDY-xyz"), Some(PROOF), ISSUED).state, "invalid");
        // a key without its proof is not activated (but its name is known)
        let unproven = st(Some(GOOD), None, ISSUED);
        assert_eq!((unproven.state, unproven.name.as_deref()), ("none", Some("أحمد بن علي")));
        assert_eq!(st(Some(GOOD), Some(PROOF_OTHER_KEY), ISSUED).state, "none");
        assert_eq!(st(Some(GOOD), Some(PROOF_BY_MASTER), ISSUED).state, "none");
        // the app's data copied to another computer
        assert_eq!(st(Some(GOOD), Some(PROOF_OTHER_MACHINE), ISSUED).state, "other-machine");
        let first = st(Some(GOOD), Some(PROOF), ISSUED);
        assert_eq!((first.state, first.days_left, first.offline_left), ("active", Some(365), Some(30)));
        assert_eq!(first.checked, Some(ISSUED + EPOCH_DAY));
        assert_eq!(first.key.as_deref(), Some(GOOD));
    }

    #[test]
    fn thirty_days_offline_then_a_check_is_needed() {
        assert_eq!(st(Some(GOOD), Some(PROOF), ISSUED + OFFLINE_DAYS).state, "active");
        let late = st(Some(GOOD), Some(PROOF), ISSUED + OFFLINE_DAYS + 1);
        assert_eq!((late.state, late.offline_left), ("check-needed", Some(-1)));
    }

    #[test]
    fn end_of_the_year() {
        assert_eq!(state_for(0, 10), "active");
        assert_eq!(state_for(-1, 10), "grace");
        assert_eq!(state_for(-GRACE_DAYS, 10), "grace");
        assert_eq!(state_for(-GRACE_DAYS - 1, 10), "expired");
        assert_eq!(state_for(-GRACE_DAYS - 1, -5), "expired");
        assert_eq!(state_for(100, -1), "check-needed");
        assert_eq!(st(Some(GOOD), Some(PROOF), EXPIRES + GRACE_DAYS + 1).state, "expired");
    }
    #[test]
    fn typing_a_key_in() {
        assert_eq!(key_error(GOOD, ISSUED, &TEST_MASTER), None);
        assert_eq!(key_error(TAMPERED, ISSUED, &TEST_MASTER), Some("signature"));
        assert_eq!(key_error("NERDY-abc", ISSUED, &TEST_MASTER), Some("format"));
        assert_eq!(key_error(GOOD, EXPIRES + GRACE_DAYS + 1, &TEST_MASTER), Some("expired"));
        assert_eq!(key_error(GOOD, EXPIRES + 5, &TEST_MASTER), None); // in its grace: still taken
    }

    #[test]
    fn epoch_is_2026_01_01() {
        // 2000-01-01 is day 10957 since 1970; 26 years with 7 leap days later
        assert_eq!(EPOCH_DAY, 10957 + 26 * 365 + 7);
    }
}
