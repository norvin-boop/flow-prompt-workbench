# Registers the browser-managed Codex helper for the current Windows user.
[CmdletBinding()]
param (
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[a-p]{32}$')]
    [string] $ExtensionId,

    [string] $CodexExe
)

$ErrorActionPreference = 'Stop'
$nodePath = (Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
$nodeVersion = & $nodePath --version
if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v(\d+)\.' -or [int]$Matches[1] -lt 22) {
    throw 'Install Node.js 22 or later before setting up the Codex helper.'
}
if (-not $CodexExe) {
    $codexCommand = Get-Command codex.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $codexCommand) {
        throw 'Codex.exe was not found. Install the Codex CLI or pass its executable path using -CodexExe.'
    }
    $CodexExe = $codexCommand.Source
}
$CodexExe = (Get-Item -LiteralPath $CodexExe).FullName
if ([System.IO.Path]::GetExtension($CodexExe) -ine '.exe') {
    throw 'Use the native codex.exe executable path.'
}
$nativeScript = (Get-Item -LiteralPath (Join-Path $PSScriptRoot 'codex-native.mjs')).FullName
foreach ($argument in @($nodePath, $CodexExe, $nativeScript)) {
    if ($argument -match '[%!"\r\n]') {
        throw 'Use install and executable paths without percent signs, exclamation marks, or quotes.'
    }
}

$name = 'com.flow_prompt_workbench.codex'
$directory = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'FlowPromptWorkbench\Codex'
New-Item -Path $directory -ItemType Directory -Force | Out-Null
$launcher = Join-Path $directory 'start-codex-helper.cmd'
$manifestPath = Join-Path $directory 'native-host.json'
$launcherText = "@echo off`r`nsetlocal DisableDelayedExpansion`r`n`"$nodePath`" `"$nativeScript`" `"$CodexExe`" `"%~1`"`r`n"
$manifest = [ordered] @{
    name = $name
    description = 'Flow Prompt Workbench local Codex auditor'
    path = $launcher
    type = 'stdio'
    allowed_origins = @("chrome-extension://$ExtensionId/")
}
if (Test-Path -LiteralPath $manifestPath) {
    $previous = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
    if ($previous.name -eq $name) {
        $manifest.allowed_origins = @($manifest.allowed_origins + @($previous.allowed_origins |
            Where-Object { $_ -match '^chrome-extension://[a-p]{32}/$' }) | Select-Object -Unique)
    }
}
[IO.File]::WriteAllText($launcher, $launcherText, [System.Text.Encoding]::Default)
[IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json), [System.Text.UTF8Encoding]::new($false))
foreach ($vendor in @('Google\Chrome', 'Microsoft\Edge')) {
    $key = New-Item -Path "HKCU:\Software\$vendor\NativeMessagingHosts\$name" -Force
    $key.SetValue('', $manifestPath, [Microsoft.Win32.RegistryValueKind]::String)
    $key.Close()
}
Write-Host 'Codex helper registered for Chrome and Edge. Reopen Flow Prompt Workbench to connect.'
