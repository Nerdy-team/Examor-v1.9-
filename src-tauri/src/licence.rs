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
// The clock: the app keeps the latest day it has seen. A clock behind it by more than CLOCK_SLACK_DAYS makes the app
// read-only ("clock") until the date is right again, so setting the clock back (with the server blocked) cannot stop the
// licence's days from running. That day is kept with a check mark tied to this computer; a licence whose day is missing
// or changed by hand needs a check online first ("check-needed"). (The mark's secret is in this program: it stops editing
// by hand, not someone who takes the program apart.)
//
// The server takes a licence away only with a REFUSAL it signed (freed, moved, blocked) for this key, this computer and
// the nonce the page has just sent with its check: a fake server or a network in the middle cannot.
//
// Files in the app's data folder: licence.key, licence.proof, licence.seen (the latest day seen, with its mark; a proof
// sets it to the server's day), licence.lost (why the server took the licence away: freed, moved, blocked; shown on the
// activation screen).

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

// The practice setup and the licence tests (scripts/licence/sandbox.mjs, scripts/licence/test/) run a DEVELOPMENT build
// against a local activation server with throwaway keys: NERDY_TEST_MASTER and NERDY_TEST_SERVER (64 hex digits) replace
// the two public keys, NERDY_TEST_MACHINE pretends to be another computer (its own code and its own licence files). Only in
// a debug build: a release build has none of this, so a sold copy never takes a test key.
fn master_key() -> [u8; 32] {
    test_key("NERDY_TEST_MASTER").unwrap_or(PUBLIC_KEY)
}
fn server_key() -> [u8; 32] {
    test_key("NERDY_TEST_SERVER").unwrap_or(SERVER_PUBLIC)
}
#[cfg(debug_assertions)]
fn test_key(var: &str) -> Option<[u8; 32]> {
    let h = std::env::var(var).ok()?;
    if h.len() != 64 || !h.is_ascii() {
        return None;
    }
    let mut out = [0u8; 32];
    for (i, b) in out.iter_mut().enumerate() {
        *b = u8::from_str_radix(&h[2 * i..2 * i + 2], 16).ok()?;
    }
    Some(out)
}
#[cfg(not(debug_assertions))]
fn test_key(_: &str) -> Option<[u8; 32]> {
    None
}
#[cfg(debug_assertions)]
fn test_machine() -> Option<String> {
    std::env::var("NERDY_TEST_MACHINE").ok().map(|m| m.trim().to_string()).filter(|m| !m.is_empty())
}
#[cfg(not(debug_assertions))]
fn test_machine() -> Option<String> {
    None
}

const PREFIX: &str = "NERDY-";
const VERSION: u8 = 2;
const PROOF_VERSION: u8 = 3;
const REFUSAL_VERSION: u8 = 4;
/// a computer's code: 10 bytes (scripts/licence/format.mjs says why not fewer)
const MACHINE_BYTES: usize = 10;
pub type Machine = [u8; MACHINE_BYTES];
const REASONS: [&str; 3] = ["freed", "moved", "blocked"];
/// a clock this many days behind the latest day seen is still taken (a clock a little off around midnight)
pub const CLOCK_SLACK_DAYS: i64 = 1;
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
    pub machine: Machine,
    /// the day the server checked (licence days)
    pub checked: i64,
}

/// Reads a proof from the activation server; None if it is not one, or not signed by the server.
pub fn read_proof(text: &str, server: &[u8; 32]) -> Option<Proof> {
    let bytes = URL_SAFE_NO_PAD.decode(text.trim().trim_end_matches('=')).ok()?;
    if bytes.len() != 21 + 64 || bytes[0] != PROOF_VERSION {
        return None;
    }
    let (payload, sig) = bytes.split_at(21);
    if !verify(server, payload, sig) {
        return None;
    }
    let mut id = [0u8; 8];
    id.copy_from_slice(&payload[1..9]);
    let mut machine = [0u8; MACHINE_BYTES];
    machine.copy_from_slice(&payload[9..19]);
    Some(Proof { id, machine, checked: u16::from_be_bytes([payload[19], payload[20]]) as i64 })
}

