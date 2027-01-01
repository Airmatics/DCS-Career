@echo off
rem Baut DCS-Career.exe neu. Nur noetig, wenn etwas in src\ geaendert wurde.
rem Nutzt den in Windows enthaltenen C#-Compiler, es wird nichts heruntergeladen.
setlocal
cd /d "%~dp0"
set CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe
if not exist "%CSC%" set CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe
"%CSC%" /nologo /target:winexe /optimize+ /highentropyva+ /codepage:65001 /out:DCS-Career.exe /win32icon:src\icon.ico /win32manifest:src\programm.manifest ^
  /r:System.dll /r:System.Core.dll /r:System.Web.Extensions.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll src\Program.cs src\Dcs.cs src\DcsBilder.cs src\Staffel.cs src\Sprache.cs src\Version.cs
if errorlevel 1 (echo. & echo Fehler beim Bauen. Laeuft DCS-Career noch? & exit /b 1)
echo Fertig: DCS-Career.exe
