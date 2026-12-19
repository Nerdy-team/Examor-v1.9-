<# : Nerdy key maker - one-click setup for a team member. Double-click this file.
@echo off
rem Copy this file to a USB stick together with nerdy-private-key.locked.json, then double-click it on the co-worker's
rem computer. It installs Node.js if it is missing (Windows may ask for permission), downloads the key maker from the
rem activation server (only for a computer holding the team's key file: no GitHub account needed), puts the key file in
rem place and makes a "Nerdy key maker" icon on the desktop. Running it again updates everything (and takes a new key
rem file from the stick, after a password change).
rem The lines below start the PowerShell part of this same file.
setlocal
set "NERDY_SETUP_FILE=%~f0"
set "NERDY_SETUP_DIR=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-Expression ([IO.File]::ReadAllText($env:NERDY_SETUP_FILE))"
echo.
pause
exit /b
#>

# ---- the PowerShell part ----
# Where things go (each can be changed with an environment variable, for testing):
#   %USERPROFILE%\Nerdy key maker\code       the key maker, from the activation server (scripts/licence/teamfiles.mjs:
#                                            only the key maker's own files, in the repository's layout)
#   %USERPROFILE%\Nerdy key maker\licences   the locked private key and this computer's copy of the teachers list
#                                            (next to the code, never inside it: scripts/licence/folder.mjs)
# The server's address is the team's one: the same as licence-server/address.json (a test checks they match).
$ErrorActionPreference = "Stop"
$Server = if ($env:NERDY_SETUP_SERVER) { $env:NERDY_SETUP_SERVER } else { "https://nerdy-licence.mo3tazx.workers.dev" }
$Root = if ($env:NERDY_SETUP_HOME) { $env:NERDY_SETUP_HOME } else { Join-Path $env:USERPROFILE "Nerdy key maker" }
$Desktop = if ($env:NERDY_SETUP_DESKTOP) { $env:NERDY_SETUP_DESKTOP } else { [Environment]::GetFolderPath("Desktop") }
$Code = Join-Path $Root "code"
$Licences = Join-Path $Root "licences"
$KeyName = "nerdy-private-key.locked.json"

function Say($text) { Write-Host $text }
function Step($text) { Write-Host ""; Write-Host "== $text" -ForegroundColor Cyan }
function Has($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Reload-Path {
  $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
}
function Install-Program($id, $name, $folder) {
  if (-not (Has winget)) { throw "$name is missing and this Windows cannot install it by itself (no winget). Install $name from its website, then run this setup again." }
  Say "Installing $name. Windows may ask for permission: answer Yes."
  winget install -e --id $id --accept-source-agreements --accept-package-agreements --silent
  Reload-Path
  if (-not (Has $name.ToLower())) { $env:Path += ";$folder" }
}
function Sha256Hex([byte[]]$bytes) {
  $sha = [Security.Cryptography.SHA256]::Create()
  (($sha.ComputeHash($bytes) | ForEach-Object { $_.ToString("x2") }) -join "")
}
# the key file's fingerprint, as scripts/licence/teamfiles.mjs works it out: it shows the server this computer holds the
# team's key file (the password is not needed for this, and the fingerprint opens nothing else)
function Team-Fingerprint($file) {
  $f = [IO.File]::ReadAllText($file) | ConvertFrom-Json
  $text = @("nerdy-team-file-v1", $f.publicKey, $f.salt, $f.iv, $f.tag, $f.data) -join "`n"
  Sha256Hex ([Text.Encoding]::UTF8.GetBytes($text))
}

try {
  Write-Host "Nerdy key maker - setup" -ForegroundColor Green
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

  Step "1/4  Node.js (runs the key maker)"
  $node = $null
  if (Has node) { $node = [version]((node --version) -replace "^v", "") }
  if (-not $node -or $node.Major -lt 18) {
    Install-Program "OpenJS.NodeJS.LTS" "Node" "$env:ProgramFiles\nodejs"
    if (-not (Has node)) { throw "Node.js did not install. Install it from nodejs.org (LTS), then run this setup again." }
  }
  Say ("Node.js " + (node --version) + " is ready.")

  Step "2/4  The private key"
  New-Item -ItemType Directory -Force -Path $Root, $Licences | Out-Null
  $have = Join-Path $Licences $KeyName
  $brought = Join-Path $env:NERDY_SETUP_DIR $KeyName
  if (Test-Path -LiteralPath $brought) {
    if ((Test-Path $have) -and ((Get-FileHash $have).Hash -eq (Get-FileHash -LiteralPath $brought).Hash)) {
      Say "The key file is already in place."
    } else {
      $was = Test-Path $have
      Copy-Item -LiteralPath $brought -Destination $have -Force
      Say $(if ($was) { "The key file was replaced by the one next to this setup (after a password change)." } else { "The key file was copied from next to this setup." })
    }
  } elseif (Test-Path $have) {
    Say "The key file is already in place."
  } else {
    Write-Host "No key file yet. Get $KeyName in person (USB stick) and put it in:" -ForegroundColor Yellow
    Say "  $Licences"
    Say "(or next to this setup file), then run the setup again: the key maker is downloaded only with it."
    if (-not $env:NERDY_SETUP_DESKTOP) { Start-Process explorer.exe $Licences }
    return
  }
  # the list of teachers is never copied: the key maker brings the team's list from the server

  Step "3/4  The key maker, from the activation server"
  # (a setup made when the key maker came from GitHub: its copy is replaced)
  if (Test-Path (Join-Path $Code ".git")) { Remove-Item -Recurse -Force $Code }
  $fp = Team-Fingerprint $have
  try {
    $r = Invoke-WebRequest -UseBasicParsing -Uri "$Server/v1/keymaker" -Headers @{ "x-nerdy-team" = $fp } -TimeoutSec 120
  } catch {
    $status = 0
    if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode }
    if ($status -eq 403) { throw "The server does not know this key file yet. Whoever gave it to you opens their own key maker once (it introduces the key file to the server), then run this setup again." }
    if ($status -eq 404) { throw "The server has no key maker yet (GitHub sends it when the code changes on main). Try again later." }
    throw "Could not download the key maker (no internet?). Run this setup again once online."
  }
  $bundle = $r.Content | ConvertFrom-Json
  # the two files that install the rest (teamfiles.mjs checks and writes every file of the download)
  foreach ($p in @("scripts/licence/teamfiles.mjs", "scripts/licence/folder.mjs")) {
    $f = $bundle.files.$p
    if (-not $f) { throw "The download is incomplete: run this setup again." }
    $bytes = [Convert]::FromBase64String($f.data)
    if ((Sha256Hex $bytes) -ne $f.sha256) { throw "The download is damaged: run this setup again." }
    $to = Join-Path $Code ($p -replace "/", "\")
    New-Item -ItemType Directory -Force -Path (Split-Path $to) | Out-Null
    [IO.File]::WriteAllBytes($to, $bytes)
  }
  $saved = Join-Path $Root "keymaker-download.json"
  [IO.File]::WriteAllText($saved, $r.Content, (New-Object Text.UTF8Encoding $false))
  $ErrorActionPreference = "Continue"
  & node (Join-Path $Code "scripts\licence\teamfiles.mjs") --apply $saved
  $applied = $LASTEXITCODE
  $ErrorActionPreference = "Stop"
  Remove-Item -Force $saved -ErrorAction SilentlyContinue
  if ($applied -or -not (Test-Path (Join-Path $Code "scripts\licence\keymaker.mjs"))) { throw "The key maker did not install: run this setup again." }
  Say "The key maker is in $Code"

  Step "4/4  The desktop icon"
  $launcher = Join-Path $Root "Open key maker.cmd" # (written by teamfiles.mjs: it brings the latest key maker, then opens it)
  $shell = New-Object -ComObject WScript.Shell
  $link = $shell.CreateShortcut((Join-Path $Desktop "Nerdy key maker.lnk"))
  $link.TargetPath = $launcher
  $link.WorkingDirectory = $Root
  $link.WindowStyle = 7 # minimized: only the key maker's own window shows
  $icon = Join-Path $Code "src-tauri\icons\icon.ico"
  if (Test-Path $icon) { $link.IconLocation = $icon }
  $link.Description = "Nerdy key maker"
  $link.Save()
  Say "Made: 'Nerdy key maker' on the desktop."

  Write-Host ""
  Write-Host "Done. Open 'Nerdy key maker' on the desktop and type the password you were given in person." -ForegroundColor Green
} catch {
  Write-Host ""
  Write-Host ("Setup stopped: " + $_.Exception.Message) -ForegroundColor Red
}
