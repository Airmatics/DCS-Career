<p align="center">
  <img src="docs/images/cover.jpg" alt="A green logbook with golden wings and the title DCS Career, Pilot Logbook, on a wooden table with medals, coins and a squadron patch">
</p>

# DCS Career

A free pilot logbook for DCS World. After each mission your flight is added automatically, and your pilot earns points, promotions and medals for it.

DCS Career runs on Windows, in English and German. It needs no account and no internet connection.

<a href="../../releases/latest"><img src="docs/images/download.png" width="336" alt="Download DCS Career for Windows"></a>

[Features](#features) · [Screenshots](#screenshots) · [Installation](#installation) · [Safety and privacy](#safety-and-privacy) · [Building from source](#building-from-source) · [License](#license)

## Features

- Imports your flights from DCS World automatically, in single-player and multiplayer: date, map, mission, aircraft, flight time, airfields, landings and kills. You can also enter and edit flights by hand.
- Eight careers with real pilot ranks: US Air Force, US Navy, US Marine Corps, US Army, Bundeswehr, Royal Air Force, France and Russia/Soviet Union.
- 89 medals, badges and coins in each career, more than 200 in total. They match your pilot's nation, and historical medals can only be earned in historical aircraft.
- A hangar with separate statistics for every aircraft, personal records and new orders every week.
- A Patch Workshop where you design your own embroidered patches from 159 motifs and 21 shapes and send them to friends.
- A squadron page that shows your friends' pilots. You connect through a shared cloud folder or by sending a file.
- A squadron bar that fills up with your medals, patches and models.
- Your flying year in review, with a picture to share.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/01-overview.jpg" alt="Overview page with the pilot's file, ribbons, totals and weekly orders"><br>Overview with rank, ribbons and this week's orders</td>
    <td width="50%"><img src="docs/images/02-logbook.jpg" alt="Logbook page with a table of flights"><br>Every flight, with the medals it brought</td>
  </tr>
  <tr>
    <td><img src="docs/images/03-medals.jpg" alt="Medals page with medals in a display case"><br>Medals of the US Air Force career</td>
    <td><img src="docs/images/04-squadron-bar.jpg" alt="Squadron bar with a medal cabinet, patches, a record board and models"><br>The squadron bar fills up by itself</td>
  </tr>
  <tr>
    <td><img src="docs/images/05-patch-editor.jpg" alt="Patch editor with an embroidered eagle patch"><br>Designing a patch</td>
    <td><img src="docs/images/07-hangar.jpg" alt="Hangar page with photos and statistics of five aircraft"><br>Hangar with separate statistics for every aircraft</td>
  </tr>
</table>

<details>
<summary>More screenshots</summary>
<br>
<table>
  <tr>
    <td width="50%"><img src="docs/images/06-patch-workshop.jpg" alt="Patch Workshop with six finished patches and eight templates"><br>Finished patches and templates</td>
    <td width="50%"><img src="docs/images/08-statistics.jpg" alt="Statistics page with kills by target type, flight time per month and a comparison of all aircraft"><br>Kills by target type and all aircraft compared</td>
  </tr>
  <tr>
    <td><img src="docs/images/09-squadron.jpg" alt="Squadron page with five pilots and the shared weekly order"><br>A squadron with the pilots of your friends</td>
    <td><img src="docs/images/10-unlocks.jpg" alt="Window for choosing frames, some of them still locked"><br>Frames unlocked by promotions and medals</td>
  </tr>
  <tr>
    <td><img src="docs/images/11-flying-year.jpg" alt="Page of the flying year with the promotion to Lieutenant Colonel and the new medals"><br>The flying year in review</td>
    <td><img src="docs/images/12-automatic-import.jpg" alt="Window for setting up the import from DCS"><br>Setting up the automatic import</td>
  </tr>
</table>
</details>

All pilots and flights in the pictures are made up.

## Installation

1. Download `DCS-Career-2.0-Portable.zip` from the [latest release](../../releases/latest).
2. Right-click the ZIP file and choose "Extract All". Put the folder `DCS-Career` in a permanent place, for example "Documents". Do not use `C:\Program Files`, because the program is not allowed to save data there.
3. Double-click `DCS-Career.exe`. You can switch between English and German at the bottom left.
4. For the automatic import, click "DCS import" on the left and then "Set up in DCS". Restart DCS once. From then on, new flights appear in the logbook after the mission has ended.

If you installed version 2.0 with the setup, you do not need to change anything. The program is the same.

DCS Career was developed and tested on Windows 11. Windows 10 should work as well, but has not been tested. The window is displayed by Microsoft Edge, which is part of Windows, or by Google Chrome.

To update, close DCS Career and unzip the new version. Then copy the folder `Daten` with your pilots and flights from the old folder next to the new `DCS-Career.exe`.

To remove the program, first remove the script under "DCS import". Then close the program and delete the folder `DCS-Career`. Your pilots and flights are in the subfolder `Daten`, so keep a copy if you still need them. If you used the setup, open Windows Settings > Apps > Installed apps instead.

### Why there is no setup at the moment

Windows Defender currently flags the setup of version 2.0 as `Trojan:Win32/Wacatac.B!ml`. This is an automatic machine-learning detection and most likely a false positive. It was reported to Microsoft on January 2, 2027, and the review is still in progress.

The ZIP file contains the same program without the setup. Defender did not flag it in tests on January 2, 2027. If your antivirus program reports something, please do not turn it off. Open an [issue](../../issues) instead.

### If Windows shows a warning

The program is not digitally signed. Windows may therefore say "Windows protected your PC" and "Unknown publisher" when you start it. This only means that Windows does not know who published the file.

Check your download before you unzip it. Open PowerShell in the folder with the file and enter:

```powershell
Get-FileHash .\DCS-Career-2.0-Portable.zip
```

Compare the value under "Hash" with the SHA-256 value in the [release notes](../../releases/latest). If the values differ, do not use the file. If they match, you have the original file. Whether you trust it is up to you: the complete source code is in this repository, and you can [build the program yourself](#building-from-source). To continue, click "More info" and then "Run anyway".

### Good to know

- In multiplayer, the server decides what DCS reports. If something is missing in a flight, you can add it by hand.
- Emergency landings are not recognized automatically. You set them in the flight yourself.

## Safety and privacy

- DCS Career needs no administrator rights and downloads nothing.
- DCS Career does not connect to the internet. It collects no usage data and does not check for updates.
- The program window talks to a small server inside the program. It only answers requests from your own PC.
- Your pilots, flights and pictures stay on your PC. The program makes automatic backups of them.
- If you use a cloud folder for your squadron, the cloud service syncs it, not DCS Career.
- The files of DCS itself are not changed.

This is what ends up on your PC:

| Location | Content |
| --- | --- |
| The folder `DCS-Career`, wherever you put it | The program and its guides. The subfolder `Daten` holds your data. |
| `Saved Games\DCS\Scripts\Hooks\DCS-Logbuch.lua` | The script that records your flights, only if you use the automatic import. |
| `Saved Games\DCS\Logbuch` | The recordings. In multiplayer they can contain the names of other players. They stay there when you remove the program, and you may delete them. |
| `%LOCALAPPDATA%\DCS-Logbuch` | The browser profile of the program window. |

The setup of version 2.0 puts the program into `%LOCALAPPDATA%\Programs\DCS-Career`. It also adds shortcuts and an entry in the list of installed apps.

## Building from source

You only need Windows. The build uses the C# compiler of the .NET Framework, which is part of Windows.

1. Click "Code" and "Download ZIP" at the top of this page, and unzip the file.
2. Run `build.cmd`. It creates `DCS-Career.exe` in the same folder, and you can start it right away.
3. To build the setup as well, right-click `src\setup\setup-bauen.ps1` and choose "Run with PowerShell". You find the setup in the new folder `Weitergeben`.

A program or setup you build yourself has a different checksum from the one in the release, because the compiler writes the time of the build into the file.

| Folder | Content |
| --- | --- |
| `app` | User interface (JavaScript, CSS, HTML) and its pictures |
| `src` | Program and setup (C#) |
| `dcs` | Recording script for DCS (Lua) |
| `docs` | Pictures for this page |

The complete guide to the program is in [README.txt](README.txt), in German in [LIESMICH.txt](LIESMICH.txt). The sections about installing and uninstalling describe the setup. Comments in the code and many file names are in German.

## Questions and bugs

Please open an [issue](../../issues). Describe what happened and which version you use. You find the version in the program under "Data and backup". Please do not attach your data folder or pilot files, because they contain your flights and names.

If you have found a security problem, please read [SECURITY.md](SECURITY.md) first.

## License

You may use DCS Career free of charge. The source code is public so that anyone can check what the program does. It is not open source: changed versions may not be published. The details are in [LICENSE.md](LICENSE.md).

## Credits and legal note

DCS Career is an unofficial fan project. It is not affiliated with or endorsed by Eagle Dynamics. DCS World is a product of Eagle Dynamics. Trademarks and names belong to their respective owners.

The photos in the program and in the screenshots are public domain images from Wikimedia Commons, most of them by the US military. They do not imply any endorsement by the US military. [README.txt](README.txt) lists the file names under "PICTURE CREDITS". The ready-made pilot portraits were created with AI.
