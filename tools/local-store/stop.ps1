$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Stop-ScheduledTask -TaskName 'Clienty Local Store'
Start-Sleep -Seconds 2
$runtimePath = Join-Path $projectRoot '.local\runtime\node.exe'
$processes = Get-CimInstance Win32_Process -Filter "name='node.exe'" | Where-Object { $_.ExecutablePath -eq $runtimePath }
foreach ($storeProcess in $processes) {
    Stop-Process -Id $storeProcess.ProcessId -Force
}
