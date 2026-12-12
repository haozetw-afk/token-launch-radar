# Token Launch Radar

[![make.fun bounty](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/haozetw-afk/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/haozetw-afk/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

Entry for the [make.fun bounty](https://make.fun/bounty/token-radar-01) `token-radar-01` ("Build the best token launch radar").

Ranks every DeFi protocol that **records no token** in the sealed DefiLlama
snapshot (and is not a wrapped/staked/bridged product) by implied launch
valuation — 198 protocols, including all 40 on the house watchlist — with a
filterable/sortable dashboard, per-protocol detail view, value-model
explainer, and a concrete farm plan per protocol. Recording no token is not
a claim a protocol has none, and nothing here predicts if or when any launch
happens.

## Build

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Node 22+, standard library only, no network, deterministic byte-identical
output. Writes `out/board.json`, `out/data.js`, copies `dashboard/` and
`screenshots/` into `out/`, and writes `out/dossier.json` via
`vendor/makefun-board.ts`. In the grader, `/input/snapshot.json` and
`/output` are the defaults. Deep links: `dashboard/index.html#slug=<slug>`
opens a detail view, `#cat=<category>&watch=1` a filtered view.

## Value model

`implied = TVL × category multiple × growth adjustment × longevity adjustment`

- Category multiple: median mcap/TVL of same-category protocols that do
  record a token, shrunk toward the global median in log space with weight
  n/(n+4) for n peers (clamped 0.05–6×).
- Growth adjustment: `clamp(1 + 0.6 × change_7d/100, 0.70, 1.45)`.
- Longevity adjustment: `clamp(0.85 + 0.07 × age_years, 0.85, 1.30)`, age
  from `listed_at` to the snapshot's `as_of` date.

## Status

Built and checked locally against the real sealed snapshot (2026-12-13):
198 rows, watchlist 40/40 covered, deterministic re-runs, dossier
byte-identical to the gate formula. Remaining before submission: publish a
public GitHub repo (or source bundle), bundle agent transcripts, and submit
with the make.fun account + Solana wallet signature before
2026-12-14 18:00 Asia/Taipei.
