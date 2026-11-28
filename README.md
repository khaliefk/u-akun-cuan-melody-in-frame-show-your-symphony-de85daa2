[![make.fun · u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2?utm_source=github&utm_medium=readme&utm_campaign=u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
[![rank](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/khaliefk/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/rank.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
[![reward](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/khaliefk/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/reward.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2?utm_source=github&utm_medium=readme&utm_campaign=u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)

# Melody in Frame: Show Your SYMPHONY Prelude Notes

A program that draws the entrant's SYMPHONY Prelude "Your Melody" card as a
single image: the eight-note melody on a staff, a piano roll of the same
notes, and the Melody No. with the wallet it was registered from.

## The melody

- Melody No. **619** (Prelude Pass #619)
- Wallet: `0xA74AD087863087dfaE5563C1e8BBf6AA7f6913b5` (Binance Agent ID `musetheone`)
- Notes: **E4 E5 E4 G4 C4 G5 D5 A5**
- Length in beats: **0.5 1 0.5 1 1 0.5 1 1** (1 beat = 0.45s)

Registration was verified on chain: Prelude Pass #619 minted to the wallet
above, block 136230711.

## Run

```sh
node main.ts
```

It writes `/output/entry.png` (1024x1024 PNG, well under the 1 MiB cap).
Pure Node standard library: the PNG is encoded by hand with zlib, and all
text uses an embedded 5x7 bitmap font, so the program needs no network, no
fonts and no files outside this repository.

## Bounty

[Melody in Frame on make.fun](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
