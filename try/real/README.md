# The files both trains are drawn with

Loaded by `real.js`. Raise `VER` there when a file here changes. People have no files: `passengers.js` builds them.

| File | What it is |
| --- | --- |
| `ride.bin`, `booth.bin`, `lounge.bin` | The Last Train's carriage and the study train's two carriages |
| `<carriage>_lm.webp` | The light in that carriage, worked out in advance with Blender. `BRIGHT` in metro.js and train.js says what white stands for |
| `tiles.webp` | Fine surface detail: paint, vinyl, cloth, wood, floor boards, steel, carpet, noise |

The `.bin` files are the site's own format, gzipped. The carriage sizes in metro.js and train.js must match the ones the files were made with.

The carriages and surface detail were made for this site with Blender.

Windows compiles these shaders with Microsoft's compiler, which refuses some code every other one takes, such as whole numbers inside `vec3(sign(x), 0, 0)`. One refused shader and the browser switches off all 3D for the whole site. Write `0.`, and test on Windows.
