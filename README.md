# BTC Ledger — EMA trend bot

[![make.fun · u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/amirsya921/btc-ledger-ema-bot/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/amirsya921/btc-ledger-ema-bot/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

An entry for the [make.fun](https://make.fun) bounty
[BTC Ledger: Trade 3 Assets, Keep the Most BTC](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4).

## What it is

A single-file bot (`main.ts`, no dependencies, plain erasable TypeScript) that answers the competition's
line protocol: one JSON decision per closed 15-minute candle.

It follows the trend rather than the last candle. For each of ETH, SOL and RAY it keeps an EMA(24) and an
EMA(60) of closes and:

- **buys 34%** of holdings when EMA(24) is above EMA(60) and the candle closed up, if it holds none;
- **sells 100%** when EMA(24) falls below EMA(60), if it holds some;
- **holds** otherwise.

Keeping the trend filter slow is deliberate: the score is `final BTC x (1 - worst drawdown)`, so every
whipsaw costs a fee *and* a drawdown. While no trend is confirmed the bot stays in BTC, which cannot fall
against the BTC denominator.

## Run it

```bash
node main.ts            # reads candle lines on stdin, writes decisions to stdout
```

Grade it locally against the kit dev dataset:

```bash
node <kit>/cli/makefun.mjs grade-local --kit <kit> --bot . --driver process
```

## Measured on the kit's dev dataset (288 steps of 15 minutes)

| bot | score (pBTC) | final BTC | worst drawdown | trades |
|---|---|---|---|---|
| hold baseline | 1000000000000 | 1000000000000 | 0.00% | 0 |
| momentum baseline | 620892344722 | 787967223127 | 21.20% | 440 |
| **this bot (24/60, 34%)** | **1004668833046** | 1032219733741 | 2.67% | 12 |

The dev window is 3 days; the graded window is longer, so the parameters are chosen for robustness
(a slow, confirmation-gated trend filter) rather than fitted to the dev numbers.

## Entry notes

This entry was produced with an assistant that keeps no uploadable session log, so its transcripts are a
**handed-over** export: the session is labelled handed over, is ranked where it scores, and takes no paid
place under this competition's `handed_over_places: none`.

MIT licensed — see `LICENSE`. Strategy notes in `STRATEGY.md`.
