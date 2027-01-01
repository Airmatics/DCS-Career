DCS CAREER
==========

A pilot logbook for DCS World. The program used to be called DCS-Logbuch.
Unofficial fan project, not affiliated with Eagle Dynamics. See LEGAL NOTE for more.
Deutsche Anleitung: LIESMICH.txt

Some files and folders have German names, even if you use the program in English. This guide
explains them where they come up.


INSTALLATION
1. Double-click DCS-Career-Setup.exe. If Windows shows a warning, read the next section first.
2. Choose "Deutsch" or "English" at the top of the window.
3. "Import flights from DCS automatically" puts a small script into your DCS folder. If you do
   not want that, clear the checkbox. Then click "Install".
4. After that, start DCS Career from the Start menu or with the shortcut on your desktop.

The program is called DCS-Career.exe and is located in %LOCALAPPDATA%\Programs\DCS-Career.
It is installed only for your Windows account and needs no administrator rights.
The window uses Microsoft Edge, which is included in Windows (or Chrome if Edge is missing).
The program can only be reached from this PC and needs no internet connection.

New version: close DCS Career, wait a moment and run the new setup. Your pilots and flights
are kept. To see which version you have, click "Data and backup" on the left.
Uninstalling: Windows Settings > Apps > Installed apps > DCS Career. This also removes the
script from DCS. You are asked whether to delete your pilots, flights and pictures as well.


WINDOWS WARNING
The setup is not digitally signed. When you start it, Windows SmartScreen may therefore say
"Windows protected your PC" and "Unknown publisher". This only means that Windows does not know
the publisher. Whether you trust the source is up to you.
1. Compare the checksum first. It is in the file "Pruefsumme - Checksum.txt". Open the folder
   with the setup in File Explorer, click the address bar at the top, type powershell and press
   Enter. Then enter:
     Get-FileHash .\DCS-Career-Setup.exe
2. If the value under "Hash" does not match the one in the file, do not run the setup.
3. If it matches and you trust the source, click "More info" and then "Run anyway".
The checksum shows whether the file reached you unchanged. It does not show whether you can
trust the source.
If your antivirus program reports something, do not simply turn it off. Compare the checksum,
and if in doubt, do not run the setup.

The setup needs no administrator rights and downloads nothing. After installation, the complete
source code is in the folders src, app and dcs. The program can only be reached from your own
PC and sends nothing to the internet. If you use a cloud folder for your squadron, the cloud
service syncs it, not DCS Career.


STILL HAVE THE OLD DCS-LOGBUCH INSTALLED?
Just run the new setup. It updates the old installation in place.
- Pilots, flights and pictures are kept.
- The old shortcut is replaced by "DCS Career".
- The folder is still called %LOCALAPPDATA%\Programs\DCS-Logbuch.
- The recording script in DCS is still called DCS-Logbuch.lua.
If you ran the old logbook from a folder of your own, without a setup, the new setup does not
find it. In that case, install DCS Career, close both programs and copy the folder "Daten"
(your data) from the old folder next to the new DCS-Career.exe.


WITHOUT THE SETUP
If you have the whole program folder, you do not need the setup.
1. Put the folder in a permanent place, for example "Documents". Do not use "C:\Program Files",
   the program is not allowed to save data there. The folder can have any name you like.
2. Double-click DCS-Career.exe. Keep everything in the folder together.
3. Optional: right-click the EXE > Show more options > Send to > Desktop.


LANGUAGE
DCS Career is available in German and English. You choose the language at the top of the setup
window and can change it at any time in the program with "Deutsch" and "English" at the bottom
left. If you do not choose, the program follows Windows: German on a German Windows, otherwise
English.
- The choice is stored in sprache.txt next to the EXE.
- It does not change your pilots and flights. Friends who use different languages can still
  exchange pilots.
- The English texts are in app\js\en.js, the switching in app\js\sprache.js and pictures with
  English lettering in app\look\en.


