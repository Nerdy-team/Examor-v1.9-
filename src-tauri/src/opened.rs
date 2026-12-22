// A .nerdy file double-clicked in Windows (the type and its icon are set by the installer: installer.nsh).
//
// Windows starts Nerdy with the file's path. If Nerdy is already open, the second copy hands the path over and ends (the
// single-instance plugin, lib.rs): one window, so two copies never write the same autosave. The path waits here until a page takes
// it (app/_lib/openedFile.ts): the page may still be loading, or the licence screen may be shown first. The page may then read and
// write that file only, exactly as if the teacher had picked it in the Open window.

use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, Runtime, State};
use tauri_plugin_fs::FsExt;

const EXT: &str = "nerdy";

/// The file waiting for a page.
#[derive(Default)]
pub struct Opened(Mutex<Option<PathBuf>>);

/// The .nerdy file in a program's arguments (the first one is the program itself), if it exists.
fn file_in(args: &[String], cwd: &Path) -> Option<PathBuf> {
    args.iter()
        .skip(1)
        .map(|a| cwd.join(a)) // (a full path stays as it is)
        .find(|p| p.extension().is_some_and(|e| e.eq_ignore_ascii_case(EXT)) && p.is_file())
}

/// Keeps the file of these arguments for the page. True when there is one.
pub fn keep<R: Runtime>(app: &AppHandle<R>, args: &[String], cwd: &Path) -> bool {
    let Some(path) = file_in(args, cwd) else { return false };
    if app.fs_scope().allow_file(&path).is_err() {
        return false;
    }
    if let Ok(mut waiting) = app.state::<Opened>().0.lock() {
        *waiting = Some(path);
    }
    true
}

/// Nerdy was started again while open: its window comes to the front, with the file if there is one.
pub fn started_again<R: Runtime>(app: &AppHandle<R>, args: &[String], cwd: &Path) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
    if keep(app, args, cwd) {
        let _ = app.emit("opened-file", ());
    }
}

/// The file waiting, left waiting: the page asked may have to open another page for it.
#[tauri::command]
pub fn opened_file(opened: State<Opened>) -> Option<String> {
    opened.0.lock().ok()?.as_ref().map(|p| p.to_string_lossy().into_owned())
}

/// The page took this file (no path: whichever waits is dropped). Another one double-clicked meanwhile keeps waiting.
#[tauri::command]
pub fn opened_done(opened: State<Opened>, path: Option<String>) {
    if let Ok(mut waiting) = opened.0.lock() {
        if path.is_none() || waiting.as_ref().map(|p| p.to_string_lossy().into_owned()) == path {
            *waiting = None;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_nerdy_file_only() {
        let dir = std::env::temp_dir().join(format!("nerdy-opened-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        for name in ["Devoir 1 é.nerdy", "B.NERDY", "old.json"] {
            std::fs::write(dir.join(name), "{}").unwrap();
        }
        let full = |name: &str| dir.join(name).to_string_lossy().into_owned();
        let find = |args: &[&str]| file_in(&args.iter().map(|a| a.to_string()).collect::<Vec<_>>(), &dir);
        assert_eq!(find(&["Nerdy.exe"]), None);
        assert_eq!(find(&["Nerdy.exe", &full("Devoir 1 é.nerdy")]), Some(dir.join("Devoir 1 é.nerdy")));
        assert_eq!(find(&["Nerdy.exe", "--flag", "B.NERDY"]), Some(dir.join("B.NERDY")), "from the folder it was started in");
        assert_eq!(find(&["Nerdy.exe", &full("old.json")]), None);
        assert_eq!(find(&["Nerdy.exe", &full("missing.nerdy")]), None);
        assert_eq!(find(&["B.nerdy"]), None, "the program's own name is not a file to open");
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
