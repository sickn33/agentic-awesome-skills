# Verify an effect fix and remove an orphan

The example turns the cleanup request into a reproducible check. A checkout summary copies a total from its props into state using an effect. Updating the subtotal from 3 to 5 commits the stale total 7 before the correct total 9. The app retains a lazy shipping module and has a separate unused file.

Create an empty scratch directory and save the next block as `verify-behavior.mjs`. It uses React Profiler and a simulated DOM to record the committed text. Node and npm must meet the pinned packages' engine requirements. The example was verified with Node 24.12.0 and npm 11.6.2 on Windows.

```javascript
import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { loadShippingLabel, OrderTotal } from "./app/src/main.js"

const requireFromApp = createRequire(new URL("./app/package.json", import.meta.url))
const { JSDOM } = requireFromApp("jsdom")
const { act, createElement, Profiler } = requireFromApp("react")
const { createRoot } = requireFromApp("react-dom/client")
const expected = process.argv.slice(2)
assert.ok(expected.length > 0, "supply the expected commits")

const dom = new JSDOM('<div id="root"></div>')
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const container = document.getElementById("root")
const root = createRoot(container)
const commits = []
const onRender = () => commits.push(container.textContent)
const render = (subtotal) => act(() => {
  root.render(createElement(
    Profiler,
    { id: "order", onRender },
    createElement(OrderTotal, { subtotal, shipping: 4 }),
  ))
})

try {
  await render(3)
  assert.equal(container.textContent, "7")
  commits.length = 0
  await render(5)
  assert.deepEqual(commits, expected)
  const { shippingLabel } = await loadShippingLabel()
  assert.equal(shippingLabel, "Standard shipping")
  process.stdout.write(JSON.stringify({ commits, shippingLabel }) + "\n")
} finally {
  await act(() => root.unmount())
  dom.window.close()
}
```

From the scratch directory, run the following block in PowerShell 7. It creates and scans a small app, records the baseline, and applies the correction. Git initializes the generated app so a parent checkout's ignore rules cannot hide it. Package installation can fetch dependencies from npm. The scans use installed tools and disable the external React Doctor score and supply-chain checks.

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$fixtureRoot = (Get-Location).Path
$appRoot = Join-Path $fixtureRoot 'app'
$behaviorFile = Join-Path $fixtureRoot 'verify-behavior.mjs'
$archived = Join-Path $fixtureRoot 'unused.before.js'
if (!(Test-Path -LiteralPath $behaviorFile -PathType Leaf) -or
    (Test-Path -LiteralPath $appRoot) -or (Test-Path -LiteralPath $archived)) {
    throw 'Use a fresh scratch directory with the saved behavior file.'
}
New-Item -ItemType Directory -Path (Join-Path $appRoot 'src') | Out-Null

function Write-AppFile($relativePath, $contents) {
    [IO.File]::WriteAllText((Join-Path $appRoot $relativePath), $contents + [char]10)
}

Write-AppFile 'package.json' @'
{
  "name": "react-doctor-cleanup-fixture",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "main": "./src/main.js",
  "dependencies": {
    "react": "19.3.1",
    "react-dom": "19.3.1"
  },
  "devDependencies": {
    "react-doctor": "0.9.23",
    "jsdom": "29.0.1",
    "knip": "6.50.0"
  }
}
'@

Write-AppFile 'doctor.config.json' @'
{
  "rules": {
    "react-doctor/unused-file": "warn"
  }
}
'@

Write-AppFile 'knip.json' @'
{
  "entry": [
    "src/main.js"
  ],
  "project": [
    "src/**/*.js"
  ]
}
'@

Write-AppFile 'src/OrderTotal.js' @'
import { createElement, useEffect, useState } from "react"

export function OrderTotal({ subtotal, shipping }) {
  const [total, setTotal] = useState(0)
  useEffect(() => {
    setTotal(subtotal + shipping)
  }, [subtotal, shipping])
  return createElement("p", null, total)
}
'@

Write-AppFile 'src/main.js' @'
export { OrderTotal } from "./OrderTotal.js"

export function loadShippingLabel() {
  return import("./shipping-label.js")
}
'@

Write-AppFile 'src/shipping-label.js' @'
export const shippingLabel = "Standard shipping"
'@

Write-AppFile 'src/unused.js' @'
export const removedFeature = "Old checkout preview"
'@

