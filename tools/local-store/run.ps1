$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location -LiteralPath $projectRoot
$runtime = Join-Path $projectRoot '.local\runtime\node.exe'
$logDirectory = Join-Path $projectRoot '.local\logs'
New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null
$env:NODE_ENV = 'production'
$env:LOCAL_MODE = 'true'
$env:HOST = '127.0.0.1'
while ($true) {
    try {
        while ((Get-Service postgresql-x64-17).Status -ne 'Running') {
            Start-Sleep -Seconds 5
        }
        $logFile = Join-Path $logDirectory (Get-Date -Format 'yyyy-MM-dd')
        $serverProcess = Start-Process -FilePath $runtime -ArgumentList '--env-file=.env .local/server.mjs' -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput "$logFile.log" -RedirectStandardError "$logFile.errors.log" -PassThru -Wait
        Add-Content -LiteralPath (Join-Path $logDirectory 'startup-errors.log') -Value "$(Get-Date -Format o) Server exited: $($serverProcess.ExitCode)"
    } catch {
        Add-Content -LiteralPath (Join-Path $logDirectory 'startup-errors.log') -Value "$(Get-Date -Format o) $_"
    }
    Start-Sleep -Seconds 5
}
