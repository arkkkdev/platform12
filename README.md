# platform12
Platform 12: ISC and CBSE Class 12 board prep as a late-night metro

## Where the site lives
Riders use https://platform-12.github.io. It is a copy of `main` here: a workflow in platform-12/platform-12.github.io looks for a new commit every 5 minutes (GitHub is often slower) and publishes it. To publish at once, press Run workflow under Actions there. `https://platform-12.github.io/version.txt` holds the commit that is live. So keep merging to `main` in this repository, and never put site files in the other one.

The old address, https://arkkkdev.github.io/platform12/, is published from the folder `docs`, which only sends people to the new one. Do not put anything else in that folder, and do not delete it.

## Security
The site is only files, so every page can be changed by whoever has it open. **The database rules are the only lock**: never trust what a page checks.
- The live Firestore rules are the `firestore.*.rules` files in the order riders, friends, crews, users, leaderboard, homes. The live Realtime Database rules are `database.rules.json`. Always change the file here too, and publish rules before the code that needs them.
- `firestore.users.rules` lists every profile field with its type and size, and the collections a rider may use under their account (`chapters`, `days`, `meta`, `custom`, `blocks`). Add a new one there first.
- Text from another rider goes in with `textContent` or through `esc()`, also names. The Content-Security-Policy at the top of index.html lists every server a page may talk to.
- Whatever is for the creator only goes by the account id in the rules, not by a button being hidden.
- The free plan allows 50,000 reads and 20,000 saves a day in Firestore and 100 live connections, for everybody together. A list costs one read per rider in it, so `listRiders` and `watchRiders` stop at 100 (`LISTED`). Don't add saves on a timer.

## Boards and syllabus
`syllabus.js` holds the ISC subjects and `syllabus-cbse.js` the CBSE ones (2026-27 syllabus, 2027 date sheet of 6 November 2026). A subject's id says which board it belongs to: every CBSE id starts with `cb`, and no ISC id may. A rider's board is read from their first subject (`boardOf` in index.html), so it is not saved separately and needs no database rule. `BOARDS` in index.html holds what each board allows: the compulsory choices, how many subjects, and which ones can't be taken together.

Progress is saved by subject id, chapter number and topic number (`chapters/{id}-{chapter}`). So never rename an id, and never remove or reorder chapters or topics once live. Add new topics at the end of a chapter. Raise `syllabus-cbse.js?v=` in index.html when that file changes.

## Study train
`train.js` is the live study train. Riders' positions go through Firebase Realtime Database (`databaseURL` in `config.js`).
The access rules are in `database.rules.json`; paste them in the Firebase console under Realtime Database > Rules.

Time on board is the only source of study hours. `index.html` saves it during the ride (`rideNote`, `rideCredit`) into `days/{date}.mins`, next to `upto`, the moment counted up to, so no minute is added twice.

If the laptop is closed or the page is frozen while on board, the rider is asked on coming back whether they were studying (`askAway` in `train.js`, `rideAsk` and `rideAwayIs` in `index.html`). Only a yes counts it, at most 3 hours each time (`RIDE_SHUT`); leaving without an answer is a no. Nothing is counted while the question is open. Before it is counted, `rideFresh` reads the days from the database again, because another device may have counted some of the same minutes. Two jumps are not closed time and never count: the train's clock being corrected because this device's clock is wrong (`count` in `train.js`, `rideShift`), and coming back to the site with the Back button after going to another website (`rideGone`).

A break (`restStart`, `restEnd` and `BREAKS` in train.js, `ridePause` in index.html) stops the timer: no study time is counted until the rider goes back to studying. What the break is for is a third decimal of x in the rider's position, 1 to 9, so it needs no database rule. Never change what a number means.

## The unicorns
`unicorn.js` puts a plush unicorn by the doors of every study train carriage, and riders can sit on it. Where it stands is `TOY` in train.js; its seat is an ordinary entry in `SEATS` with `lift` (how much higher than a seat it is), so nothing new is shared and no database rule is involved. passengers.js sits a rider astride when `ride` and `lift` are set. If the files don't load, the train leaves without them. The shape and its colours are in `real/unicorn.bin`, made by unicorn.py, which is kept with the project. Raise `VER` in unicorn.js when the .bin changes, and `unicorn.js?v=` in train.js when unicorn.js changes.

## The menu on both trains
`train-menu.js` is the drop-down menu at the top right of the study train and The Ride. A new feature on a train adds its button to the list (`bar` in train.js, `live.menu` for add-ons on The Ride), not to the row beside it. Only Leave, Next stop, chat and voice stay outside.

