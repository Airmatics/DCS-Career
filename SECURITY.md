# Security

## Reporting a security problem

Please do not open a public issue for a security problem. [Report it privately](../../security/advisories/new) instead. Describe what you found, which version you use and how the problem can be reproduced.

Only the latest version receives fixes.

## Checking your download

Download DCS Career only from the [releases page](../../releases/latest) of this repository. To check that the file reached you unchanged, open PowerShell in the folder with the file and enter:

```powershell
Get-FileHash .\DCS-Career-2.0-Portable.zip
```

The value under "Hash" has to match the SHA-256 value in the release notes. If it does not, do not use the file.

The checksum shows that your file is the same as the one published here. It does not replace your own judgment of whether you trust the source.

## How DCS Career is built

- The program never asks for administrator rights. The setup of version 2.0 installs it only for the current Windows account.
- The program and its window communicate through a server that is bound to `localhost`. Requests from other devices and from other websites are rejected.
- The pages of the program may only load content from that server. A content security policy blocks everything else.
- The program itself opens no connections to the internet. It has no update check and sends no usage data.
- In the DCS folder the program only writes its recording script (`Scripts\Hooks\DCS-Logbuch.lua`) and the recordings (`Logbuch`).
- If you connect a squadron, pilot files are exchanged through the folder you choose. Anyone with access to that folder can read and delete them.
