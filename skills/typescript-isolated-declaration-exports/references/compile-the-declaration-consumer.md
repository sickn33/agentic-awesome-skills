# Emit declarations for an annotated export

Save as `verify_isolated_declarations.ps1` in a writable scratch directory. Use PowerShell 7 and put the `tsc` from the official `typescript` package on PATH. Each invocation creates its own source and output folders.

```powershell
param([switch]$AddAnnotation)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$folder = 'isolated-declarations-' + [Guid]::NewGuid().ToString('N').Substring(0, 12)
$scratch = Join-Path (Get-Location).Path $folder
New-Item -ItemType Directory -Path $scratch | Out-Null

$returnType = if ($AddAnnotation) { ': { title: string; count: number }' } else { '' }
@"
export function summarize(title: string)$returnType {
  return { title, count: title.length };
}
"@ | Set-Content -LiteralPath (Join-Path $scratch 'public-api.ts') -Encoding utf8

@'
{
  "compilerOptions": {
    "module": "NodeNext",
    "target": "ES2022",
    "strict": true,
    "declaration": true,
    "emitDeclarationOnly": true,
    "noEmitOnError": true
  },
  "files": ["public-api.ts"]
}
'@ | Set-Content -LiteralPath (Join-Path $scratch 'tsconfig.json') -Encoding utf8

@'
import { summarize } from "./isolated/public-api.js";

const result = summarize("item");
const expected: { title: string; count: number } = result;
// @ts-expect-error This field has a numeric type in the package contract.
const wrong: string = result.count;
// @ts-expect-error The producer accepts a string.
summarize(42);
'@ | Set-Content -LiteralPath (Join-Path $scratch 'consumer.ts') -Encoding utf8

Push-Location -LiteralPath $scratch
try {
    tsc --project tsconfig.json --outDir ordinary
    $ordinaryExit = $LASTEXITCODE
    if ($ordinaryExit -ne 0 -or -not (Test-Path -LiteralPath 'ordinary\public-api.d.ts')) {
        throw 'Ordinary declaration emission failed'
    }

    tsc --project tsconfig.json --isolatedDeclarations --outDir isolated
    $isolatedExit = $LASTEXITCODE
    $hasDeclaration = Test-Path -LiteralPath 'isolated\public-api.d.ts'
    $consumerExit = $null
    if ($isolatedExit -eq 0 -and $hasDeclaration) {
        @'
{
  "compilerOptions": {
    "module": "NodeNext",
    "target": "ES2022",
    "strict": true,
    "noEmit": true
  },
  "files": ["consumer.ts"]
}
'@ | Set-Content -LiteralPath 'tsconfig.consumer.json' -Encoding utf8
        tsc --project tsconfig.consumer.json
        $consumerExit = $LASTEXITCODE
    }
    [ordered]@{
        ordinaryExit = $ordinaryExit
        isolatedExit = $isolatedExit
        hasDeclaration = $hasDeclaration
        consumerExit = $consumerExit
    } | ConvertTo-Json -Compress
    if ($isolatedExit -ne 0 -or -not $hasDeclaration -or $consumerExit -ne 0) { exit 1 }
} finally {
    Pop-Location
}
```

```powershell
pwsh -File verify_isolated_declarations.ps1
pwsh -File verify_isolated_declarations.ps1 -AddAnnotation
```

- The first command exits 1. Ordinary emission succeeds. With TypeScript 7.0.2, isolated emission reports TS9016 for the shorthand property and leaves the isolated output folder without a declaration.
- The second command exits 0. The explicit public return type permits isolated emission and the independent consumer accepts the intended API.