Settings in that list opens the city's own Settings panel over the train (`trainSetOpen` in index.html). Class `ct` marks what is hidden there and `tn` what shows only there. Turning Scary surprises off during a ride works at once: `calmed` in index.html ends or skips Ghost Hour, and station.js and yoru.js ask `on()`.

## Private carriages
`carriage.js` lets a rider take a train of their own, on both trains. A private carriage is an ordinary train whose name under `train/` is its invite code (`S` or `R` and 7 characters) instead of a number, so chat, voice, emotes and the rest work without knowing about it. The code is the only thing that keeps strangers out:
- `database.rules.json` may never let anybody read the whole of `train`, `voice`, `signal`, `spawn` or anything else kept per train, only one train at a time. Listing the names would give away the codes.
- Never put a code where other riders can read it. The Riders page shows somebody in a private carriage only as here.

Each rider's own two codes are in their private `meta/carriage`. `?carriage=CODE` in the address opens the right train. A new add-on that keeps something per train should use `net.room` as it is, and accept text as well as numbers.

`focus.js` is the focus timer everybody on the study train shares: 25 minutes, then a 5 minute break. The rounds come from the clock (`phase`), the same for every train, so nothing is sent and no database rule is involved. It never changes study hours; its Take the break button starts the rider's own break in train.js. Raise `focus.js?v=` in train.js when it changes.

## Flashcards
`cards.js` is the flashcards window and its review schedule. Ready-made cards are in `cards/{subject}.txt`: `# n` starts chapter n (from 0, the order in syllabus.js), then `front :: back`, one card a line. `x^2`, `x^{ab}`, `x_1` and `x_{ab}` are drawn raised or lowered. A card is known by its chapter and front, so an answer can be corrected freely, but a changed question becomes a new card. Raise `VER` in cards.js when a card file changes, and its `?v=` in index.html when cards.js changes.

Progress and a rider's own cards are in their private `meta/cards-{subject}`, saved with `Store.merge`, which sends only what changed. Any element with `data-cards` opens the window: empty, `today`, a subject (`physics`) or a chapter (`physics-3`). On the study train the button and the F key are added from cards.js, so train.js doesn't know about it.

## Voice chat
`voice.js` is the proximity voice chat on both trains, `voice-gate.js` its noise gate. Voices go through a WebRTC relay (TURN). Its servers are kept in the Realtime Database at `relay/ice`, as the code snippet the relay's dashboard gives (or a JSON list), set by hand in the Firebase console. Delete that value to switch voice chat off for everybody.

## Tickets and the shop
`shop.js` holds the shop's list (`ITEMS`), its window and the ticket balance. One minute on the study train is one ticket. Those minutes are worked out from the days that have `upto`, never saved. The rider's own `meta/tickets` holds `{got: {key: tickets}, own: {item: price paid}}` and is only added to, so two devices can't undo each other. Balance = minutes + got - own.
- To pay tickets: `earnTickets(amount, reason, key)` in index.html. A key pays once, ever. To sell something from another file: `P12Shop.spend(id, price, name)`, `P12Shop.has(id)`, `P12Shop.balance()`.
- To add an outfit: put it at the END of its list in avatar.js, draw it in wardrobe.js, add it to `ITEMS` with its picture in `shop/`. `FREE` in avatar.js says where the paid ones start in each list, so nothing free can be added after it without changing `paid`. Never rename an item's id: riders own it by that name.
- The balance lives in the rider's own account, so somebody who edits their own data can give themselves tickets. They only buy looks, so nothing else may depend on them.

## Missions
`missions.js` gives every rider three missions a day and three a week, picked by the date from the lists `DAY` and `WEEK`. Study and topic missions are worked out from data the site already saves. The fun ones are counted with `Missions.did(kind)`, called where the thing happens (metro.js, ghosthour.js, station.js and Watch in index.html). Progress is in the rider's own `meta/missions`. A finished mission pays through `earnTickets(amount, reason, key)` when that function exists, and stays owed until it does. A mission may never hint at the hidden scares. Raise its `?v=` in index.html when it changes.

## Login streaks
`streak.js` counts the days in a row a rider opens the site (private `meta/login`) and draws the flame next to names. Others see it through the optional `days` field of `riders/{uid}`. It is separate from the study streak in `index.html`.

