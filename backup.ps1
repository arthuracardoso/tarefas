$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force backups | Out-Null
$file = "backups/tasks-$(Get-Date -Format 'yyyy-MM-dd-HHmm').dump"

docker compose exec -T db pg_dump -U tasks -d tasks -Fc -f /tmp/tasks.dump
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed" }
docker compose cp db:/tmp/tasks.dump $file
if ($LASTEXITCODE -ne 0) { throw "copy failed" }

Get-ChildItem backups -Filter tasks-*.dump | Sort-Object Name -Descending | Select-Object -Skip 14 | Remove-Item
Write-Output "Saved $file"
