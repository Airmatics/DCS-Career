DCS CAREER
==========

A pilot logbook for DCS World that runs in your browser.
Address: https://airmatics.github.io/DCS-Career/
Unofficial fan project, not affiliated with Eagle Dynamics. See LEGAL NOTE for more.
Deutsche Anleitung: LIESMICH.txt

Some files and folders have German names, even if you use DCS Career in English. This guide
explains them where they come up.


OPENING DCS CAREER
1. Open the address above in Microsoft Edge or Google Chrome. There is nothing to download.
2. Create your pilot, then connect DCS Career to DCS. See AUTOMATIC IMPORT FROM DCS.
3. Choose a folder for the backup. See DATA AND BACKUP.

As an app: "Data and backup" > "Install as an app" gives DCS Career its own window and icon. The
browser then also remembers the permission for your folders. If the button is missing, the app
is already installed or your browser does not offer it at the moment.
Without internet: after the first visit the page is stored on your PC and also opens offline.
New version: DCS Career tells you when there is one. Click "Load now".
Other browsers: Firefox and Safari cannot open folders. There is no import and no backup there.


PERMISSION FOR YOUR FOLDERS
DCS Career can only open folders you have chosen yourself. After a restart the browser may want
to hear again that this is all right. A yellow bar then appears at the top with the button
"Allow access". Until you click it, no flights are imported and no backup is written. Nothing
gets lost, it is all caught up afterwards.


COMING FROM THE WINDOWS PROGRAM
Until version 2.0.1, DCS Career was a Windows program. To take your pilots with you:
1. Click "Load an existing logbook" on the first page. If you already have a pilot here, click
   "Data and backup" > "Choose folder and load".
2. Choose the folder "Daten" next to DCS-Career.exe. It is only read, not changed.
If you installed the program with the setup, the browser may not open its folder. In the Windows
program, click "Data and backup" > "Open folder", copy the folder "Daten" to your desktop and
choose the copy.
The two versions keep separate logbooks. Flights you log in one do not appear in the other, but
both import the same flights from DCS.


LANGUAGE
DCS Career is available in German and English. You can change the language at any time with
"Deutsch" and "English" at the bottom left. If you do not choose, it follows your browser: German
in a German browser, otherwise English.
- It does not change your pilots and flights. Friends who use different languages can still
  exchange pilots.
- The English texts are in docs/js/en.js, the switching in docs/js/sprache.js and pictures with
  English lettering in docs/look/en.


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
field or drag the file into it. The list of ready-made pictures is in docs/js/portraits.js.


AUTOMATIC IMPORT FROM DCS
A small script in DCS records your flights, in single-player and multiplayer.
Setting it up:
1. Click "DCS import" on the left, then "Copy path" and "Choose DCS folder".
2. In the window that opens, click the address bar at the top, paste the path with Ctrl+V, press
   Enter and confirm the folder. The browser asks whether DCS Career may access it.
3. Click "Set up in DCS". After that, restart DCS.
If that does not work, you can download the script there and copy it yourself to
Saved Games\DCS\Scripts\Hooks.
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
  listed under ERAS in docs/js/catalog.js.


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
The assignment is in docs/js/nations.js.


RANK
There are only pilot ranks: cadets, officers up to general and, in the US Army, the warrant
officers. You can choose from the USA (Air Force, Army, Navy, Marine Corps), the Bundeswehr,
the Royal Air Force, France and Russia/Soviet Union.
You get points for flight time (10 per hour), safe flights (5), kills (1 to 12 per target) and
medals (5 to 200). Click the rank to see the whole career.
Rough guide for the US Air Force: Captain after about 125 hours, Lieutenant Colonel after about
500 hours.
Faster or slower: in your own copy, lower or raise CAREER_POINTS in docs/js/ranks.js.
If you do not want to begin as a cadet, change "Starts as" in the profile.


PICTURES IN THE HANGAR
The hangar can show an in-game picture or the drawing from your DCS installation for each
aircraft. Click "DCS import" > "Choose DCS World folder" and choose the folder in which DCS World
is installed. The pictures are only displayed, not copied. Which ones exist depends on your
modules. Browsers do not allow access to C:\Program Files. If DCS is installed there, you see an
outline drawing instead.
Aircraft with a picture come first, then the drawings. With two or more aircraft you can sort
them differently, for example by hours, kills or last flown, and filter by jet, helicopter,
propeller or transport. With seven or more there is also a search field.
Your own screenshot: click "Edit" in the hangar and drag the picture into the field. It always
comes first.


CUSTOMIZING YOUR FILE
Your file is the area at the top of the page with your picture, callsign, rank and ribbons.
Promotions and medals unlock frames, patches, callsign titles and backgrounds for it.
To choose: click the pilot picture or "Customize file". Locked items show what you need for
them. What a rank brings is shown in the career, what a medal brings is shown with the medal.
The pictures are in docs/look, the rules in docs/js/unlocks.js.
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
Files: the editor is in docs/js/studio.js, motifs and names in docs/js/motivliste.js, checks and
pictures in docs/js/patch.js, the embroidery in docs/js/stick, preview pictures in docs/look/teil.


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
have to contribute to it. The tasks are in docs/js/weekly.js.


