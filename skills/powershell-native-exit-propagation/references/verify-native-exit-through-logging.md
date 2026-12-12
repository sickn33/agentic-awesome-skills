# Preserve a primary failure through a reporting step

Save as `verify_exit.ps1` in a writable scratch directory. Run it as a separate PowerShell 7.4 or later process so the caller can observe its exit status.

```powershell
#requires -Version 7.4
param(
    [switch]$UseLastCommand,
    [ValidateSet('0','23')][int]$PrimaryCode = 23
)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$exe = (Get-Process -Id $PID).Path
$scratch = Join-Path (Get-Location).Path ('native-exit-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $scratch | Out-Null
$primary = Join-Path $scratch 'primary.ps1'
$report = Join-Path $scratch 'report.ps1'
$log = Join-Path $scratch 'build.log'

@'
param([int]$Code)
Write-Output 'synthetic build output'
exit $Code
'@ | Set-Content -LiteralPath $primary -Encoding utf8

@'
exit 0
'@ | Set-Content -LiteralPath $report -Encoding utf8

& $exe -NoProfile -File $primary -Code $PrimaryCode | Tee-Object -FilePath $log | Out-Null
$primaryExit = $LASTEXITCODE

& $exe -NoProfile -File $report
$reportExit = $LASTEXITCODE

$wrapperExit = if ($UseLastCommand) { $reportExit } else { $primaryExit }
$message = (Get-Content -LiteralPath $log -Raw).Trim()
[ordered]@{
    primaryExit = $primaryExit
    reportExit = $reportExit
    selectedExit = $wrapperExit
    logged = $message
} | ConvertTo-Json -Compress
exit $wrapperExit
```

```powershell
pwsh -NoProfile -File verify_exit.ps1 -UseLastCommand
$baseline = $LASTEXITCODE
pwsh -NoProfile -File verify_exit.ps1
$corrected = $LASTEXITCODE
pwsh -NoProfile -File verify_exit.ps1 -PrimaryCode 0
$success = $LASTEXITCODE
[ordered]@{ baseline = $baseline; corrected = $corrected; success = $success } | ConvertTo-Json -Compress
```

- In the first run, the parent observes exit 0 even though the primary child exited 23. That is the false-success regression.
- In the second run, the parent receives exit 23 despite the successful report child.
- In the third run, the primary child and the wrapper both exit 0. Every run retains the synthetic log message.
