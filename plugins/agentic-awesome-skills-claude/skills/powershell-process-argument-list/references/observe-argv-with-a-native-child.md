# Observe argv with a native child

Save these blocks as `argv_probe.py` and `verify-argv.ps1` in a fresh Windows scratch directory. Use PowerShell 7 and an absolute path to an installed Python executable. The child uses no third-party packages.

```python
import json
import sys

print(json.dumps(sys.argv[1:]))
```

```powershell
param(
    [Parameter(Mandatory)] [string]$PythonExe,
    [switch]$Joined
)

$ErrorActionPreference = 'Stop'
$probe = Join-Path $PSScriptRoot 'argv_probe.py'
$expected = @('folder name/data.csv', '', 'said "ok"', 'plain')

if ($Joined) {
    # Quote the script path to let the probe run. The remaining values are
    # supplied independently to demonstrate Start-Process's joining behavior.
    $probeArgument = '"' + $probe + '"'
    $output = Join-Path $PSScriptRoot 'joined-argv.json'
    $child = Start-Process -FilePath $PythonExe -ArgumentList (@($probeArgument) + $expected) `
        -WindowStyle Hidden -RedirectStandardOutput $output -Wait -PassThru
    try {
        if ($child.ExitCode -ne 0) { throw "Child exited $($child.ExitCode)" }
        $observed = Get-Content -LiteralPath $output -Raw
    } finally {
        $child.Dispose()
    }
} else {
    $info = [Diagnostics.ProcessStartInfo]::new($PythonExe)
    $info.UseShellExecute = $false
    $info.CreateNoWindow = $true
    $info.RedirectStandardOutput = $true
    $info.ArgumentList.Add($probe)
    foreach ($value in $expected) { $info.ArgumentList.Add($value) }
    $child = [Diagnostics.Process]::Start($info)
    try {
        $outputTask = $child.StandardOutput.ReadToEndAsync()
        if (!$child.WaitForExit(5000)) {
            $child.Kill()
            $child.WaitForExit()
            throw 'The synthetic argv probe timed out'
        }
        if ($child.ExitCode -ne 0) { throw "Child exited $($child.ExitCode)" }
        $observed = $outputTask.GetAwaiter().GetResult()
    } finally {
        $child.Dispose()
    }
}

$actual = @(ConvertFrom-Json -InputObject $observed)
$state = [pscustomobject]@{actual=$actual; expected=$expected} | ConvertTo-Json -Compress
$state
if (($actual | ConvertTo-Json -Compress -AsArray) -cne ($expected | ConvertTo-Json -Compress -AsArray)) {
    throw 'The child did not receive the expected argument boundaries'
}
```

From that directory, set `$pythonExe` to the Python executable path and run both commands. The joined comparison should fail at the final assertion. The fixed comparison preserves the empty element and quotes inside the third argument.

```powershell
& .\verify-argv.ps1 -PythonExe $pythonExe -Joined
& .\verify-argv.ps1 -PythonExe $pythonExe
```
