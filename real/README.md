# The files both trains are drawn with

Loaded by `real.js` (carriages, light) and `passengers.js` (people). Raise `VER` in those two files when a file here changes.

| File | What it is |
| --- | --- |
| `ride.bin`, `booth.bin`, `lounge.bin` | The Last Train's carriage and the study train's two carriages |
| `<carriage>_lm.webp` | The light in that carriage, worked out in advance with Blender. `BRIGHT` in metro.js and train.js says what white stands for |
| `tiles.webp` | Fine surface detail: paint, vinyl, cloth, wood, floor boards, steel, carpet, noise |
| `<name>.bin`, `<name>.webp` | One passenger each. `r0` to `r5` are the bodies used for other riders, tinted by their account id |

The `.bin` files are the site's own format, gzipped. The carriage sizes in metro.js and train.js must match the ones the files were made with.

The people are made from [MakeHuman](http://www.makehumancommunity.org/) assets (bodies, clothes, hair), released under CC0. The carriages and surface detail were made for this site.
