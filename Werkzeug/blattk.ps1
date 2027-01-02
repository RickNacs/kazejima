# Ausschnitt (ohne Menü) der Werkstattbilder zu Blättern: blatt.ps1 -n skyline,kitsune -aus s1
param($n,$aus='s1',$b=960,$h=620,$x=520,$y=300,$w=1400)
Add-Type -AssemblyName System.Drawing; if($n -is [string]){$n=$n -split ','}; $d='D:\KazejimaUnreal\Werkzeug\autos\bilder\kit2'; $r=[int]($w*$h/$b)
$o=New-Object Drawing.Bitmap ($b*2),($h*$n.Count); $g=[Drawing.Graphics]::FromImage($o); $g.InterpolationMode='HighQualityBicubic'; $k=0
foreach($p in $n){ foreach($s in '','_h'){ $i=[Drawing.Image]::FromFile("$d\w_s_$p$s.png"); $f=$i.Width/1920; $g.DrawImage($i,[Drawing.Rectangle]::new(($k%2)*$b,[math]::Floor($k/2)*$h,$b,$h),[Drawing.Rectangle]::new($x*$f,([math]::Min($y,1080-$r))*$f,$w*$f,$r*$f),'Pixel'); $i.Dispose(); $k++ } }
$o.Save("$d\$aus.jpg",[Drawing.Imaging.ImageFormat]::Jpeg)
