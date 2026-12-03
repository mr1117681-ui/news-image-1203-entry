# The World in One Day — 3 December 2026

make.fun entry for **"Sum up 3 December's world news in one image"**
(`news-image-20261203`, $100, closes 5 Dec 2026).

## What it does

`main.ts` (Node 22, standard library only) draws a newspaper front page
— **1024×1024 PNG** — summarising the verified world news of Thursday
3 December 2026, and writes it to
`process.env.MAKEFUN_OUTPUT_DIR || "/output"` as `entry.png`.

The PNG is encoded by hand (zlib + CRC32) and every letter is drawn from
a small 5×7 bitmap font defined in the code. No network, no randomness,
no photos: the same bytes on every run.

## The stories (all verified from real reporting)

| Story | Source |
|---|---|
| Kim Jong Un's first state visit to China in 44 years continues in Beijing; Xi and Kim pledge deeper ties | Reuters / AP (2–3 Dec 2026) |
| Warren Buffett dies at 96; built Berkshire Hathaway into a ~$1.2T empire | Berkshire Hathaway statement, 1 Dec 2026 |
| M7.5 quake off Alaska's Aleutian Islands; tsunami warning issued | 3 Dec 2026 wire reporting |
| UN inquiry: Israel may have committed war crimes in Lebanon | UN report, reported 3 Dec 2026 |
| M6.8 quake shakes southern Mexico, felt in Mexico City | 3 Dec 2026 wire reporting |
| Also: 2 MSF staff killed in Gaza clinic strike; 50 migrants die as a boat capsizes off Mauritania; Michael Caine dies at 93; Estonia closes its border with Russia | 3 Dec 2026 wire reporting |

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Output: `out/entry.png` — 1024×1024, ~22 KB, byte-identical across runs.

## License

MIT — see `LICENSE`.
