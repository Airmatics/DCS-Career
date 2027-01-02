# Security

## Reporting a security problem

Please do not open a public issue for a security problem. [Report it privately](../../security/advisories/new) instead. Describe what you found, which version you use and how the problem can be reproduced.

Only the latest version receives fixes.

## The right address

The only official address is `https://airmatics.github.io/DCS-Career/`. DCS Career never asks for a password, and it does not ask you to download or run a program.

## How DCS Career is built

- DCS Career is a web page without a program file. It runs inside the protected environment of the browser.
- It can only open folders that you choose yourself. The browser asks for your permission and lets you take it back at any time.
- In the DCS folder it writes only its recording script (`Scripts\Hooks\DCS-Logbuch.lua`), and only when you click "Set up in DCS". That script runs inside DCS and writes the recordings (`Logbuch`).
- In the backup folder it writes only into the subfolder `DCS-Career-Sicherung`.
- A content security policy allows the page to load content only from its own address. Connections to other servers are blocked.
- There is no account, no usage data and no advertising.
- If you connect a squadron, pilot files are exchanged through the folder you choose. Anyone with access to that folder can read and delete them.

## The earlier Windows program

Versions 2.0 and 2.0.1 were a Windows program. They no longer receive fixes. If you still want to use one of them, compare the checksum with the one in its [release notes](../../releases) before you start it.
