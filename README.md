<p align="center">
  <img src="docs/images/cover.jpg" alt="A green logbook with golden wings and the title DCS Career, Pilot Logbook, on a wooden table with medals, coins and a squadron patch">
</p>

# DCS Career

A free pilot logbook for DCS World. After each mission your flight is added automatically, and your pilot earns points, promotions and medals for it.

DCS Career runs in Microsoft Edge or Google Chrome on Windows, in English and German. There is no program to download or install, and you need no account.

<a href="https://airmatics.github.io/DCS-Career/"><img src="docs/images/open.png" width="336" alt="Open DCS Career in your browser"></a>

[Features](#features) · [Screenshots](#screenshots) · [Getting started](#getting-started) · [Safety and privacy](#safety-and-privacy) · [Source code](#source-code) · [License](#license)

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
    <td><img src="docs/images/12-automatic-import.jpg" alt="Window with the three steps for connecting DCS Career to DCS"><br>Connecting DCS Career to DCS</td>
  </tr>
</table>
</details>

All pilots and flights in the pictures are made up.

## Getting started

1. Open [DCS Career](https://airmatics.github.io/DCS-Career/) in Microsoft Edge or Google Chrome and create your pilot. You can switch between English and German at the bottom left.
2. Click "DCS import" on the left, then "Copy path" and "Choose DCS folder". In the window that opens, paste the path into the address bar at the top, press Enter and confirm the folder. The browser asks whether DCS Career may access it.
3. Click "Set up in DCS" and restart DCS once. From then on, new flights appear in the logbook shortly after the mission has ended. If DCS Career was closed, it catches up the next time you open it.
4. Click "Data and backup" and choose a folder for the backup, for example in "Documents". **Your logbook is stored in the browser. If you delete the browser data without a backup, it is gone.**

If you like, click "Install as an app" under "Data and backup". DCS Career then gets its own window and icon, and the browser remembers the permission for your folders. Otherwise it may ask again after a restart.

There is nothing to update by hand. When a new version is online, DCS Career offers to load it.

### Coming from the Windows program

Click "Load an existing logbook" on the first page and choose the folder `Daten` of the Windows program. It is only read, not changed. If you already created a pilot, you find the same function under "Data and backup".

If you installed the program with the setup, the browser may not open its folder. In that case, click "Data and backup" and "Open folder" in the Windows program, copy the folder `Daten` to your desktop and choose the copy. The script in DCS stays the same.

### Good to know

- The automatic import and the backup need Edge or Chrome on a PC. In Firefox and Safari you can only enter flights by hand.
- The hangar can show the aircraft pictures from your DCS installation. Browsers do not allow access to `C:\Program Files`, so this only works if DCS World is installed somewhere else. Otherwise you see outline drawings or your own screenshots.
- In multiplayer, the server decides what DCS reports. If something is missing in a flight, you can add it by hand.
- Emergency landings are not recognized automatically. You set them in the flight yourself.
- DCS Career was tested on Windows 11 with Edge and Chrome. Windows 10 should work as well, but has not been tested.

### To stop using it

First remove the script under "DCS import". Then uninstall the app, if you installed it, and delete the data of `airmatics.github.io` in the settings of your browser. Your backup folder stays until you delete it.

## Safety and privacy

- DCS Career is a web page. It contains no program file, and it can only open the folders you choose yourself. The browser asks you first.
- Your pilots, flights and pictures stay on your PC. They are not uploaded.
- DCS Career collects no usage data. A content security policy blocks connections to other servers.
- After the first visit it also works without an internet connection.
- The page is hosted by GitHub. As with any website, GitHub receives your IP address when you open it.
- If you use a cloud folder for your squadron, the cloud service syncs it, not DCS Career.
- The files of DCS itself are not changed.

This is what ends up on your PC:

| Location | Content |
| --- | --- |
| The storage of your browser | The page itself and your logbook. |
| `DCS-Career-Sicherung` in the folder you choose | The backup, only if you set it up. It is updated after every change and also keeps older versions. |
| `Saved Games\DCS\Scripts\Hooks\DCS-Logbuch.lua` | The script that records your flights, only if you use the automatic import. |
| `Saved Games\DCS\Logbuch` | The recordings. In multiplayer they can contain the names of other players. You may delete them. |

### The earlier Windows program

Until version 2.0.1, DCS Career was a Windows program. You still find it under [releases](../../releases), and its source code [here](../../tree/v2.0.1). **Some antivirus programs flag it.** Windows Defender reports the setup as `Trojan:Win32/Wacatac.B!ml`, and on January 2, 2027, 7 of 69 scanners on VirusTotal flagged `DCS-Career.exe`. These are generic or automatic detections and most likely false positives. The setup was reported to Microsoft on the same day.

The browser version contains no program file and has the same features, apart from the limit on hangar pictures mentioned [above](#good-to-know). Please use it instead. If your antivirus program reports something there too, do not turn it off. Open an [issue](../../issues) instead.

## Source code

What you see in the folder `docs` is exactly what runs in your browser. Nothing is compiled or hidden.

| Folder | Content |
| --- | --- |
| `docs` | The web page (JavaScript, CSS, HTML) and its pictures |
| `docs/dcs` | Recording script for DCS (Lua) |
| `docs/images` | Pictures for this description |
| `tools` | Small helpers for testing and publishing |

To run it on your own PC, install [Node.js](https://nodejs.org/), download this repository and enter `node tools/server.js`. Then open `http://localhost:47900/DCS-Career/`. After a change, run `node tools/bauen.js` so that the browser notices the new version.

The complete guide is in [README.txt](README.txt), in German in [LIESMICH.txt](LIESMICH.txt). Comments in the code and many file names are in German.

## Questions and bugs

Please open an [issue](../../issues). Describe what happened and which version you use. You find the version under "Data and backup". Please do not attach your backup folder or pilot files, because they contain your flights and names.

If you have found a security problem, please read [SECURITY.md](SECURITY.md) first.

## License

You may use DCS Career free of charge. The source code is public so that anyone can check what it does. It is not open source: changed versions may not be published. The details are in [LICENSE.md](LICENSE.md).

## Credits and legal note

DCS Career is an unofficial fan project. It is not affiliated with or endorsed by Eagle Dynamics. DCS World is a product of Eagle Dynamics. Trademarks and names belong to their respective owners.

The photos in DCS Career and in the screenshots are public domain images from Wikimedia Commons, most of them by the US military. They do not imply any endorsement by the US military. [README.txt](README.txt) lists the file names under "PICTURE CREDITS". The ready-made pilot portraits were created with AI.
