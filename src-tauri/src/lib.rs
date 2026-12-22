mod closing;
mod licence;
mod net;
mod opened;
mod update;

// The page as a PDF file at `path`, written by WebView2 itself (what its print would give): the exam's sheets, which the page shows
// only when printed (app/_lib/print.ts), as vector pages with the fonts' letters in them, each sheet of its own size (CSS @page).
// `width` and `height`: the paper, in inches (the first sheet's), for when the CSS size is not taken.
#[cfg(windows)]
#[tauri::command]
async fn export_pdf(window: tauri::WebviewWindow, path: String, width: f64, height: f64) -> Result<(), String> {
    use webview2_com::{Microsoft::Web::WebView2::Win32::*, PrintToPdfCompletedHandler};
    use windows_core::{Interface, HSTRING};

    let (tx, rx) = std::sync::mpsc::channel::<Result<(), String>>();
    window
        .with_webview(move |webview| {
            let failed = tx.clone();
            let started = (|| -> windows_core::Result<()> {
                unsafe {
                    let core: ICoreWebView2_7 = webview.controller().CoreWebView2()?.cast()?;
                    let environment: ICoreWebView2Environment6 = webview.environment().cast()?;
                    let settings = environment.CreatePrintSettings()?;
                    settings.SetShouldPrintBackgrounds(true)?;
                    settings.SetShouldPrintHeaderAndFooter(false)?;
                    settings.SetOrientation(COREWEBVIEW2_PRINT_ORIENTATION_PORTRAIT)?;
                    settings.SetPageWidth(width)?;
                    settings.SetPageHeight(height)?;
                    settings.SetScaleFactor(1.0)?;
                    settings.SetMarginTop(0.0)?;
                    settings.SetMarginBottom(0.0)?;
                    settings.SetMarginLeft(0.0)?;
                    settings.SetMarginRight(0.0)?;
                    let handler = PrintToPdfCompletedHandler::create(Box::new(move |result, ok| {
                        let _ = tx.send(match result {
                            Ok(()) if ok => Ok(()),
                            Ok(()) => Err("The PDF could not be written".into()),
                            Err(e) => Err(e.message()),
                        });
                        Ok(())
                    }));
                    core.PrintToPdf(&HSTRING::from(path.as_str()), &settings, &handler)
                }
            })();
            if let Err(e) = started {
                let _ = failed.send(Err(e.message()));
            }
        })
        .map_err(|e| e.to_string())?;
    tauri::async_runtime::spawn_blocking(move || rx.recv().map_err(|e| e.to_string())?)
        .await
        .map_err(|e| e.to_string())?
}

#[cfg(not(windows))]
#[tauri::command]
async fn export_pdf(_path: String, _width: f64, _height: f64) -> Result<(), String> {
    Err("Not available on this system".into())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();
    // one Nerdy at a time (opened.rs); first of all the plugins, so a second copy ends before it does anything. (Not for the pretend
    // second computer of the licence tests, which runs beside the first: development builds only, licence.rs.)
    if !(cfg!(debug_assertions) && std::env::var_os("NERDY_TEST_MACHINE").is_some()) {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, args, cwd| {
            opened::started_again(app, &args, std::path::Path::new(&cwd));
        }));
    }
    builder
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        // updates: used from Rust only (update.rs); the page has no permission for the plugin's own commands
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(update::Pending::default())
        .manage(opened::Opened::default())
        .invoke_handler(tauri::generate_handler![
            export_pdf,
            licence::licence_status,
            licence::licence_prepare,
            licence::licence_activate,
            licence::licence_confirm,
            licence::licence_drop,
            net::server_ask,
            update::update_check,
            update::update_install,
            closing::close_answered,
            opened::opened_file,
            opened::opened_done
        ])
        .on_window_event(|window, event| {
            if window.label() != "main" {
                return;
            }
            match event {
                // (a close the page never answers still closes; closing.rs)
                tauri::WindowEvent::CloseRequested { .. } => closing::close_requested(window),
                // (the only window: when it is gone, the program ends; closing.rs)
                tauri::WindowEvent::Destroyed => closing::exit_after_last_window(),
                _ => {}
            }
        })
        .setup(|app| {
            closing::guard_event_window();
            // (started by a double-click on a .nerdy file; args_os: a name that is not valid Unicode must not stop the start)
            let args: Vec<String> = std::env::args_os().map(|a| a.to_string_lossy().into_owned()).collect();
            opened::keep(app.handle(), &args, &std::env::current_dir().unwrap_or_default());
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
