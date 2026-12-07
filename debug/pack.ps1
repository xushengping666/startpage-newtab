# StartPage 发布打包：按白名单收集文件 → 生成 zip → 解压到校验目录
# 用法：powershell -NoProfile -ExecutionPolicy Bypass -File debug\pack.ps1 -Version 2.43.75
param([string]$Version = "2.43.74")

$ErrorActionPreference = "Stop"
$src = "C:\Users\25039\Documents\deepseek-harness\default-workspace\StartPage"
$stage = "C:\tmp\sp-pack-$Version"
$zip = "C:\tmp\StartPage-$Version.zip"

if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage | Out-Null

# 发布白名单：不包含 debug/、docs/、tools/、HANDOVER.md、CHANGELOG.md
$files = @(
  "app.js","background.js","boot.js","boot-theme.js","boot-mode.js","boot-body.js","dock.js","extra.js","menu.js","motion.js","ui-registry.js",
  "dock.css","glass-real.css","motion.css","index.html","manifest.json",
  "glass-noise.png","LICENSE","README.md","scripts.json",".gitignore"
)
foreach ($f in $files) {
  Copy-Item (Join-Path $src $f) (Join-Path $stage $f)
}
Get-ChildItem $src -Filter "*.bat" | Copy-Item -Destination $stage
Get-ChildItem $src -Filter "ui-*.css" | Copy-Item -Destination $stage
Get-ChildItem $src -Filter "icon*.png" | Copy-Item -Destination $stage
foreach ($d in @("vendor","previews","modules","styles")) {
  Copy-Item (Join-Path $src $d) (Join-Path $stage $d) -Recurse
}
New-Item -ItemType Directory -Path (Join-Path $stage "host") | Out-Null
Copy-Item (Join-Path $src "host\SPBridge.exe") (Join-Path $stage "host\SPBridge.exe")
Get-ChildItem (Join-Path $src "host") -Filter "*.bat" | Copy-Item -Destination (Join-Path $stage "host")

if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path (Join-Path $stage "*") -DestinationPath $zip -CompressionLevel Optimal
Copy-Item (Join-Path $src "host\SPBridge.exe") "C:\tmp\SPBridge-$Version.exe"

$check = "C:\tmp\sp-check-$Version"
if (Test-Path $check) { Remove-Item $check -Recurse -Force }
Expand-Archive -Path $zip -DestinationPath $check

Write-Host "PACK_OK"
Get-Item $zip | Select-Object Length
