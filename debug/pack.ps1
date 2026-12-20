# 本地打包并复验，不安装、不发布；每次使用新的临时目录。
param([string]$Version)
$ErrorActionPreference = 'Stop'
$src = Split-Path -Parent $PSScriptRoot
$actual = (Get-Content -LiteralPath (Join-Path $src 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json).version
if ($actual -notmatch '^\d+\.\d+\.\d+$' -or ($Version -and $Version -ne $actual)) {
  throw "版本不匹配：manifest=$actual，参数=$Version"
}
$checker = Join-Path $src 'tools/check-package.js'
& node (Join-Path $src 'tools/preflight.js')
if ($LASTEXITCODE -ne 0) { throw '源码预检未通过' }

# Windows PowerShell 5.1 按控制台编码解码外部程序输出；文件清单包含中文名。
$encoding = [Console]::OutputEncoding
try {
  [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
  $json = & node $checker --list $src
  if ($LASTEXITCODE -ne 0) { throw '无法收集完整的打包文件' }
  $files = $json | ConvertFrom-Json
} finally {
  [Console]::OutputEncoding = $encoding
}

$out = Join-Path ([IO.Path]::GetTempPath()) ('StartPage-pack-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $out | Out-Null
$zip = Join-Path $out "StartPage-$actual.zip"
$check = Join-Path $out 'unpacked'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::Open($zip, 'Create')
try {
  foreach ($name in $files) {
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $src $name), $name, 'Optimal') | Out-Null
  }
} finally {
  $archive.Dispose()
}
[IO.Compression.ZipFile]::ExtractToDirectory($zip, $check)
& node $checker $check
if ($LASTEXITCODE -ne 0) { throw "解压成品未通过检查：$check" }
$hostExe = Join-Path $out "SPBridge-$actual.exe"
Copy-Item -LiteralPath (Join-Path $check 'host/SPBridge.exe') -Destination $hostExe
Write-Output "ZIP=$zip"
Write-Output "CHECK=$check"
Write-Output "HOST=$hostExe"
Write-Output 'PACK_OK'