FIRST STEPS
1. "Create your first pilot": callsign, squadron, nation and picture. The program suggests the
   matching ranks based on nation and branch.
2. "Log a flight": if an aircraft is missing from your hangar, pick it right there in the form.
3. Medals and promotions come automatically when you save.
Just want to look around? "View sample pilot" creates a pilot with made-up flights. You can
delete it at any time.


PILOT PICTURE
Under "Create pilot" and "Edit profile" you can choose from eight ready-made pictures, from
World War I to today, and the drawing. You can also use your own picture: click the picture
field or drag the file into it. The list of ready-made pictures is in app\js\portraits.js.


AUTOMATIC IMPORT FROM DCS
A small script in DCS records your flights, in single-player and multiplayer.
Setting it up: leave the checkbox ticked during installation, or later click "DCS import" on
the left in the program and then "Set up in DCS". After that, restart DCS.
- Flights are entered after the mission has ended. If the logbook was closed, it catches up the
  next time you open it.
- A flight lasts from the first takeoff until you eject, the aircraft is lost or the mission
  ends. Landings in between count as landings. Flights of less than a minute are only entered
  if the aircraft was lost.
- The logbook records date, map, mission, aircraft, flight time, departure and arrival,
  landings, carrier landings, night flight, kills and result. You can change everything
  afterwards.
- The logbook does not recognize an emergency landing. You set that yourself in the flight.
- In multiplayer, the server decides what DCS reports. If something is missing, add it.
- The flights go to the selected pilot or to a fixed one. You set this under "DCS import".
  There you can also pause the import and remove the script from DCS.
Recordings: Saved Games\DCS\Logbuch. You may delete files that have been imported.


MEDALS
- Every medal can be earned several times, only challenge coins exist once. The counter (x3) is
  next to the medal. The ribbon carries oak leaves (silver = 5 more) or stars, and in the
  ribbon rack also a number.
- At the top of the page you filter by "Awarded", "Almost there" (at least halfway, the closest
  first) and "Still open".
- Medals are always worked out from the logbook. If you correct or delete a flight, medals,
  statistics and rank adjust.
- Your own picture or a different threshold: click the medal > "Adjust medal".
- Training flights count toward flight time and landings, but not toward combat medals.
- Medals with a ribbon appear in the ribbon rack, badges without a ribbon only under "Medals".
- Historical medals can only be earned in historical aircraft, for example World War II medals
  in the Bf 109, Fw 190, Spitfire, Mosquito, P-47, P-51, TF-51, F4U and I-16. The aircraft are
  listed under ERAS in app\js\catalog.js.


MEDALS OF THE NATIONS
Under "Edit profile" > "Ranks and medals of" you choose the career. It also decides which
medals you get: a German pilot receives the Bundeswehr Cross of Honor for Valor, a British
pilot the Victoria Cross, an American pilot the Medal of Honor.
- Conditions, points and unlocks are the same for all nations. One exception: two World War II
  medals count different aircraft depending on the nation, such as the Bf 109 and Fw 190.
- If you change the career, your medals are converted to those of the new nation right away.
- You see your friends with the medals of their own nation.
- Where no real counterpart exists, the medal is designed in the style of the nation. This is
  noted on the medal.
The assignment is in app\js\nations.js.


RANK
There are only pilot ranks: cadets, officers up to general and, in the US Army, the warrant
officers. You can choose from the USA (Air Force, Army, Navy, Marine Corps), the Bundeswehr,
the Royal Air Force, France and Russia/Soviet Union.
You get points for flight time (10 per hour), safe flights (5), kills (1 to 12 per target) and
medals (5 to 200). Click the rank to see the whole career.
Rough guide for the US Air Force: Captain after about 125 hours, Lieutenant Colonel after about
500 hours.
Faster or slower: lower or raise CAREER_POINTS in app\js\ranks.js.
If you do not want to begin as a cadet, change "Starts as" in the profile.


