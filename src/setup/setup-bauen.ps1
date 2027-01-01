# Baut Weitergeben\DCS-Career-Setup.exe aus den Programmdateien. Der Ordner "Daten" wird nie eingepackt.
# Aufruf: Rechtsklick > Mit PowerShell ausfuehren
$ErrorActionPreference = 'Stop'
$root = Split-Path (Split-Path $PSScriptRoot)
$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$out = Join-Path $root 'Weitergeben'
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('dcs-career-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $out, $tmp | Out-Null
$utf8 = New-Object Text.UTF8Encoding $true

$files = @(Get-Item "$root\DCS-Career.exe", "$root\LIESMICH.txt", "$root\README.txt", "$root\build.cmd") + @(Get-ChildItem "$root\app", "$root\dcs", "$root\src" -Recurse -File)
# Reste vom Entwickeln bleiben draussen: Testseiten mit Unterstrich am Anfang und die alte look-Datei
$rest = @($files | Where-Object { $_.Name -like '_*' -or $_.Name -eq 'look-alt.js' })
$files = @($files | Where-Object { $rest -notcontains $_ })
$rest | ForEach-Object { "Nicht eingepackt: $($_.FullName.Substring($root.Length + 1))" }
$names = $files | ForEach-Object { $_.FullName.Substring($root.Length + 1) }
[IO.File]::WriteAllLines("$tmp\dateien.txt", [string[]]$names, $utf8)

# Installer und Deinstaller entstehen aus derselben Quelle. Der Deinstaller enthaelt nur die Liste der Dateien.
function Build-Exe($target, $extra) {
  $opts = @('/nologo', '/target:winexe', '/optimize+', '/highentropyva+', '/codepage:65001', "/out:`"$target`"", "/win32icon:`"$root\src\icon.ico`"", "/win32manifest:`"$PSScriptRoot\setup.manifest`"",
    '/r:System.dll', '/r:System.Core.dll', '/r:System.Drawing.dll', '/r:System.Windows.Forms.dll', "/resource:`"$tmp\dateien.txt`",dateien.txt") + $extra +
    @("`"$PSScriptRoot\Setup.cs`"", "`"$root\src\Dcs.cs`"", "`"$root\src\Sprache.cs`"", "`"$root\src\Version.cs`"")
  [IO.File]::WriteAllLines("$tmp\csc.rsp", [string[]]$opts, $utf8)
  & $csc "@$tmp\csc.rsp"
  if ($LASTEXITCODE -ne 0) { throw 'Der Installer konnte nicht gebaut werden.' }
}
try {
  Build-Exe "$tmp\Deinstallieren.exe" @('/define:ENTFERNEN')
  $payload = @("`"$PSScriptRoot\Fenster.cs`"", "/resource:`"$tmp\Deinstallieren.exe`",Deinstallieren.exe")
  $payload += for ($i = 0; $i -lt $files.Count; $i++) { "/resource:`"$($files[$i].FullName)`",`"datei/$($names[$i].Replace('\', '/'))`"" }
  Build-Exe "$out\DCS-Career-Setup.exe" $payload
}
finally { Remove-Item $tmp -Recurse -Force }

# Pruefsumme zum Weitergeben: Damit kann jeder feststellen, ob der Download unveraendert ist.
$sum = (Get-FileHash "$out\DCS-Career-Setup.exe" -Algorithm SHA256).Hash
$text = @"
DCS-Career-Setup.exe
SHA-256: $sum

DEUTSCH
Das Setup ist nicht digital signiert. Windows kennt den Herausgeber deshalb nicht und kann beim Start davor warnen.
Ob deine Datei unverändert ist, prüfst du so: PowerShell im Ordner der Datei öffnen und eingeben
  Get-FileHash .\DCS-Career-Setup.exe
Stimmt der angezeigte Wert mit dem oben überein, ist die Datei unverändert. Stimmt er nicht, starte sie nicht.
Das Setup braucht keine Administratorrechte und lädt nichts aus dem Internet nach. Der komplette Quelltext liegt
nach der Installation in den Ordnern src, app und dcs.

ENGLISH
The setup is not digitally signed. Windows therefore does not know the publisher and may warn you when you start it.
To check that your file is unchanged, open PowerShell in the folder of the file and enter
  Get-FileHash .\DCS-Career-Setup.exe
If the value shown matches the one above, the file is unchanged. If it does not, do not run it.
The setup needs no administrator rights and downloads nothing from the internet. The complete source code is in the
folders src, app and dcs after installation.
"@
[IO.File]::WriteAllText("$out\Pruefsumme - Checksum.txt", ($text -replace "`r?`n", "`r`n"), $utf8)
"Fertig: $out\DCS-Career-Setup.exe ($($files.Count) Dateien)"
