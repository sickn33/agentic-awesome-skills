# Preserve offset and fraction through a JSON round trip

Save as `verify-datekind.ps1` and run with PowerShell 7.5 or later. The fixture checks both the parsed types and the exact string values after writing and parsing again.

```powershell
#requires -Version 7.5
param([switch]$UseDefault)

$ErrorActionPreference = 'Stop'
$eventText = '2031-02-03T04:05:06.1234567+05:30'
$queuedText = '2031-02-03T05:06:07.2300Z'
$source = @'
{"eventTime":"2031-02-03T04:05:06.1234567+05:30","metadata":{"queuedAt":"2031-02-03T05:06:07.2300Z","ready":true},"count":2}
'@

$parsed = if ($UseDefault) {
    ConvertFrom-Json -InputObject $source -AsHashtable
} else {
    ConvertFrom-Json -InputObject $source -AsHashtable -DateKind String
}
$serialized = ConvertTo-Json -InputObject $parsed -Depth 4 -Compress
$again = ConvertFrom-Json -InputObject $serialized -AsHashtable -DateKind String

$observed = [pscustomobject]@{
    eventType = $parsed['eventTime'].GetType().Name
    queuedType = $parsed['metadata']['queuedAt'].GetType().Name
    eventText = $again['eventTime']
    queuedText = $again['metadata']['queuedAt']
    countType = $again['count'].GetType().Name
    readyType = $again['metadata']['ready'].GetType().Name
}
ConvertTo-Json -InputObject $observed -Compress

if ($parsed['eventTime'] -isnot [string] -or $parsed['metadata']['queuedAt'] -isnot [string] -or
    $again['eventTime'] -cne $eventText -or $again['metadata']['queuedAt'] -cne $queuedText) {
    throw 'The JSON timestamp strings did not survive the round trip'
}
if ($again['count'] -isnot [long] -or $again['count'] -ne 2 -or
    $again['metadata']['ready'] -isnot [bool] -or !$again['metadata']['ready']) {
    throw 'An ordinary JSON field lost its type or value'
}
```

```text
pwsh -File verify-datekind.ps1 -UseDefault
pwsh -File verify-datekind.ps1
```

The first run fails because the initial parser returns date objects. The result may show a normalized offset or fraction depending on the host. The second run preserves both exact strings, the integer count, and the nested boolean.
