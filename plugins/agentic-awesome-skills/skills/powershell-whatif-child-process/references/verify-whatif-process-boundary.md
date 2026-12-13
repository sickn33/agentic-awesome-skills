# Verify a PowerShell preview across a process boundary

The parent and a separate `pwsh` process each own one report file. The parent initially gates only its own write. The baseline uses `-WhatIf` and prints the parent preview, while the child still replaces its report.

Save the first PowerShell block as `verify_preview.ps1` and the second as `write_child.ps1`. Put both files in the same scratch directory. Run each command there with PowerShell 7 on Windows. Each case creates its own subdirectory and checks the resulting files.

```text
pwsh -NoProfile -File verify_preview.ps1 baseline
pwsh -NoProfile -File verify_preview.ps1 preview-existing
pwsh -NoProfile -File verify_preview.ps1 preview-empty
pwsh -NoProfile -File verify_preview.ps1 apply
```

```powershell
param(
    [Parameter(Mandatory)]
    [ValidateSet('baseline', 'preview-existing', 'preview-empty', 'apply')]
    [string] $Mode
)

$ErrorActionPreference = 'Stop'

function Invoke-ReportWriter {
    [CmdletBinding(SupportsShouldProcess)]
    param(
        [string] $ParentOutput,
        [string] $ChildOutput,
        [string] $ChildScript,
        [switch] $UseBaseline
    )

    if ($PSCmdlet.ShouldProcess($ParentOutput, 'Write parent report')) {
        [IO.File]::WriteAllText($ParentOutput, 'parent after')
    }
    if (-not $UseBaseline -and -not $PSCmdlet.ShouldProcess($ChildOutput, 'Run child report writer')) {
        return
    }

    $shell = Join-Path $PSHOME 'pwsh.exe'
    & $shell -NoProfile -NonInteractive -File $ChildScript -OutputPath $ChildOutput
    $childExit = $LASTEXITCODE
    if ($childExit -ne 0) {
        throw "Child report failed with exit $childExit"
    }
}

$case = Join-Path $PSScriptRoot ('case-' + $Mode)
if (Test-Path -LiteralPath $case) {
    throw "Use a fresh scratch directory. The case already exists at $case"
}
[IO.Directory]::CreateDirectory($case) | Out-Null
$parentPath = Join-Path $case 'parent report.txt'
$childPath = Join-Path $case 'child report.txt'
if ($Mode -ne 'preview-empty') {
    [IO.File]::WriteAllText($parentPath, 'parent before')
    [IO.File]::WriteAllText($childPath, 'child before')
}

$params = @{
    ParentOutput = $parentPath
    ChildOutput = $childPath
    ChildScript = Join-Path $PSScriptRoot 'write_child.ps1'
    UseBaseline = $Mode -eq 'baseline'
}
if ($Mode -eq 'apply') {
    Invoke-ReportWriter @params
} else {
    Invoke-ReportWriter @params -WhatIf
}

$parent = if (Test-Path -LiteralPath $parentPath) { [IO.File]::ReadAllText($parentPath) }
$child = if (Test-Path -LiteralPath $childPath) { [IO.File]::ReadAllText($childPath) }
[pscustomobject]@{
    powerShell = [string]$PSVersionTable.PSVersion
    mode = $Mode
    parent = $parent
    child = $child
} | ConvertTo-Json -Compress

switch ($Mode) {
    'baseline' {
        if ($parent -cne 'parent before' -or $child -cne 'child after (WhatIfPreference=False)') {
            throw 'The expected baseline side effect was not observed'
        }
        exit 1
    }
    'preview-existing' {
        if ($parent -cne 'parent before' -or $child -cne 'child before') {
            throw 'Preview changed an existing report'
        }
    }
    'preview-empty' {
        if ($null -ne $parent -or $null -ne $child) {
            throw 'Preview created a report'
        }
    }
    'apply' {
        if ($parent -cne 'parent after' -or $child -cne 'child after (WhatIfPreference=False)') {
            throw 'Apply did not write both expected reports'
        }
    }
}
exit 0
```

```powershell
param([Parameter(Mandatory)] [string] $OutputPath)

$ErrorActionPreference = 'Stop'
$content = "child after (WhatIfPreference=$WhatIfPreference)"
Set-Content -LiteralPath $OutputPath -Value $content -NoNewline -Encoding utf8
```

The baseline exits 1 after changing the child report even though the parent file stayed byte-for-byte unchanged. The two corrected previews exit 0 without replacing or creating either report. Apply exits 0 after changing both files. The child records its own `WhatIfPreference`, which is false when it runs.

The fixture only writes the named scratch report files. It does not exercise prompted confirmation, remote execution, or a child tool's own preview switch.