function Read-Scan($toolArgs, $reportName) {
    $raw = @(npm exec --offline -- @toolArgs)
    if ($LASTEXITCODE -ne 0) { throw "Scan failed for $reportName" }
    $reportPath = Join-Path $fixtureRoot $reportName
    $raw | Set-Content -LiteralPath $reportPath -Encoding utf8
    Get-Content -Raw -LiteralPath $reportPath | ConvertFrom-Json
}

function Assert-DoctorCoverage($report) {
    $project = @($report.projects)
    if (!$report.ok -or !$report.reactDetected -or $report.mode -ne 'full' -or
        $project.Count -ne 1 -or $project[0].complete -ne $true -or
        'src/OrderTotal.js' -notin $project[0].analyzedFiles -or
        'src/shipping-label.js' -notin $project[0].analyzedFiles) {
        throw 'React Doctor did not complete the expected full scan.'
    }
}

$doctorArgs = @('react-doctor', '.', '--scope', 'full', '--json', '--no-score',
    '--no-supply-chain', '--blocking', 'none', '--no-color')
$knipArgs = @('knip', '--include', 'files', '--reporter', 'json', '--no-exit-code')

Push-Location -LiteralPath $appRoot
try {
    git init --quiet
    if ($LASTEXITCODE -ne 0) { throw 'Scratch Git initialization failed.' }
    npm install --ignore-scripts --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Fixture dependency installation failed.' }

    $before = Read-Scan $doctorArgs 'doctor-before.json'
    Assert-DoctorCoverage $before
    $derived = @($before.diagnostics | Where-Object {
        $_.plugin -eq 'react-doctor' -and $_.rule -eq 'no-derived-state' -and
        $_.filePath -eq 'src/OrderTotal.js'
    })
    if ($derived.Count -ne 1) { throw 'Expected one derived-state finding.' }
    if ('src/unused.js' -notin $before.projects[0].analyzedFiles) {
        throw 'The baseline did not include the orphan fixture.'
    }

    $knipBefore = Read-Scan $knipArgs 'knip-before.json'
    $orphanPaths = @($knipBefore.issues | ForEach-Object { $_.files } |
        ForEach-Object { $_.name })
    if (($orphanPaths -join ',') -ne 'src/unused.js') {
        throw "Unexpected unused-file findings: $($orphanPaths -join ', ')"
    }

    node $behaviorFile 7 9
    if ($LASTEXITCODE -ne 0) { throw 'The stale commit was not reproduced.' }

    Write-AppFile 'src/OrderTotal.js' @'
import { createElement } from "react"

export function OrderTotal({ subtotal, shipping }) {
  return createElement("p", null, subtotal + shipping)
}
'@
    Move-Item -LiteralPath (Join-Path $appRoot 'src/unused.js') -Destination $archived
    if (Test-Path -LiteralPath (Join-Path $appRoot 'src/unused.js')) {
        throw 'The fixture orphan is still under the application root.'
    }

    node $behaviorFile 9
    if ($LASTEXITCODE -ne 0) { throw 'The corrected behavior failed.' }

    $after = Read-Scan $doctorArgs 'doctor-after.json'
    Assert-DoctorCoverage $after
    if (@($after.diagnostics).Count -ne 0) { throw 'React Doctor still found issues.' }

    $knipAfter = Read-Scan $knipArgs 'knip-after.json'
    if (@($knipAfter.issues).Count -ne 0) { throw 'Knip still found unused files.' }

    [pscustomobject]@{
        ReactDoctor = $before.version
        DoctorBefore = @($before.diagnostics).Count
        DoctorAfter = @($after.diagnostics).Count
        UnusedBefore = $orphanPaths
        UnusedAfter = @($knipAfter.issues).Count
    } | ConvertTo-Json -Compress
}
finally {
    Pop-Location
}
```

The first behavior run reports `["7","9"]`. The corrected version reports `["9"]`. Both load the same lazy shipping module. The React Doctor scan starts with `no-derived-state` and finishes with no diagnostics. Its scan includes the orphan in this fixture, and Knip supplies the independent reachability result. Knip starts with `src/unused.js` and finishes with no unused files in its configured graph. The example keeps the removed source in `unused.before.js` outside the app and writes the four JSON reports alongside it.

The same test proves fewer commits for the tested update. A production timing or bundle claim needs its own measurement.
