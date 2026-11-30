Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms
Write-Host "3 秒后截图，请切到要截的窗口..."
Start-Sleep -Seconds 3
$b = [System.Windows.Forms.SystemInformation]::VirtualScreen
$bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($b.X, $b.Y, 0, 0, $bmp.Size)
$name = "screenshot_" + (Get-Date -Format "yyyyMMdd_HHmmss") + ".png"
$path = Join-Path ([Environment]::GetFolderPath("Desktop")) $name
$bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Host ("已保存: " + $path)
Start-Process explorer.exe ("/select," + $path)