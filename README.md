# platform12
Platform 12: ISC Class 12 board prep as a late-night metro

## Study train
`train.js` is the live study train. Riders' positions go through Firebase Realtime Database (`databaseURL` in `config.js`).
The access rules are in `database.rules.json`; paste them in the Firebase console under Realtime Database > Rules.

Time on board is the only source of study hours. `index.html` saves it during the ride (`rideNote`, `rideCredit`) into `days/{date}.mins`, next to `upto`, the moment counted up to, so no minute is added twice.

## Voice chat
`voice.js` is the proximity voice chat on both trains, `voice-gate.js` its noise gate. Voices go through a WebRTC relay (TURN). Its servers are kept in the Realtime Database at `relay/ice`, as the code snippet the relay's dashboard gives (or a JSON list), set by hand in the Firebase console. Delete that value to switch voice chat off for everybody.

## Login streaks
`streak.js` counts the days in a row a rider opens the site (private `meta/login`) and draws the flame next to names. Others see it through the optional `days` field of `riders/{uid}`. It is separate from the study streak in `index.html`.

## Friends and private chat
`friends.js` is the Friends window: requests, private chats, blocking and reporting. The access rules are in `firestore.friends.rules`; paste them in the Firebase console under Firestore Database > Rules, together with `firestore.riders.rules`, which they use.

`lib/firebase/fb.js` is Firebase 10.12.5 (app, auth, firestore) bundled with esbuild into `window.FB`. To use another Firestore function, bundle it again with that function added to the list.

## The guide
`guide.js` is the illustrated guide. After each update it opens by itself in the city with only what the rider hasn't been shown, then leads into the update log. The last update it covered is kept in the rider's own `meta/guide`. Every new line in `UPDATES` (index.html) needs a step in `STEPS` (guide.js) in the same commit: a new one, or its number added to the step it changes. Raise `?v=` of guide.js in index.html each time, and `VER` in guide.js when a picture in `guide/` changes. Pictures are 1440 x 810 with made-up riders, and never show or hint at the hidden scares.

## Updating the trains
Riders keep the page open while a new version goes live, so old and new files meet. Whenever passengers.js, real.js, metro.js, train.js or emotes.js changes, raise `BUILD` in metro.js, train.js and emotes.js, `.v` at the end of real.js and passengers.js, and `?v=` in index.html to the same number. The trains compare these and fetch the right files themselves.

## Emotes
`emotes.js` holds the twelve emotes, their effects and sounds, and the wheel that opens with Q. Both trains attach it, and ride without it if it can't load. An emote is shared inside the heading of a rider's position, as three extra decimals, so it needs no database rule. Never change what a number in `LIST` means; add new emotes at the end. The pictures on the wheel are `emotes.webp`, four in a row, in the order of `LIST`. Raise `BUILD` in emotes.js with the other train files.

## Ghost Hour
`ghosthour.js` is an add-on for The Ride, loaded only while Scary surprises is on. `when(ms)` works out every hunt from the clock (one at a random minute in each 20), so all trains and the city agree without a server or a database rule. Riders share the state of a hunt in the thousands of the last number of their position (`code` and `read`), and the first rider by id moves the ghost for everyone. The light of a hunt is part of the carriage shaders in real.js (`uHunt`, `uHL`), so it needs no lights and no new shader mid-ride. The creator can start one for themselves on The Ride's first card.

`ghosthour/` holds him (`man.bin`, `skin*.webp`), the pictures of the attack (`k*.webp`) and the sound (`s.mp3`, `x.mp3`, `c.mp3`). When one of those changes, raise `VER` in ghosthour.js. When ghosthour.js changes, raise its `?v=` in index.html. Limits that stay: nothing may flash more than three times a second, it stops while the page is out of sight or focus, it follows the Sound setting, and Scary surprises turns all of it off.

## Avatars
A rider's avatar is a short code made from the lists in avatar.js. Only add to the end of those lists: reordering or removing an entry changes avatars people have saved. wardrobe.js builds the 3D parts and must use the materials passengers.js already has, so no train needs a new shader. When avatar.js or wardrobe.js changes, also raise their `?v=` in train.js.

## Update log
Every change riders would notice gets an entry at the top of `UPDATES` in index.html, in the same commit, with the next `n` and `at` (the time it goes live, with its time zone). A new `n` opens the log for everybody the next time they enter the city. Leave `n` out for a small fix that should be listed without a pop-up.
