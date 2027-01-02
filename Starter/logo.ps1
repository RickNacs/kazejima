# Malt das Logo (gleich wie bisher) nach icon.ico
$tmp = $PSScriptRoot
  Add-Type -AssemblyName System.Drawing
  # Logo: rote Sonne, Vulkan und ein Sportwagen auf dunklem Grund
  function Male([int]$g) {
    $b = [Drawing.Bitmap]::new($g, $g); $z = [Drawing.Graphics]::FromImage($b); $z.SmoothingMode = 'AntiAlias'; $z.PixelOffsetMode = 'HighQuality'; $z.ScaleTransform($g / 256, $g / 256)
    $farbe = { param($c) [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($c)) }
    $punkte = { param([float[]]$l) , [Drawing.PointF[]]@(for ($i = 0; $i -lt $l.Count; $i += 2) { [Drawing.PointF]::new($l[$i], $l[$i + 1]) }) }
    $k = [Drawing.Drawing2D.GraphicsPath]::new(); foreach ($e in @(4, 4, 180), @(148, 4, 270), @(148, 148, 0), @(4, 148, 90)) { $k.AddArc($e[0], $e[1], 104, 104, $e[2], 90) }; $k.CloseFigure()
    $z.FillPath([Drawing.Drawing2D.LinearGradientBrush]::new([Drawing.PointF]::new(0, 0), [Drawing.PointF]::new(0, 256), [Drawing.ColorTranslator]::FromHtml('#1d2a5c'), [Drawing.ColorTranslator]::FromHtml('#0a0f24')), $k)
    $z.SetClip($k); $z.FillEllipse((& $farbe '#e8301f'), 62, 26, 132, 132)
    if ($g -ge 32) { $z.FillPolygon((& $farbe '#31447f'), (& $punkte (0, 186, 98, 96, 112, 92, 144, 92, 158, 96, 256, 186))); $z.FillPolygon((& $farbe '#ffffff'), (& $punkte (98, 96, 112, 92, 144, 92, 158, 96, 180, 116, 163, 112, 150, 126, 134, 113, 118, 128, 100, 112, 77, 116))) }
    $z.FillRectangle((& $farbe '#0d1330'), 0, 186, 256, 70)
    $w = [Drawing.Drawing2D.GraphicsPath]::new(); $w.AddPolygon((& $punkte (18, 190, 24, 166, 34, 158, 72, 152, 104, 128, 156, 126, 190, 150, 226, 160, 240, 174, 240, 194, 20, 196)))
    $z.FillPath((& $farbe '#ffffff'), $w); $z.FillPolygon((& $farbe '#ffffff'), (& $punkte (14, 138, 46, 138, 46, 145, 38, 156, 28, 156, 32, 145, 14, 145)))
    if ($g -ge 32) { $z.FillPolygon((& $farbe '#16204a'), (& $punkte (86, 151, 108, 134, 128, 133, 128, 151))); $z.FillPolygon((& $farbe '#16204a'), (& $punkte (135, 133, 153, 132, 178, 151, 135, 151))); $z.FillRectangle((& $farbe '#e8301f'), 20, 172, 218, 7) }
    foreach ($x in 66, 194) { $z.FillEllipse((& $farbe '#0a0f24'), $x - 27, 164, 54, 54); $z.FillEllipse((& $farbe '#ffffff'), $x - 14, 177, 28, 28) }
    $m = [IO.MemoryStream]::new(); $b.Save($m, [Drawing.Imaging.ImageFormat]::Png); $z.Dispose(); $b.Dispose(); , $m.ToArray()
  }
  $bilder = foreach ($g in 16, 24, 32, 48, 64, 128, 256) { , @($g, (Male $g)) }
  $ico = [IO.MemoryStream]::new(); $w = [IO.BinaryWriter]::new($ico); $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]$bilder.Count); $pos = 6 + 16 * $bilder.Count
  foreach ($x in $bilder) { $w.Write([byte]($x[0] % 256)); $w.Write([byte]($x[0] % 256)); $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]32); $w.Write([uint32]$x[1].Length); $w.Write([uint32]$pos); $pos += $x[1].Length }
  foreach ($x in $bilder) { $w.Write([byte[]]$x[1]) }
  [IO.File]::WriteAllBytes("$tmp\icon.ico", $ico.ToArray())
