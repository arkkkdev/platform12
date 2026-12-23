# platform12
Platform 12: ISC Class 12 board prep as a late-night metro

## Study train
`train.js` is the live study train. Riders' positions go through Firebase Realtime Database (`databaseURL` in `config.js`).
The access rules are in `database.rules.json`; paste them in the Firebase console under Realtime Database > Rules.

## Voice chat
`voice.js` is the proximity voice chat on both trains, `voice-gate.js` its noise gate. Voices go through a WebRTC relay (TURN). Its servers are kept in the Realtime Database at `relay/ice`, as the code snippet the relay's dashboard gives (or a JSON list), set by hand in the Firebase console. Delete that value to switch voice chat off for everybody.