CHALLENGE COINS
Twelve coins for especially hard feats. Each one exists only once, and your earlier flights
count. You find them under "Medals", coins you have earned stand in the coin rack in the
squadron bar. Click a coin to see which flight earned it.
- Each coin brings its own callsign title or patch that you cannot get anywhere else.
- From 5 coins: the Commander's frame for your file.
- With all 12: the background "The Collection" and two officer's sabers for the bar.
- Three coins are secret. Until you have one, it only says "Classified" and gives a hint.
- Each coin brings 15 career points, once.
The rules are in docs/js/awards.js. Careful: the secret ones are in there too.


FLYING YEAR
Your look back at a year: flight time, favorite aircraft, best missions, medals and squadron.
At the end there is a picture to save or copy, for example for Discord. From mid-December to
the end of January you find it in the overview, otherwise under "Statistics".


RECORDS
Under "Statistics" you find your personal bests: longest flight, most kills in one flight,
longest streak without a loss and more. With the selection above them you can limit them to a
single aircraft. If you break a record, the logbook tells you after the flight. Training
flights do not count toward kill records. The rules are in docs/js/records.js.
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
Your logbook is in the storage of your browser on this PC. If you delete the browser data, it is
gone. That is why you should choose a backup folder: "Data and backup" > "Choose folder", for
example in "Documents". After every change, DCS Career writes a copy into the subfolder
"DCS-Career-Sicherung" (Sicherung = backup):
  data.json      all pilots, flights, your own patches and settings
  bilder\        uploaded pictures
  sicherungen\   older versions (the last 40)
  freunde\       your friends' pilot files that you opened by hand

Loading a backup or moving to another PC: open DCS Career there, click "Load an existing
logbook" and choose the backup folder.
Going back to an older version: "Data and backup" > "Older versions" > "Restore".
Each browser has its own storage. A logbook in Edge does not appear in Chrome.

To stop using DCS Career: remove the script under "DCS import", uninstall the app if you
installed it, and delete the data of airmatics.github.io in the settings of your browser.


LEGAL NOTE
DCS Career is an unofficial fan project. It is not affiliated with Eagle Dynamics and not
endorsed by Eagle Dynamics. DCS World is a product of Eagle Dynamics. Trademarks and names
belong to their respective owners.


FILES AND FOLDERS
  docs/                 the web page, exactly as it runs in your browser
    index.html          start page
    sw.js               keeps the page ready for use without internet (written by tools/bauen.js)
    css/                appearance: style.css, dienstbuch.css, werkstatt.css (Patch Workshop)
    dcs/                recording script for DCS
    images/             pictures for the description on GitHub
    look/               pictures; look/en with English lettering, look/teil for the patches
    js/app.js           views and forms
    js/programm.js      takes the place of the earlier Windows program
    js/lager.js         storage in the browser
    js/ordner.js        choosing folders and the permission for them
    js/aufnahmen.js     finds and reads the recordings, sets up the script in DCS
    js/sicherung.js     backup and loading a logbook
    js/austausch.js     shared folder and pilot files of your friends
    js/catalog.js       aircraft, maps, selection lists
    js/awards.js        medals and their rules
    js/ranks.js         ranks and points
    js/dcs.js           turns DCS recordings into flights
    js/stats.js         statistics
    js/ziele.js         symbols for target types in the statistics
    js/records.js       personal records
    js/weekly.js        weekly orders
    js/unlocks.js       unlocks for your file
    js/look.js          pictures of your file (files in docs/look)
    js/portraits.js     ready-made pilot pictures
    js/dcsbilder.js     aircraft pictures from the DCS installation
    js/squad.js         squadron: writes, checks and compares pilot files
    js/wappen.js        squadron crest
    js/werkstatt.js     Patch Workshop: keeping, wearing and sending patches
    js/studio.js        Patch Workshop: editor
    js/patch.js         Patch Workshop: checks, pictures and patch files
    js/motivliste.js    Patch Workshop: motifs and their names
    js/vorlagen.js      Patch Workshop: the eight templates
    js/stickerei.js     runs the embroidery of crests and patches in the background
    js/stick/           the embroidery itself
    js/jahr.js          flying year and its picture
    js/pub.js           squadron bar: places and furnishings
    js/demo.js          sample pilot
    js/nations.js       which medals belong to which nation
    js/nationart.js     medals and badges of the nations (emblems in nationmotifs.js)
    js/art.js           ribbons, metallic shine and silhouettes
    js/ribbons.js       colors of the medal ribbons
    js/pendants.js      medal pendants modeled on real ones
    js/orders.js        original medals with a ribbon
    js/badges.js        badges without a ribbon
    js/history.js       historical medals and medal scenes
    js/heads.js         heads on coins and medals
    js/motifs.js        shared emblems of the original designs
    js/insignia.js      rank insignia (pictures in docs/look, rank-...)
    js/forge.js         building blocks: relief, enamel, wreaths, swords
    js/symbols.js       shared drawing elements
    js/sprache.js       language switching
    js/en.js            English texts
    js/html.js          small helpers for the user interface
  tools/server.js       shows the page on your own PC for testing
  tools/bauen.js        run it after every change

YOUR OWN COPY
You may change DCS Career for your own use, for example the points for a promotion. Download the
files from GitHub, install Node.js and enter "node tools/server.js" in the folder. Then open
http://localhost:47900/DCS-Career/. After each change, run "node tools/bauen.js".
Your own copy has its own logbook. See LICENSE.md for what you may pass on.
