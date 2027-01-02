param($d='D:\KazejimaUnreal\Saved\Bilder',$n=@('ring','stadt','wiese','verkehr','berg','track','leute','stadt2','sprung','meer'),$aus='alle')
Add-Type -AssemblyName System.Drawing
$o=New-Object Drawing.Bitmap 1920,(540*[math]::Ceiling($n.Count/2)); $g=[Drawing.Graphics]::FromImage($o); $g.InterpolationMode='HighQualityBicubic'; $k=0
foreach($p in $n){ $i=[Drawing.Image]::FromFile("$d\$p.png"); $g.DrawImage($i,($k % 2)*960,[math]::Floor($k/2)*540,960,540); $i.Dispose(); $k++ }
$o.Save("$d\$aus.jpg",[Drawing.Imaging.ImageFormat]::Jpeg)
