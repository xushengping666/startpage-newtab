param([switch]$KeepFiles)
$ErrorActionPreference = "SilentlyContinue"
$root   = Split-Path -Parent $PSScriptRoot
$pclDir = Join-Path $root "host"

Get-Process SPBridge | Stop-Process -Force
$key = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run"
Remove-ItemProperty -Path $key -Name "SPBridgeWatch" -ErrorAction SilentlyContinue

$vbs = Join-Path $pclDir "watch.vbs"
if (Test-Path $vbs) { Remove-Item $vbs -Force }

$hostKeys = @(
  "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\com.spbridge.bridge",
  "HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.spbridge.bridge",
  "HKCU:\Software\Chromium\NativeMessagingHosts\com.spbridge.bridge"
)
foreach ($k in $hostKeys) { Remove-Item $k -Recurse -Force -ErrorAction SilentlyContinue }

$mf = Join-Path $pclDir "com.spbridge.bridge.json"
if (Test-Path $mf) { Remove-Item $mf -Force }

Write-Host "已移除：开机守护、原生宿主注册、manifest" -ForegroundColor Green
if (-not $KeepFiles) {
  Write-Host ("可手动删除的目录（保留以便回滚）：" + $pclDir)
}
