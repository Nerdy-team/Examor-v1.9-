// Nerdy ends when its window is closed, whatever closed it.
//
// The window library (tao) runs its event loop through a hidden window of its own ("Tao Thread Event Target"). That window does not
// handle WM_CLOSE, so Windows destroys it when the message comes: `taskkill` without /F, installers and updaters (Restart Manager)
// send it to every window of the program, and Process.CloseMainWindow picks that window when Nerdy is minimized. Without it the
// event loop can no longer finish: once the Nerdy window closed, the program stayed in memory with no window, and the next
// installation could not replace it. So the hidden window refuses WM_CLOSE (`guard_event_window`), and the program ends on its
// own a few seconds after its window is gone if it is still there (`exit_after_last_window`).
//
// A close request that the page never answers: Tauri keeps the window open and asks the page as soon as a page once listened
// for "close requested", even a page that was left since (a full load does not forget its listener). Every page answers now
// (app/_lib/windowClosing.ts) and says so at once (`close_answered`); if it has not after `ANSWER_WAIT` (the page is still
// loading, or broken), the window is closed here (`close_requested`), so a close never waits for ever.

use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;

/// How long the program may take to end by itself after its window is gone: the exam was already saved before the window closed.
const GRACE: Duration = Duration::from_secs(5);

/// The hidden window of the event loop refuses WM_CLOSE. Call on the thread that runs the event loop (the setup hook).
#[cfg(windows)]
pub fn guard_event_window() {
    use windows_sys::Win32::Foundation::{HWND, LPARAM, TRUE};
    use windows_sys::Win32::System::Threading::GetCurrentThreadId;
    use windows_sys::Win32::UI::Shell::{DefSubclassProc, SetWindowSubclass};
    use windows_sys::Win32::UI::WindowsAndMessaging::{EnumThreadWindows, GetClassNameW, WM_CLOSE};

    const CLASS: &str = "Tao Thread Event Target";
    const SUBCLASS_ID: usize = 0x4E65_7264; // "Nerd"

    unsafe extern "system" fn refuse_close(window: HWND, msg: u32, wparam: usize, lparam: isize, _id: usize, _data: usize) -> isize {
        if msg == WM_CLOSE {
            return 0;
        }
        unsafe { DefSubclassProc(window, msg, wparam, lparam) }
    }

    unsafe extern "system" fn each(window: HWND, _: LPARAM) -> i32 {
        let mut name = [0u16; 64];
        let len = unsafe { GetClassNameW(window, name.as_mut_ptr(), name.len() as i32) };
        if len > 0 && String::from_utf16_lossy(&name[..len as usize]) == CLASS {
            unsafe { SetWindowSubclass(window, Some(refuse_close), SUBCLASS_ID, 0) };
        }
        TRUE
    }

    unsafe { EnumThreadWindows(GetCurrentThreadId(), Some(each), 0) };
}

#[cfg(not(windows))]
pub fn guard_event_window() {}

/// How long the page has to say it is answering a close request (it does so at once; the save and any question come after).
const ANSWER_WAIT: Duration = Duration::from_secs(4);

/// Close requests so far, and the last one the page answered.
static ASKED: AtomicU64 = AtomicU64::new(0);
static ANSWERED: AtomicU64 = AtomicU64::new(0);

/// The window was asked to close: if the page has not answered this request after `ANSWER_WAIT`, the window is destroyed.
pub fn close_requested<R: tauri::Runtime>(window: &tauri::Window<R>) {
    let request = ASKED.fetch_add(1, Ordering::SeqCst) + 1;
    let window = window.clone();
    std::thread::spawn(move || {
        std::thread::sleep(ANSWER_WAIT);
        if !answered(request) {
            let _ = window.destroy(); // (already gone: nothing to do)
        }
    });
}

fn answered(request: u64) -> bool {
    ANSWERED.load(Ordering::SeqCst) >= request
}

/// The page is answering the close requests made so far (it saves the exam, may ask, then closes or keeps the window).
/// Not async: it runs on the event loop's thread, after `close_requested` of the request it answers.
#[tauri::command]
pub fn close_answered() {
    ANSWERED.fetch_max(ASKED.load(Ordering::SeqCst), Ordering::SeqCst);
}

/// The last safety: the Nerdy window is gone and the program should end; if it has not ended after `GRACE`, it ends here.
pub fn exit_after_last_window() {
    std::thread::spawn(|| {
        std::thread::sleep(GRACE);
        std::process::exit(0);
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_answer_covers_the_requests_made_before_it_only() {
        let first = ASKED.fetch_add(1, Ordering::SeqCst) + 1;
        assert!(!answered(first));
        close_answered();
        assert!(answered(first));
        let next = ASKED.fetch_add(1, Ordering::SeqCst) + 1;
        assert!(!answered(next), "a new request waits for a new answer");
    }
}
