<# : Nerdy key maker - one-click setup for a team member. Double-click this file.
@echo off
rem Copy this file to a USB stick together with nerdy-private-key.locked.json, then double-click it on the co-worker's
rem computer. It installs Node.js and Git if they are missing (Windows may ask for permission), downloads the key maker
rem from GitHub, puts the key file in place and makes a "Nerdy key maker" icon on the desktop. Running it again updates
rem everything (and takes a new key file from the stick, after a password change).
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
#   %USERPROFILE%\Nerdy key maker\code       the key maker, downloaded from GitHub (only scripts\licence and the
#                                            server's address: a small sparse checkout, not the whole app)
#   %USERPROFILE%\Nerdy key maker\licences   the locked private key and this computer's copy of the teachers list
#                                            (next to the code, never inside it: scripts/licence/folder.mjs)
$ErrorActionPreference = "Stop"
$Repo = if ($env:NERDY_SETUP_REPO) { $env:NERDY_SETUP_REPO } else { "https://github.com/dhdhsjse/Examor-v1.9-.git" }
$Branch = if ($env:NERDY_SETUP_BRANCH) { $env:NERDY_SETUP_BRANCH } else { "testaxamor" }
$Root = if ($env:NERDY_SETUP_HOME) { $env:NERDY_SETUP_HOME } else { Join-Path $env:USERPROFILE "Nerdy key maker" }
$Desktop = if ($env:NERDY_SETUP_DESKTOP) { $env:NERDY_SETUP_DESKTOP } else { [Environment]::GetFolderPath("Desktop") }
$Code = Join-Path $Root "code"
$Licences = Join-Path $Root "licences"
$KeyName = "nerdy-private-key.locked.json"

function Say($text) { Write-Host $text }
function Step($text) { Write-Host ""; Write-Host "== $text" -ForegroundColor Cyan }
function Has($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
# git writes its progress to the error stream: never a reason to stop here (its exit code says how it went)
function Run-Git { $ErrorActionPreference = "Continue"; & git.exe @args }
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

try {
  Write-Host "Nerdy key maker - setup" -ForegroundColor Green

  Step "1/5  Node.js (runs the key maker)"
  $node = $null
  if (Has node) { $node = [version]((node --version) -replace "^v", "") }
  if (-not $node -or $node.Major -lt 18) {
    Install-Program "OpenJS.NodeJS.LTS" "Node" "$env:ProgramFiles\nodejs"
    if (-not (Has node)) { throw "Node.js did not install. Install it from nodejs.org (LTS), then run this setup again." }
  }
  Say ("Node.js " + (node --version) + " is ready.")

  Step "2/5  Git (downloads and updates the key maker)"
  if (-not (Has git)) {
    Install-Program "Git.Git" "Git" "$env:ProgramFiles\Git\cmd"
    if (-not (Has git)) { throw "Git did not install. Install it from git-scm.com, then run this setup again." }
  }
  Say ((git --version) + " is ready.")

  Step "3/5  The key maker, from GitHub"
  New-Item -ItemType Directory -Force -Path $Root, $Licences | Out-Null
  if (Test-Path (Join-Path $Code ".git")) {
    Say "Already here: updating it."
    Run-Git -C $Code pull --ff-only -q
    if ($LASTEXITCODE) { Say "Could not update it now (no internet?). The copy already here is kept." }
  } else {
    if (Test-Path $Code) { Remove-Item -Recurse -Force $Code } # an earlier try that did not finish
    Say "Downloading. If GitHub asks you to sign in, use the account that was given access to the project."
    Run-Git clone --depth 1 --filter=blob:none --sparse --branch $Branch $Repo $Code
    if ($LASTEXITCODE) { throw "Could not download the key maker. Check the internet, and that your GitHub account has access to $Repo." }
  }
  Run-Git -C $Code sparse-checkout set --no-cone "/scripts/licence/" "/licence-server/address.json" "/src-tauri/icons/icon.ico"
  if ($LASTEXITCODE -or -not (Test-Path (Join-Path $Code "scripts\licence\keymaker.mjs"))) { throw "The download is incomplete: run this setup again." }
  Say "The key maker is in $Code"

  Step "4/5  The private key"
  $have = Join-Path $Licences $KeyName
  $brought = Join-Path $env:NERDY_SETUP_DIR $KeyName
  $keyReady = $true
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
    $keyReady = $false
    Write-Host "No key file yet. Get $KeyName in person (USB stick) and put it in:" -ForegroundColor Yellow
    Say "  $Licences"
    Say "(or next to this setup file, and run the setup again)."
  }
  # the list of teachers is never copied: the key maker brings the team's list from the server

  Step "5/5  The desktop icon"
  $launcher = Join-Path $Root "Open key maker.cmd"
  $lines = @(
    "@echo off",
    "rem Opens the Nerdy key maker (made by the setup). First brings the latest version from GitHub, when online.",
    "title Nerdy key maker",
    "set ""PATH=%PATH%;%ProgramFiles%\nodejs;%ProgramFiles%\Git\cmd""",
    "set GIT_TERMINAL_PROMPT=0",
    "cd /d ""%~dp0code""",
    "git pull --ff-only -q >nul 2>&1",
    "node ""scripts\licence\keymaker.mjs""",
    "if errorlevel 1 pause"
  )
  [IO.File]::WriteAllText($launcher, ($lines -join "`r`n") + "`r`n", [Text.Encoding]::ASCII)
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
  if ($keyReady) {
    Write-Host "Done. Open 'Nerdy key maker' on the desktop and type the password you were given in person." -ForegroundColor Green
  } else {
    Write-Host "Almost done: put the key file in place (step 4), then open 'Nerdy key maker' on the desktop." -ForegroundColor Yellow
    if (-not $env:NERDY_SETUP_DESKTOP) { Start-Process explorer.exe $Licences }
  }
} catch {
  Write-Host ""
  Write-Host ("Setup stopped: " + $_.Exception.Message) -ForegroundColor Red
}
