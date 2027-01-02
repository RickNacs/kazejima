Add-Type -AssemblyName System.Drawing
$k="$env:TEMP\katalog"; $d='D:\KazejimaUnreal\Fertig\Windows\Kazejima\Saved\Bilder'
$o=New-Object Drawing.Bitmap 1600,1800; $g=[Drawing.Graphics]::FromImage($o); $g.InterpolationMode='HighQualityBicubic'; $n=0
foreach($p in @(@('ring',1),@('berg',3),@('track',4),@('meer',6))){ $a=[Drawing.Image]::FromFile("$k\vg_$($p[0]).jpg.jpg"); $b=[Drawing.Image]::FromFile("$d\test$($p[1]).png"); $g.DrawImage($a,0,$n*450,800,450); $g.DrawImage($b,800,$n*450,800,450); $a.Dispose(); $b.Dispose(); $n++ }
$o.Save("$d\vgl.jpg",[Drawing.Imaging.ImageFormat]::Jpeg)