PICTURES IN THE HANGAR
If DCS is installed on this PC, the hangar shows an in-game picture or the drawing from your
DCS installation for each aircraft, also with Steam. The pictures are only displayed, not
copied. Which ones exist depends on your modules. Without DCS you see an outline drawing.
Aircraft with a picture come first, then the drawings. With two or more aircraft you can sort
them differently, for example by hours, kills or last flown, and filter by jet, helicopter,
propeller or transport. With seven or more there is also a search field.
Your own screenshot: click "Edit" in the hangar and drag the picture into the field. It always
comes first.


CUSTOMIZING YOUR FILE
Your file is the area at the top of the program with your picture, callsign, rank and ribbons.
Promotions and medals unlock frames, patches, callsign titles and backgrounds for it.
To choose: click the pilot picture or "Customize file". Locked items show what you need for
them. What a rank brings is shown in the career, what a medal brings is shown with the medal.
The pictures are in app\look and can be replaced with your own files of the same name.
The rules are in app\js\unlocks.js.
Your own patches from the Patch Workshop can be chosen here too, they are always unlocked.


PATCH WORKSHOP
Click "Patch Workshop" in the bar on the left. There you design your own embroidered patches,
from scratch or starting from one of eight templates.
1. Choose the basic shape (21 shapes), then the pattern (20), text panel and border.
2. Pick motifs. There are 159 in ten groups: wings, birds, animals, heads and helmets,
   aircraft and gear, weapons, symbols, sky and nature, shapes, flags.
3. Move, enlarge, rotate and flip the motifs on the patch, place them twice (left and right)
   and bring them forward or send them backward. They may stick out over the border.
4. Add text. It is embroidered, straight or curved, with an outline if you like, on a strip or
   on a banner.
5. Enter a name and save the patch. If you stop before that, the design stays in the workshop
   and you can continue later.
- Rotating: with the handle on the part, with the slider or as an exact number of degrees. You
  set the steps it snaps to (5, 15 or 45 degrees). You can also turn snapping off completely.
- Colors: from the palette of thread colors or a color of your own, separately for fabric,
  pattern, text panel, border, each motif and each text.
- Keyboard: the arrow keys move, with Shift in large steps. Del deletes, Ctrl+D duplicates,
  Ctrl+Z undoes, Ctrl+Y redoes.

Click a finished patch to see what you can do with it:
- Wear it: the patch is then pinned to your file. Friends in your squadron see it there too.
  You both need the newest version for this.
- Send it as a picture: save or copy it as a PNG, for example for Discord.
- Send it as a patch file (ending in .dcspatch): your friend loads it in their Patch Workshop
  with "Open patch file" or drags it into the window, and can then keep working on the patch.
Files: the editor is in app\js\studio.js, motifs and names in app\js\motivliste.js, checks and
pictures in app\js\patch.js, the embroidery in app\js\stick, preview pictures in app\look\teil.


PICTURE CREDITS
Nine backgrounds are real public domain photos from Wikimedia Commons, cropped and
color-matched. File names there:
  Above the Clouds   230323-F-LY743-1806 - Wraith takes to the skies.jpg
  Red Dawn           Five F-16 Fighting Falcon aircraft and a KC-135 ... DF-SC-84-00655.jpg
  Desert Storm       USAF F-16A F-15C F-15E Desert Storm pic 2.jpg
  Jungle             UH-1D helicopters in Vietnam 1966.jpg
  Caucasus           A-10A 91st TFS in flight 1987.JPEG
  Honor Formation    Thunderbirds perform first Delta Formation sortie of 2015.jpg
  High Seas          Grumman F-14A Tomcats of VF-142 fly over USS Dwight D. Eisenhower.jpg
  Northern Lights    Aurora borealis over Eielson Air Force Base, Alaska.jpg
  Convoy 1944        Consolidated B-24D Liberators of the 93rd Bomb Group, circa in 1943.jpg
The photos do not imply any endorsement by the US military.
The eight ready-made pilot pictures were created with AI.