## The creator
`creator.js` holds the Creator badge, the creator's profile window and the pop-up riders see when the creator gets on their train. All of it goes by `creatorUid` in `config.js`, never by a nickname, and the database rules let an account write only its own entries, so nobody else can get the badge. It adds no stored data: the profile shows the creator's `riders/{uid}` record. Everywhere else the badge is added with `P12Creator.badge(uid)`. Leave it out of places where a name can be written by another rider.

## Friends and private chat
`friends.js` is the Friends window: requests, private chats, blocking and reporting. The access rules are in `firestore.friends.rules`; paste them in the Firebase console under Firestore Database > Rules, together with `firestore.riders.rules`, which they use.

`lib/firebase/fb.js` is Firebase 10.12.5 (app, auth, firestore) bundled with esbuild into `window.FB`. To use another Firestore function, bundle it again with that function added to the list.

## Study crews
`crews.js` is the Crews window: teams of up to 8 with a name, a logo and an invite code, ranked by weekly study hours. A crew's hours are never stored. They are added up from `leaderboard/{Monday}/riders`, minus what a member had already studied in the week they joined. The access rules are in `firestore.crews.rules`; publish them together with `firestore.friends.rules`, which they use. A logo is four characters, one for each list in crews.js: only add to the end of those lists.

## Apartments
`apartment.js` is the rider's own room: decorating, visits and the guestbook. `furniture.js` builds all furniture in code. `homes/{uid}` in Firestore holds one apartment as a short text, `here` who is inside and `notes` the guestbook. Only the owner and their friends can open them, and nobody else while the door is closed (`firestore.homes.rules`, which stands on its own). A saved room stores places in `P12Furniture.LIST`, `WALLS` and `FLOORS`, so only add to the end of those and never rename an id: tickets were paid for it. After adding or changing a piece, make `apartment/things.webp` again (10 a row, in the order of the list) and raise its `?v=` in apartment.js. Visitors choose from ready-made notes; don't add free text there.

## Quiz battles
`battle.js` is the Quiz battle window: 5 or 10 questions, live against a friend, everybody on the same train, or anyone with the code. The questions are in `quiz/`, one a line, and are known by their line number, so only add at the end of a subject. `CBSE` in battle.js says which ISC questions a CBSE subject shares. A battle lives in the Realtime Database under `battle/{code}`, and `battleat/{train}` holds the newest invitation on a train (rules: `database.rules.json`). Every page works out the question, clock and score from the database's own times, so no page is in charge and a battle goes on whoever leaves. Never allow reading `battle` or `battleat` as a whole: the codes, and the names of private carriages, are what keep strangers out. When battle.js or a question file changes, raise its `?v=` (the question files' is in `FILES`).

## The guide
`guide.js` is the illustrated guide. After each update it opens by itself in the city with only what the rider hasn't been shown, then leads into the update log. The last update it covered is kept in the rider's own `meta/guide`. Every new line in `UPDATES` (index.html) needs a step in `STEPS` (guide.js) in the same commit: a new one, or its number added to the step it changes. Raise `?v=` of guide.js in index.html each time, and `VER` in guide.js when a picture in `guide/` changes. Pictures are 1440 x 810 with made-up riders, and never show or hint at the hidden scares.

## Updating the trains
Riders keep the page open while a new version goes live, so old and new files meet. Whenever passengers.js, real.js, metro.js, train.js or emotes.js changes, raise `BUILD` in metro.js, train.js and emotes.js, `.v` at the end of real.js and passengers.js, and `?v=` in index.html to the same number. The trains compare these and fetch the right files themselves.

## Emotes
`emotes.js` holds the twelve emotes, their effects and sounds, and the wheel that opens with Q. Both trains attach it, and ride without it if it can't load. An emote is shared inside the heading of a rider's position, as three extra decimals, so it needs no database rule. Never change what a number in `LIST` means; add new emotes at the end. The pictures on the wheel are `emotes.webp`, four in a row, in the order of `LIST`. Raise `BUILD` in emotes.js with the other train files.

## Ghost Hour
`ghosthour.js` is an add-on for The Ride, loaded only while Scary surprises is on. `when(ms)` works out every hunt from the clock (one at a random minute in each 20), so all trains and the city agree without a server or a database rule. Riders share the state of a hunt in the thousands of the last number of their position (`code` and `read`), and the first rider by id moves the ghost for everyone. The light of a hunt is part of the carriage shaders in real.js (`uHunt`, `uHL`), so it needs no lights and no new shader mid-ride. The creator can start one for themselves on The Ride's first card. When he takes one rider, the hunt ends for everyone on that train (`crew` and `lose`): the others hear of it when the attack starts, not before. A rider who is held up when it starts can join until 80% of the time has gone, as long as the others are still in it. The hidden scare must never cancel a hunt, only delay it.

