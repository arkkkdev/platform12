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

## Updating the trains
Riders keep the page open while a new version goes live, so old and new files meet. Whenever passengers.js, real.js, metro.js, train.js or emotes.js changes, raise `BUILD` in metro.js, train.js and emotes.js, `.v` at the end of real.js and passengers.js, and `?v=` in index.html to the same number. The trains compare these and fetch the right files themselves.

## Emotes
`emotes.js` holds the twelve emotes, their effects and sounds, and the wheel that opens with Q. Both trains attach it, and ride without it if it can't load. An emote is shared inside the heading of a rider's position, as three extra decimals, so it needs no database rule. Never change what a number in `LIST` means; add new emotes at the end. The pictures on the wheel are `emotes.webp`, four in a row, in the order of `LIST`. Raise `BUILD` in emotes.js with the other train files.

## Avatars
A rider's avatar is a short code made from the lists in avatar.js. Only add to the end of those lists: reordering or removing an entry changes avatars people have saved. wardrobe.js builds the 3D parts and must use the materials passengers.js already has, so no train needs a new shader. When avatar.js or wardrobe.js changes, also raise their `?v=` in train.js.