SQUADRON: SEEING YOUR FRIENDS' PILOTS
Click "Squadron" on the left. You also find the detailed instructions there.
Way 1, shared folder (runs by itself once it is set up):
  1. You and your friend install Dropbox. A free account is enough.
  2. Create a folder inside your Dropbox folder, for example "Squadron", and share it with your
     friend. They need permission to edit files in it and have to accept the invitation.
  3. Both of you in DCS Career: Squadron > Set up > Choose folder, pick the same folder, tick
     your own pilot, Save.
  OneDrive or Google Drive work too, as long as the shared folder shows up in File Explorer for
  both of you.
Way 2, sending a file: Squadron > Set up > Save pilot file, then send the file. The other
person clicks Squadron > Open pilot file or drags the file into the window.
- You both need DCS Career, ideally the newest version.
- Friends can only view your flights.
- Profile, name, flights, aircraft and the patch of your own that you wear are always included.
  Notes and your own pilot picture are only shared if you allow it. Notes of automatic flights
  may contain names of other players.
- Anyone with access to the folder can read and delete the files in it. Only share it with
  people you trust.


SQUADRON MEDALS
Ten medals are only for joint combat missions. A flight counts as joint if you and a friend
were in the air at the same time on the same map and are connected under "Squadron". The
logbook recognizes this by itself and adds the other pilots to the flight.
Single-player flights from DCS do not count. For flights entered by hand, the takeoff time must
be correct.


SQUADRON CREST
Squadron > "Design squadron crest": choose emblem, shape, pattern, colors, name and motto. The
crest hangs in your file and in the squadron bar. Friends get it with the next sync and can
change it too. The latest change counts.


WEEKLY ORDERS
Every week, starting on Monday, you get three orders based on your recent flights. You find
them in the overview. Each completed order counts as a medal and brings points, and all three
together bring one more. There is also a goal for the whole squadron, and at least two of you
have to contribute to it. The tasks are in app\js\weekly.js.


CHALLENGE COINS
Twelve coins for especially hard feats. Each one exists only once, and your earlier flights
count. You find them under "Medals", coins you have earned stand in the coin rack in the
squadron bar. Click a coin to see which flight earned it.
- Each coin brings its own callsign title or patch that you cannot get anywhere else.
- From 5 coins: the Commander's frame for your file.
- With all 12: the background "The Collection" and two officer's sabers for the bar.
- Three coins are secret. Until you have one, it only says "Classified" and gives a hint.
- Each coin brings 15 career points, once.
The rules are in app\js\awards.js. Careful: the secret ones are in there too.


FLYING YEAR
Your look back at a year: flight time, favorite aircraft, best missions, medals and squadron.
At the end there is a picture to save or copy, for example for Discord. From mid-December to
the end of January you find it in the overview, otherwise under "Statistics".


RECORDS
Under "Statistics" you find your personal bests: longest flight, most kills in one flight,
longest streak without a loss and more. With the selection above them you can limit them to a
single aircraft. If you break a record, the logbook tells you after the flight. Training
flights do not count toward kill records. The rules are in app\js\records.js.
Below that, a table compares all aircraft. Click a column to sort by it, click again to reverse
the order.


SQUADRON BAR
Your own room fills up by itself: the most valuable medals hang in the cabinet, all unlocked
patches and the one of your own that you wear hang on the beam. The records are on the board.
Models, a helmet, a bell and more are added as you achieve things. What is still missing is
listed below the room.
Your own photos: click one of the four picture frames. "Full screen" shows the room large, Esc
ends it. The sign shows the squadron from the pilot profile.


DATA AND BACKUP
Everything is in the subfolder "Daten" (data) next to DCS-Career.exe. To open it, click
"Data and backup" on the left in the program, then "Open folder".
  data.json      all pilots, flights, your own patches and settings
  bilder\        uploaded pictures
  sicherungen\   automatic backups (the last 40)
  freunde\       your friends' pilot files that you opened by hand
  staffel.json   the shared folder you chose
A backup is made before the first change of a day and before a pilot is deleted.