#[derive(Debug, Clone, PartialEq)]
pub struct Refusal {
    pub id: [u8; 8],
    pub machine: Machine,
    pub reason: &'static str,
    pub nonce: [u8; 16],
}

/// Reads a refusal from the activation server; None if it is not one, or not signed by the server.
pub fn read_refusal(text: &str, server: &[u8; 32]) -> Option<Refusal> {
    let bytes = URL_SAFE_NO_PAD.decode(text.trim().trim_end_matches('=')).ok()?;
    if bytes.len() != 36 + 64 || bytes[0] != REFUSAL_VERSION {
        return None;
    }
    let (payload, sig) = bytes.split_at(36);
    if !verify(server, payload, sig) {
        return None;
    }
    let reason = *REASONS.get((payload[19] as usize).checked_sub(1)?)?;
    let mut id = [0u8; 8];
    id.copy_from_slice(&payload[1..9]);
    let mut machine = [0u8; MACHINE_BYTES];
    machine.copy_from_slice(&payload[9..19]);
    let mut nonce = [0u8; 16];
    nonce.copy_from_slice(&payload[20..36]);
    Some(Refusal { id, machine, reason, nonce })
}

/// 32 hex digits -> 16 bytes
fn nonce_bytes(hex: &str) -> Option<[u8; 16]> {
    if hex.len() != 32 || !hex.is_ascii() {
        return None;
    }
    let mut out = [0u8; 16];
    for (i, b) in out.iter_mut().enumerate() {
        *b = u8::from_str_radix(&hex[2 * i..2 * i + 2], 16).ok()?;
    }
    Some(out)
}

/// The reason of a refusal, if the server signed it for this key, this computer and this nonce (and this reason).
pub fn refusal_fits(key: &str, refusal: &str, reason: &str, nonce: &str, machine: &Machine, master: &[u8; 32], server: &[u8; 32]) -> Option<&'static str> {
    let l = read_key(key, master).ok()?;
    let nonce = nonce_bytes(nonce)?;
    read_refusal(refusal, server).filter(|r| r.id == l.id && &r.machine == machine && r.nonce == nonce && r.reason == reason).map(|r| r.reason)
}

/// The computer's 10 bytes, from its MachineGuid (or another id of the system).
pub fn machine_bytes(id: &str) -> Machine {
    let hash = Sha256::digest(format!("nerdy-machine-v2:{}", id.trim().to_lowercase()).as_bytes());
    let mut out = [0u8; MACHINE_BYTES];
    out.copy_from_slice(&hash[..MACHINE_BYTES]);
    out
}

