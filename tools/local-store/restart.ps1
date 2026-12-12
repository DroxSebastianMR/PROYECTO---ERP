$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$logFile = Join-Path $projectRoot '.local\restart-result.log'
try {
    & (Join-Path $PSScriptRoot 'stop.ps1')
    Start-ScheduledTask -TaskName 'Clienty Local Store'
    Set-Content -LiteralPath $logFile -Value 'Clienty restarted successfully.'
} catch {
    Set-Content -LiteralPath $logFile -Value $_
    exit 1
}
