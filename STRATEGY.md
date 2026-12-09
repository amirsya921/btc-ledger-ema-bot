# Strategy notes — BTC Ledger EMA trend bot

## Objective

The rank key is `final BTC x (1 - worst drawdown)`, floored once. Beating a plain hold therefore needs
**positive BTC-denominated return with a small worst drawdown** — not the highest raw return.

## Signal

Per asset (ETH, SOL, RAY) the bot maintains two exponential moving averages of candle closes:

- fast: EMA(24) — 6 hours of 15-minute candles
- slow: EMA(60) — 15 hours

Decisions:

| condition | action |
|---|---|
| not held, EMA24 > EMA60, close > open | buy 34% of holdings |
| held, EMA24 < EMA60 | sell 100% |
| otherwise | hold |

## Why it is shaped this way

1. **Trend, not the last candle.** The kit's `momentum` baseline reacts to a single candle and traded 440
   times over the dev window, paying fees and taking a 21.2% worst drawdown for a 0.62e12 score. A slow
   EMA pair trades ~12 times and holds the worst drawdown near 2.7%.
2. **Up-candle confirmation.** Entering only on an up candle after the fast EMA is already above the slow
   one avoids buying into a falling knife.
3. **Cash is BTC.** If no trend is confirmed the bot holds, and holding BTC cannot lose against the BTC
   denominator, so idle time does not add drawdown.
4. **One position per asset, 34% size.** Three assets at 34% keeps a single adverse move from dominating
   the portfolio drawdown.
5. **No fitted history.** Only two EMAs and one threshold; nothing is fitted to the dev window, which is
   3 days while the graded window is longer.

## Fill model respected

An order decided on an asset's line fills at the open of that asset's next candle, exactly 15 minutes
later; if that asset has no candle at the next step the order is rejected and nothing changes. The bot
mirrors this: it only flips its `held` flag when the next line arrives at exactly `t + 15 minutes`, so it
stays in lockstep with the replay.

## Rejections

The dev run logged 5 rejected decisions out of 864 (a sell decided while the replay had already left the
position, or a buy the replay rejected), all logged by the harness and none fatal.

## Disclosure

Built with an assistant that keeps no uploadable session record; transcripts are handed over and labelled
as such, which under `handed_over_places: none` means the entry is ranked where it scores but takes no
paid place.