`ghosthour/` holds him (`man.bin`, `skin*.webp`), the pictures of the attack (`k*.webp`) and the sound (`s.mp3`, `x.mp3`, `c.mp3`). When one of those changes, raise `VER` in ghosthour.js. When ghosthour.js changes, raise its `?v=` in index.html. Limits that stay: nothing may flash more than three times a second, it stops while the page is out of sight or focus, it follows the Sound setting, and Scary surprises turns all of it off.

## The Abandoned Station
`station.js` is an add-on for The Ride, loaded only while Scary surprises is on. `when(ms)` works out every stop from the clock (one in each 40 minutes, kept clear of Ghost Hour), so everyone on board is asked at the same moment. Inside the station `live.away` is set: the ride stops drawing itself and hands over keys, the picture and other riders. Riders share where they are in the position text that starts with `~` (`pack` and `unpack`, at most 32 characters, no database rule needed).

She (the Echo) has no path-finding. She replays the trail of one rider, `GAP` seconds late, including what they held, and changes to a fresher trail where two cross. The first rider by id keeps her clock for everyone. `GAP`, `LIMIT` and `SLOT` at the top of the file set how hard, how long and how often. The creator can stop there on any ride from The Ride's first card.

`station/` holds the place (`station.bin`, baked light in `lm_*.webp`, `tiles.webp`), her (`echo.bin`, `skin*.webp`), the attack (`k*.webp`), the sound (`s.mp3`, `x.mp3`) and cannon-es (MIT) for the things you can kick. When one of those changes, raise `VER` in station.js, and raise its `?v=` in index.html when station.js changes. The same limits as Ghost Hour apply: nothing flashes, nobody is caught while the page is out of sight, and Scary surprises turns all of it off.

## The creator's admin panel
`spawn.js` lets the creator start things for everybody on their Ride train: a Ghost Hour, the stop at Platform 0, the jumpscares and the secret passengers. It opens with the Admin button or P, and two buttons on The Ride's first card do the same. City events are started for everybody from the city events list (`evCity` in index.html).

The panel writes `spawn/{train}` or `spawn/city` = `{k: what, t: server time, d: seconds until it begins}` in the Realtime Database, and every rider's page starts the same thing itself. `database.rules.json` allows only the creator's account to write there, so its id stands in that file as well as in config.js. Each hunt and stop started this way has its own negative `id`, and reaches ghosthour.js and station.js through their `when` option. Riders with Scary surprises off never load the scares, so they can't be reached. Raise `?v=` of spawn.js in index.html when it changes.

## Avatars
A rider's avatar is a short code made from the lists in avatar.js. Only add to the end of those lists: reordering or removing an entry changes avatars people have saved. wardrobe.js builds the 3D parts and must use the materials passengers.js already has, so no train needs a new shader. When avatar.js or wardrobe.js changes, also raise their `?v=` in train.js.

## City events
`events.js` (shared code) and the `EV` uniforms in `city.js` run four events in the street: snow, a lantern festival, fireworks and a blackout. There is no server: `P12Events.slot()` works out the event from the clock, so everyone sees the same one at the same time. One starts every half hour and lasts 8 minutes. Each kind comes once in every 2 hours and never twice in a row. Midnight at New Year (India time) is always 15 minutes of fireworks. Changing the schedule changes it for everyone, so do it between events.

- The light, snow and power cut are drawn by the street's own shaders (`EV`), not by extra lights or full-screen effects. Keep it that way: riders have slow graphics chips. `warm()` builds an event's shaders in the 50 seconds before it starts, and `less()` cuts detail when frames get slow.
- Nothing may flash more than 3 times a second over a large part of the screen.
- `events/dragon.bin` is the dragon's head, made ahead of time from `P12Events.head()`. If you change `head()`, make the file again.
- Raise `?v=` in `index.html` and `VER` in `events.js` together when `events.js`, `city.js` or the dragon file changes.
- The creator account has preview buttons in the city events list. Settings has an On/Off switch for everyone.

## Update log
Every change riders would notice gets an entry at the top of `UPDATES` in index.html, in the same commit, with the next `n` and `at` (the time it goes live, with its time zone). A new `n` opens the log for everybody as soon as they open the website. Leave `n` out for a small fix that should be listed without a pop-up. Give that one a heading (`h`) alone. Keep entries crisp: a few words in `h`, and one sentence of at most 70 characters in `p`. How something works belongs in guide.js.
