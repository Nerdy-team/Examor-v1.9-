// Nerdy's updates (the page's side: app/_update/). The activation server answers GET /v1/update for licensed copies only
// (licence-server/src/worker.js "Updates"), so the check sends this computer's licence key and code. The installers are
// signed with the team's update key (made 2026-12-19; its private half is the GitHub build's secret), and the updater
// installs nothing whose signature does not match the public half in tauri.conf.json (plugins.updater.pubkey); the
// signature must also name the version announced (requireSignedVersion), so an answer cannot dress an old installer up as
// a new one.
//
// The server decides what to install: a newer version, or an older one when the version here was stopped ("back"). So the
// comparison is "different", not "newer".

use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use tauri::{Emitter, Manager};
use tauri_plugin_updater::{Update, UpdaterExt};

/// The update found by the last check, kept for Install.
#[derive(Default)]
pub struct Pending(Mutex<Option<Update>>);

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq)]
pub struct Texts {
    #[serde(default)]
    pub ar: String,
    #[serde(default)]
    pub fr: String,
    #[serde(default)]
    pub en: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub version: String,
    pub current: String,
    /// the teacher cannot put it off (editing waits until it is installed)
    pub required: bool,
    /// "up" (newer) or "back" (the version here was stopped: an older one replaces it)
    pub kind: String,
    /// what is new, in the three languages
    pub texts: Texts,
}

/// The server's additions to the updater's JSON (worker.js updateCheck).
#[derive(Debug, Default, Deserialize)]
struct Extra {
    #[serde(default)]
    required: bool,
    #[serde(default)]
    kind: Option<String>,
    #[serde(default)]
    texts: Texts,
}

pub fn offer_of(version: &str, current: &str, raw: &serde_json::Value) -> Offer {
    let extra: Extra = serde_json::from_value(raw.clone()).unwrap_or_default();
    let kind = match extra.kind.as_deref() {
        Some("back") => "back",
        _ => "up",
    };
    // (going back is always required: the version here was taken back)
    Offer { version: version.to_string(), current: current.to_string(), required: extra.required || kind == "back", kind: kind.to_string(), texts: extra.texts }
}

/// The update check's address on this server.
pub fn endpoint(server: &str) -> Result<tauri::Url, String> {
    let base = crate::net::server_url(server)?;
    let base = base.as_str().trim_end_matches('/');
    format!("{base}/v1/update?version={{{{current_version}}}}&target={{{{target}}}}&arch={{{{arch}}}}").parse::<tauri::Url>().map_err(|e| e.to_string())
}

/// Development tests only: another update public key (a throwaway pair), so test installers never need the real key.
#[cfg(debug_assertions)]
fn test_pubkey() -> Option<String> {
    std::env::var("NERDY_TEST_UPDATE_PUBKEY").ok().filter(|s| !s.trim().is_empty())
}
#[cfg(not(debug_assertions))]
fn test_pubkey() -> Option<String> {
    None
}

/// Asks the server whether this copy has an update to install. None: nothing (or no licence key here).
#[tauri::command]
pub async fn update_check(app: tauri::AppHandle, server: String) -> Result<Option<Offer>, String> {
    let Some((key, machine)) = crate::licence::kept_key(&app)? else {
        return Ok(None);
    };
    let address = crate::net::server_url(&server)?;
    let mut builder = app
        .updater_builder()
        .endpoints(vec![endpoint(&server)?])
        .map_err(|e| e.to_string())?
        .header("x-nerdy-key", key)
        .map_err(|e| e.to_string())?
        .header("x-nerdy-machine", machine)
        .map_err(|e| e.to_string())?
        .timeout(std::time::Duration::from_secs(30))
        // (the check and the download: found even when the usual DNS gives a dead address)
        .configure_client(move |client| crate::net::reach(client, &address))
        .version_comparator(|current, release| release.version != current);
    if let Some(pubkey) = test_pubkey() {
        builder = builder.pubkey(pubkey);
    }
    let update = builder.build().map_err(|e| e.to_string())?.check().await.map_err(|e| e.to_string())?;
    let offer = update.as_ref().map(|u| offer_of(&u.version, &u.current_version, &u.raw_json));
    *app.state::<Pending>().0.lock().map_err(|e| e.to_string())? = update;
    Ok(offer)
}

#[derive(Clone, Serialize)]
struct Progress {
    done: u64,
    total: Option<u64>,
}

/// Downloads the update found by the last check, checks its signature and runs its installer, which replaces Nerdy and
/// opens it again; Nerdy ends here (on Windows the call does not come back when it works). The page saves the open exam
/// first. Progress: the event "update-progress" {done, total}.
#[tauri::command]
pub async fn update_install(app: tauri::AppHandle) -> Result<(), String> {
    let update = app.state::<Pending>().0.lock().map_err(|e| e.to_string())?.clone().ok_or("no update to install")?;
    let mut done = 0u64;
    let events = app.clone();
    update
        .download_and_install(
            move |chunk, total| {
                done += chunk as u64;
                let _ = events.emit("update-progress", Progress { done, total });
            },
            || {},
        )
        .await
        .map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_servers_answer() {
        let raw = serde_json::json!({"version": "1.0.2", "required": true, "kind": "up", "texts": {"ar": "إصلاح", "fr": "Correctif", "en": "Fix"}});
        let o = offer_of("1.0.2", "1.0.1", &raw);
        assert_eq!(o, Offer { version: "1.0.2".into(), current: "1.0.1".into(), required: true, kind: "up".into(), texts: Texts { ar: "إصلاح".into(), fr: "Correctif".into(), en: "Fix".into() } });
    }

    #[test]
    fn going_back_is_always_required() {
        let o = offer_of("1.0.2", "1.0.3", &serde_json::json!({"version": "1.0.2", "required": false, "kind": "back"}));
        assert!(o.required && o.kind == "back");
    }

    #[test]
    fn a_plain_answer_is_an_ordinary_update() {
        let o = offer_of("1.0.4", "1.0.3", &serde_json::json!({"version": "1.0.4", "url": "https://x/y", "signature": "s"}));
        assert!(!o.required && o.kind == "up" && o.texts == Texts::default());
        let odd = offer_of("1.0.4", "1.0.3", &serde_json::json!({"version": "1.0.4", "kind": "sideways", "texts": "no"}));
        assert!(odd.kind == "up" && odd.texts == Texts::default());
    }

    #[test]
    fn the_endpoint_keeps_the_updaters_fields() {
        let u = endpoint("https://nerdy.example.dev/").unwrap().to_string();
        assert!(u.starts_with("https://nerdy.example.dev/v1/update?version="), "{u}");
        assert!(u.contains("{{current_version}}") || u.contains("%7B%7Bcurrent_version%7D%7D"), "{u}");
        assert!(endpoint("ftp://x").is_err());
    }
}
