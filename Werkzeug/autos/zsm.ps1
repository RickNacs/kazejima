param([string]$n,[string]$b='vorn,heck',[string]$aus='alle',[int]$sp=2)
Add-Type -AssemblyName System.Drawing; $d='D:\KazejimaUnreal\Werkzeug\autos\bilder'; $L=@(); foreach($x in $n.Split(',')){ foreach($y in $b.Split(',')){ if(Test-Path "$d\${x}_$y.jpg"){ $L+="$d\${x}_$y.jpg" } } }
$w=1900/$sp; $h=$w*620/1100; $o=New-Object Drawing.Bitmap 1900,([int]($h*[math]::Ceiling($L.Count/$sp))); $g=[Drawing.Graphics]::FromImage($o); $g.InterpolationMode='HighQualityBicubic'; $k=0
foreach($p in $L){ $i=[Drawing.Image]::FromFile($p); $g.DrawImage($i,[single](($k % $sp)*$w),[single]([math]::Floor($k/$sp)*$h),[single]$w,[single]$h); $i.Dispose(); $k++ }; $o.Save("$d\$aus.jpg",[Drawing.Imaging.ImageFormat]::Jpeg)
