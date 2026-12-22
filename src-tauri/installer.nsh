; What the Windows installer adds for .nerdy files (tauri.conf.json: bundle.windows.nsis.installerHooks). Tauri registers the type
; itself (bundle.fileAssociations; its name there, "Nerdy.File", is the class below) but always with the app's own icon and with the
; program's path unquoted. Here: the files' own icon (the rim line cat, icons/nerdy-file.ico, installed next to Nerdy.exe), the path
; quoted, and Windows told, so the icons change at once. An update runs this too, so older copies get it.

!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr SHCTX "Software\Classes\Nerdy.File\DefaultIcon" "" "$INSTDIR\nerdy-file.ico"
  WriteRegStr SHCTX "Software\Classes\Nerdy.File\shell\open\command" "" "$\"$INSTDIR\${MAINBINARYNAME}.exe$\" $\"%1$\""
  !insertmacro UPDATEFILEASSOC
!macroend

; Tauri puts back what .nerdy opened with before; after an update that is Nerdy itself, which is gone: nothing is left then.
!macro NSIS_HOOK_POSTUNINSTALL
  ReadRegStr $R0 SHCTX "Software\Classes\.nerdy" ""
  ${If} $R0 == "Nerdy.File"
  ${OrIf} $R0 == ""
    DeleteRegKey SHCTX "Software\Classes\.nerdy"
  ${EndIf}
  !insertmacro UPDATEFILEASSOC
!macroend