Backup: close the program and copy the folder "Daten".
Moving to another PC: install DCS Career there and, with the program closed, put the folder
"Daten" next to DCS-Career.exe.
Restoring a backup: close the program, rename the existing data.json, copy the file you want
from "sicherungen" to "Daten" and rename it to data.json.


PASSING IT ON AND PUTTING IT ONLINE
This section is for anyone who offers DCS Career for download themselves.
- Upload only the two files from the folder "Weitergeben": DCS-Career-Setup.exe and
  "Pruefsumme - Checksum.txt".
- Never upload the whole program folder. It contains the folder "Daten" with your pilots,
  flights and pictures.
- The setup contains none of your data. It packs the program, the two guides and the folders
  app, dcs and src. Files of your own that you put into these folders are included.
- The name of your account on the upload site may be visible to others.
- You build both files with src\setup\setup-bauen.ps1 (right-click > Run with PowerShell).
  Every new setup has a new checksum, so always upload both together.


LEGAL NOTE
DCS Career is an unofficial fan project. It is not affiliated with Eagle Dynamics and not
endorsed by Eagle Dynamics. DCS World is a product of Eagle Dynamics. Trademarks and names
belong to their respective owners.


FILES AND FOLDERS
  DCS-Career.exe      the program (local server and window)
  Deinstallieren.exe  uninstaller (only after installing with the setup)
  sprache.txt         the chosen language
  build.cmd           rebuilds the EXE, only needed after changes in src\
  dcs\                recording script for DCS
  src\                source code of the EXE
  src\setup\          installer; setup-bauen.ps1 builds it into Weitergeben\ (without data)
  app\                user interface; changes take effect after a restart
    css\              appearance: style.css, dienstbuch.css, werkstatt.css (Patch Workshop)
    look\             pictures; look\en with English lettering, look\teil for the patches
    js\catalog.js     aircraft, maps, selection lists
    js\awards.js      medals and their rules
    js\ranks.js       ranks and points
    js\dcs.js         turns DCS recordings into flights
    js\stats.js       statistics
    js\ziele.js       symbols for target types in the statistics
    js\records.js     personal records
    js\weekly.js      weekly orders
    js\unlocks.js     unlocks for your file
    js\look.js        pictures of your file (files in app\look)
    js\portraits.js   ready-made pilot pictures
    js\dcsbilder.js   aircraft pictures from the DCS installation
    js\squad.js       squadron: writes, checks and compares pilot files
    js\wappen.js      squadron crest
    js\werkstatt.js   Patch Workshop: keeping, wearing and sending patches
    js\studio.js      Patch Workshop: editor
    js\patch.js       Patch Workshop: checks, pictures and patch files
    js\motivliste.js  Patch Workshop: motifs and their names
    js\vorlagen.js    Patch Workshop: the eight templates
    js\stickerei.js   runs the embroidery of crests and patches in the background
    js\stick\         the embroidery itself
    js\jahr.js        flying year and its picture
    js\pub.js         squadron bar: places and furnishings
    js\demo.js        sample pilot
    js\nations.js     which medals belong to which nation
    js\nationart.js   medals and badges of the nations (emblems in nationmotifs.js)
    js\art.js         ribbons, metallic shine and silhouettes
    js\ribbons.js     colors of the medal ribbons
    js\pendants.js    medal pendants modeled on real ones
    js\orders.js      original medals with a ribbon
    js\badges.js      badges without a ribbon
    js\history.js     historical medals and medal scenes
    js\heads.js       heads on coins and medals
    js\motifs.js      shared emblems of the original designs
    js\insignia.js    rank insignia (pictures in app\look, rank-...)
    js\forge.js       building blocks: relief, enamel, wreaths, swords
    js\symbols.js     shared drawing elements
    js\sprache.js     language switching
    js\en.js          English texts
    js\html.js        small helpers for the user interface
    js\app.js         views and forms
  Daten\              your data, created on the first start
A new setup overwrites your own changes in app\. Keep a copy beforehand.