/// "XXXX-XXXX-XXXX-XXXX": sent to the server, shown to the teacher and in the seller's key maker
pub fn machine_code(bytes: &Machine) -> String {
    let n = bytes.iter().fold(0u128, |n, b| (n << 8) | *b as u128);
    let s: String = (0..16).rev().map(|i| B32[((n >> (i * 5)) & 31) as usize] as char).collect();
    format!("{}-{}-{}-{}", &s[..4], &s[4..8], &s[8..12], &s[12..])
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

/// The system's UUID from the firmware's SMBIOS table (type 1, "System Information"), as 32 hex digits; None when the
/// table has none, or only a placeholder (all zeros, all FF, the generic one of some boards).
pub fn smbios_uuid(raw: &[u8]) -> Option<String> {
    // RawSMBIOSData: 4 bytes of versions, the table's length (u32), then the table: structures of {type, length, handle,
    // formatted bytes} each followed by its strings, ended by two zero bytes
    let len = u32::from_le_bytes(raw.get(4..8)?.try_into().ok()?) as usize;
    let table = raw.get(8..)?;
    let table = &table[..len.min(table.len())];
    const GENERIC: [u8; 16] = [0x00, 0x02, 0x00, 0x03, 0x00, 0x04, 0x00, 0x05, 0x00, 0x06, 0x00, 0x07, 0x00, 0x08, 0x00, 0x09];
    let mut i = 0;
    while i + 4 <= table.len() {
        let (kind, size) = (table[i], table[i + 1] as usize);
        if size < 4 || i + size > table.len() {
            return None;
        }
        if kind == 1 {
            let uuid = table.get(i + 8..i + 24).filter(|_| size >= 24)?;
            if uuid.iter().all(|&b| b == 0) || uuid.iter().all(|&b| b == 0xff) || uuid == GENERIC {
                return None;
            }
            return Some(uuid.iter().map(|b| format!("{b:02x}")).collect());
        }
        if kind == 127 {
            return None; // end of the table
        }
        let mut j = i + size;
        while j + 1 < table.len() && !(table[j] == 0 && table[j + 1] == 0) {
            j += 1;
        }
        i = j + 2;
    }
    None
}

#[cfg(windows)]
fn firmware_id() -> Option<String> {
    use windows_sys::Win32::System::SystemInformation::GetSystemFirmwareTable;
    const RSMB: u32 = u32::from_be_bytes(*b"RSMB");
    // SAFETY: a null buffer of size 0 only asks for the size; then a buffer of that size is filled
    let size = unsafe { GetSystemFirmwareTable(RSMB, 0, std::ptr::null_mut(), 0) };
    if size == 0 || size > 1 << 20 {
        return None;
    }
    let mut buf = vec![0u8; size as usize];
    let got = unsafe { GetSystemFirmwareTable(RSMB, 0, buf.as_mut_ptr(), size) };
    if got == 0 || got > size {
        return None;
    }
    smbios_uuid(&buf[..got as usize])
}

#[cfg(not(windows))]
fn firmware_id() -> Option<String> {
    let raw = fs::read_to_string("/sys/class/dmi/id/product_uuid").ok()?;
    let hex: String = raw.trim().chars().filter(|c| c.is_ascii_hexdigit()).collect::<String>().to_lowercase();
    (hex.len() == 32 && hex.chars().any(|c| c != '0') && hex.chars().any(|c| c != 'f')).then_some(hex)
}

/// This computer: its Windows MachineGuid (a registry value: copied easily) together with the firmware's system UUID
/// (on the motherboard: not copied by copying files or registry values), so one key's files and registry copied to
/// another computer do not make the same code.
fn this_machine() -> Machine {
    if let Some(name) = test_machine() {
        return machine_bytes(&format!("test-computer:{name}"));
    }
    let id = system_id()
        .or_else(|| std::env::var("COMPUTERNAME").ok())
        .or_else(|| std::env::var("HOSTNAME").ok())
        .unwrap_or_default();
    match firmware_id() {
        Some(fw) => machine_bytes(&format!("{id}|fw:{fw}")),
        None => machine_bytes(&id),
    }
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    /// "none" | "invalid" | "other-machine" | "active" | "grace" | "expired" | "check-needed" | "clock"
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
pub fn status_of(key: Option<&str>, proof: Option<&str>, machine: &Machine, today: i64, master: &[u8; 32], server: &[u8; 32]) -> Status {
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

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Clock {
    Ok,
    /// the clock is behind a day the app has already seen
    Back,
    /// the latest day seen is missing or was changed by hand
    Unknown,
}

/// The day to count with (never earlier than the latest day seen) and what the clock looks like.
pub fn clock_of(now: i64, seen: Option<i64>) -> (i64, Clock) {
    match seen {
        None => (now, Clock::Unknown),
        Some(s) if now >= s => (now, Clock::Ok),
        Some(s) if now >= s - CLOCK_SLACK_DAYS => (s, Clock::Ok),
        Some(s) => (s, Clock::Back),
    }
}

/// An activated licence with a clock set back is read-only until the date is right ("clock"); one whose latest day seen
/// is missing or changed needs a check online ("check-needed"). An ended one stays "expired".
pub fn with_clock(mut s: Status, clock: Clock) -> Status {
    match clock {
        Clock::Back if matches!(s.state, "active" | "grace" | "check-needed") => s.state = "clock",
        Clock::Unknown if matches!(s.state, "active" | "grace") => s.state = "check-needed",
        _ => {}
    }
    s
}

// The latest day seen, as kept in licence.seen: "<day>.<mark>", the mark tied to this computer. Its secret is only in this
// program: it stops the file being edited by hand.
const SEEN_SECRET: &[u8] = b"nerdy-seen-v1:9f3c1e7a52b84d06a1c7e2f5d8b3906e";

fn seen_mark(day: i64, machine: &Machine) -> String {
    let mut h = Sha256::new();
    h.update(SEEN_SECRET);
    h.update(machine);
    h.update(day.to_string().as_bytes());
    h.finalize()[..8].iter().map(|b| format!("{b:02x}")).collect()
}

pub fn seen_text(day: i64, machine: &Machine) -> String {
    format!("{day}.{}", seen_mark(day, machine))
}

/// the day kept in licence.seen, if its mark is right for this computer
pub fn read_seen(text: &str, machine: &Machine) -> Option<i64> {
    let (day, mark) = text.trim().split_once('.')?;
    let day: i64 = day.parse().ok()?;
    (mark == seen_mark(day, machine)).then_some(day)
}

fn real_today() -> i64 {
    let secs = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0);
    secs / 86400 - EPOCH_DAY
}

fn folder(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let mut dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    if let Some(name) = test_machine() {
        // a pretend computer keeps its own licence files
        let safe: String = name.chars().map(|c| if c.is_ascii_alphanumeric() { c } else { '_' }).collect();
        dir = dir.join(format!("test-computer-{safe}"));
    }
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

/// today, never earlier than a day the app has already seen, and what the clock looks like. A missing or changed
/// licence.seen is left as it is (only a proof from the server writes it again).
fn today(dir: &PathBuf, machine: &Machine) -> (i64, Clock) {
    let seen_file = dir.join("licence.seen");
    let seen = fs::read_to_string(&seen_file).ok().and_then(|s| read_seen(&s, machine));
    let now = real_today();
    let (day, clock) = clock_of(now, seen);
    if seen.is_some_and(|s| now > s) {
        let _ = fs::write(&seen_file, seen_text(now, machine));
    }
    (day, clock)
}

fn read(dir: &PathBuf, name: &str) -> Option<String> {
    fs::read_to_string(dir.join(name)).ok().filter(|s| !s.trim().is_empty())
}

fn current(dir: &PathBuf) -> Status {
    let machine = this_machine();
    let (day, clock) = today(dir, &machine);
    let mut s = with_clock(status_of(read(dir, "licence.key").as_deref(), read(dir, "licence.proof").as_deref(), &machine, day, &master_key(), &server_key()), clock);
    s.lost = read(dir, "licence.lost").map(|t| t.trim().to_string());
    s
}

/// The key kept on this computer and this computer's code (what the updater sends, update.rs); None without a key.
pub fn kept_key(app: &tauri::AppHandle) -> Result<Option<(String, String)>, String> {
    let dir = folder(app)?;
    Ok(read(&dir, "licence.key").map(|k| (k.trim().to_string(), machine_code(&this_machine()))))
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
    Prepared { error: key_error(&key, real_today(), &master_key()), machine: machine_code(&this_machine()) }
}

/// Whether a proof from the server belongs to this key and this computer.
pub fn proof_fits(key: &str, proof: &str, machine: &Machine, master: &[u8; 32], server: &[u8; 32]) -> Option<Proof> {
    let l = read_key(key, master).ok()?;
    read_proof(proof, server).filter(|p| p.id == l.id && &p.machine == machine)
}

fn keep(dir: &PathBuf, key: &str, p: &Proof, proof: &str) -> Result<(), String> {
    let clean: String = key.chars().filter(|c| !c.is_whitespace()).collect();
    fs::write(dir.join("licence.key"), clean).map_err(|e| e.to_string())?;
    fs::write(dir.join("licence.proof"), proof.trim()).map_err(|e| e.to_string())?;
    // the server's day: also the way back from a clock once set too far ahead
    fs::write(dir.join("licence.seen"), seen_text(p.checked, &p.machine)).map_err(|e| e.to_string())?;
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
    let error = key_error(&key, real_today(), &master_key());
    let fits = proof_fits(&key, &proof, &machine, &master_key(), &server_key());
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
    let p = proof_fits(&key, &proof, &this_machine(), &master_key(), &server_key()).ok_or("the proof does not fit this licence")?;
    // (an older proof than the one kept would set the latest day seen back)
    let kept = read(&dir, "licence.proof").and_then(|t| read_proof(&t, &server_key()));
    if kept.is_some_and(|k| k.id == p.id && k.checked > p.checked) {
        return Err("an older proof than the one kept".into());
    }
    keep(&dir, &key, &p, &proof)?;
    Ok(current(&dir))
}

/// The server took the licence away (freed for another computer, moved, blocked): the key and its proof are removed, and
/// the reason kept for the activation screen. Only with the server's signed refusal for this key, this computer and the
/// nonce the page sent with its check; anything else leaves the licence as it is.
#[tauri::command]
pub fn licence_drop(app: tauri::AppHandle, reason: String, refusal: String, nonce: String) -> Result<Status, String> {
    let dir = folder(&app)?;
    let key = read(&dir, "licence.key").ok_or("no licence key")?;
    let reason = refusal_fits(&key, &refusal, &reason, &nonce, &this_machine(), &master_key(), &server_key()).ok_or("the refusal is not the server's")?;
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
        0x7b, 0xf2, 0x52, 0xf2, 0xa6, 0x66, 0x36, 0x2b, 0x64, 0xbf, 0xb4, 0xa0, 0xd1, 0xbf, 0xd0, 0x86, 0x41, 0x88, 0xee,
        0x62, 0x7d, 0xe8, 0x8c, 0xcc, 0xeb, 0xf2, 0x54, 0x92, 0x89, 0x51, 0x6d, 0x24,
    ];
    const TEST_SERVER: [u8; 32] = [
        0x1d, 0xc2, 0x65, 0xe8, 0x6a, 0xf8, 0x9d, 0xd3, 0xc5, 0x1a, 0xbd, 0xfb, 0x88, 0x1f, 0x0f, 0x23, 0x3d, 0x38, 0xa7,
        0x2a, 0xea, 0x15, 0xa4, 0xe7, 0x56, 0x4c, 0x7f, 0xef, 0x79, 0x89, 0x67, 0x2f,
    ];
    const GOOD: &str = "NERDY-AgEjRWeJq83vAWMC0BTYo9it2YXYryDYqNmGINi52YTZisWSIGzsRn-ddjtRg7u39HpixfqPidi85sIrsaNcNU75hCaWy56I16x-o2uIBgvJrkGJrwTLrpBUSgOtjLq-ngU";
    const TAMPERED: &str = "NERDY-AgEjRWeJq83vAWMC0RTYo9it2YXYryDYqNmGINi52YTZisWSIGzsRn-ddjtRg7u39HpixfqPidi85sIrsaNcNU75hCaWy56I16x-o2uIBgvJrkGJrwTLrpBUSgOtjLq-ngU";
    const PROOF: &str = "AwEjRWeJq83vZFdTlsiW8j_mGAFjF8tMQefu2GYrrkLJjYmYMaQukAeJGfpWCkFFzeHBMKfEY-keu-J82DjrCW6KXm0KVK-gRb8juqYzKeul9gjkCg"; // checked 2026-12-22
    const PROOF_OTHER_MACHINE: &str = "AwEjRWeJq83vF4J6L4RU3Kyi3QFj6iStQEdhRkI7gWi5vo5uTzAzZB7MvFqegUh8pFM81z7hQDknq4Mgj_eFxsZHMD25m1ve2mqqoq4k4oEvX_TeDA";
    const PROOF_OTHER_KEY: &str = "A_7cuph2VDIQZFdTlsiW8j_mGAFjCfGAeSZWYgM0Hs5F5BopqkNzA1XxwjfVSeNoNd1XgW3enAZHxkIl05HNJCExwZWxxQQDkLGsd8MBYcKrBGlPDg";
    const PROOF_BY_MASTER: &str = "AwEjRWeJq83vZFdTlsiW8j_mGAFjGvMzZGH5yU7goAFcU8HXJADdwy2FZ7TS_8uVxgIbFYfyRIhCNWZwtIyQj2Jy8hch08w9Z4Ob_QxkFZsCfdd9Bg";
    const GUID: &str = "3F2504E0-4F89-11D3-9A0C-0305E82C3301";
    const MACHINE_CODE: &str = "CHBN-75P8-JVS3-ZSGR";
    const ISSUED: i64 = 355; // 2026-12-22, also the proof's day
    const EXPIRES: i64 = 720; // 2027-12-22

    fn m() -> Machine {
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

    // refusals: signed here with a throwaway server key made from a fixed seed
    fn refusal(signer: &ed25519_dalek::SigningKey, id: [u8; 8], machine: Machine, code: u8, nonce: [u8; 16]) -> String {
        use ed25519_dalek::Signer;
        let mut p = vec![REFUSAL_VERSION];
        p.extend_from_slice(&id);
        p.extend_from_slice(&machine);
        p.push(code);
        p.extend_from_slice(&nonce);
        let sig = signer.sign(&p);
        p.extend_from_slice(&sig.to_bytes());
        URL_SAFE_NO_PAD.encode(p)
    }

    #[test]
    fn only_the_servers_signed_refusal_takes_a_licence_away() {
        let server = ed25519_dalek::SigningKey::from_bytes(&[7u8; 32]);
        let fake = ed25519_dalek::SigningKey::from_bytes(&[8u8; 32]);
        let public = server.verifying_key().to_bytes();
        let id = [0x01, 0x23, 0x45, 0x67, 0x89, 0xab, 0xcd, 0xef];
        let nonce = [0x5au8; 16];
        let hex = "5a".repeat(16);
        let fits = |r: &str, reason: &str, n: &str| refusal_fits(GOOD, r, reason, n, &m(), &TEST_MASTER, &public);
        let good = refusal(&server, id, m(), 1, nonce);
        assert_eq!(fits(&good, "freed", &hex), Some("freed"));
        assert_eq!(fits(&refusal(&server, id, m(), 2, nonce), "moved", &hex), Some("moved"));
        assert_eq!(fits(&refusal(&server, id, m(), 3, nonce), "blocked", &hex), Some("blocked"));
        // another reason than the one signed, another nonce (an old refusal sent again), another computer, another key
        assert_eq!(fits(&good, "blocked", &hex), None);
        assert_eq!(fits(&good, "freed", &"00".repeat(16)), None);
        assert_eq!(fits(&refusal(&server, id, [1; MACHINE_BYTES], 1, nonce), "freed", &hex), None);
        assert_eq!(fits(&refusal(&server, [9; 8], m(), 1, nonce), "freed", &hex), None);
        // not signed by the server: a fake server, the seller's key, a changed one, nonsense
        assert_eq!(fits(&refusal(&fake, id, m(), 1, nonce), "freed", &hex), None);
        let mut bytes = URL_SAFE_NO_PAD.decode(&good).unwrap();
        bytes[19] = 3;
        assert_eq!(fits(&URL_SAFE_NO_PAD.encode(&bytes), "blocked", &hex), None);
        assert_eq!(fits(&refusal(&server, id, m(), 0, nonce), "freed", &hex), None);
        assert_eq!(fits(&refusal(&server, id, m(), 4, nonce), "freed", &hex), None);
        assert_eq!(fits("", "freed", &hex), None);
        assert_eq!(fits(PROOF, "freed", &hex), None);
        assert_eq!(fits(&good, "freed", "zz"), None);
    }

    #[test]
    fn a_clock_set_back_stops_the_licence() {
        assert_eq!(clock_of(400, Some(390)), (400, Clock::Ok));
        assert_eq!(clock_of(400, Some(400)), (400, Clock::Ok));
        assert_eq!(clock_of(399, Some(400)), (400, Clock::Ok)); // a day off: taken, counted from the day seen
        assert_eq!(clock_of(398, Some(400)), (400, Clock::Back));
        assert_eq!(clock_of(10, Some(400)), (400, Clock::Back));
        assert_eq!(clock_of(400, None), (400, Clock::Unknown));
        let active = st(Some(GOOD), Some(PROOF), ISSUED + 5);
        assert_eq!(with_clock(active.clone(), Clock::Ok).state, "active");
        assert_eq!(with_clock(active.clone(), Clock::Back).state, "clock");
        assert_eq!(with_clock(active, Clock::Unknown).state, "check-needed");
        assert_eq!(with_clock(st(Some(GOOD), Some(PROOF), EXPIRES + 2), Clock::Back).state, "clock"); // in its grace
        assert_eq!(with_clock(st(Some(GOOD), Some(PROOF), ISSUED + OFFLINE_DAYS + 3), Clock::Back).state, "clock");
        assert_eq!(with_clock(st(Some(GOOD), Some(PROOF), EXPIRES + GRACE_DAYS + 1), Clock::Back).state, "expired");
        assert_eq!(with_clock(st(None, None, ISSUED), Clock::Unknown).state, "none");
        assert_eq!(with_clock(st(Some(GOOD), Some(PROOF_OTHER_MACHINE), ISSUED), Clock::Back).state, "other-machine");
    }

    #[test]
    fn the_latest_day_seen_cannot_be_edited_by_hand() {
        let t = seen_text(400, &m());
        assert_eq!(read_seen(&t, &m()), Some(400));
        assert_eq!(read_seen(&format!(" {t}\n"), &m()), Some(400));
        let (_, mark) = t.split_once('.').unwrap();
        assert_eq!(read_seen(&format!("355.{mark}"), &m()), None); // the day changed, its mark kept
        assert_eq!(read_seen(&t, &[1; MACHINE_BYTES]), None); // copied from another computer
        assert_eq!(read_seen("400", &m()), None); // the old plain number
        assert_eq!(read_seen("", &m()), None);
        assert_eq!(read_seen("abc.def", &m()), None);
    }

    /// a raw SMBIOS table: header, a type 0 (BIOS) with its strings, a type 1 with `uuid`, the end
    fn smbios(uuid: [u8; 16]) -> Vec<u8> {
        let mut t = vec![0u8, 4, 0, 0];
        t.extend_from_slice(b"Vendor\0\0");
        let mut s1 = vec![1u8, 0x1b, 1, 0, 1, 2, 3, 4];
        s1.extend_from_slice(&uuid);
        s1.extend_from_slice(&[6, 5, 6]);
        t.extend_from_slice(&s1);
        t.extend_from_slice(b"Maker\0Model\0\0");
        t.extend_from_slice(&[127, 4, 2, 0, 0, 0]);
        let mut raw = vec![0u8, 3, 4, 0];
        raw.extend_from_slice(&(t.len() as u32).to_le_bytes());
        raw.extend_from_slice(&t);
        raw
    }

    #[test]
    fn reads_the_firmware_uuid() {
        let uuid = [0x4c, 0x4c, 0x45, 0x44, 0x00, 0x51, 0x38, 0x10, 0x80, 0x48, 0xb7, 0xc0, 0x4f, 0x52, 0x50, 0x32];
        assert_eq!(smbios_uuid(&smbios(uuid)).as_deref(), Some("4c4c4544005138108048b7c04f525032"));
        // placeholders are no id
        assert_eq!(smbios_uuid(&smbios([0; 16])), None);
        assert_eq!(smbios_uuid(&smbios([0xff; 16])), None);
        assert_eq!(smbios_uuid(&smbios([0x00, 0x02, 0x00, 0x03, 0x00, 0x04, 0x00, 0x05, 0x00, 0x06, 0x00, 0x07, 0x00, 0x08, 0x00, 0x09])), None);
        // cut short or nonsense: no id, no panic
        let full = smbios(uuid);
        for n in 0..full.len() {
            let _ = smbios_uuid(&full[..n]);
        }
        assert_eq!(smbios_uuid(&[]), None);
        assert_eq!(smbios_uuid(&[0, 3, 4, 0, 255, 255, 255, 255, 1, 2]), None);
    }

    #[test]
    fn this_computer_has_a_firmware_id() {
        // (information only: a virtual machine may have none, the code then comes from the MachineGuid alone)
        println!("firmware id here: {:?}, code: {}", firmware_id().map(|f| format!("{}…", &f[..8])), machine_code(&this_machine()));
    }

    #[test]
    fn epoch_is_2026_01_01() {
        // 2000-01-01 is day 10957 since 1970; 26 years with 7 leap days later
        assert_eq!(EPOCH_DAY, 10957 + 26 * 365 + 7);
    }
}
