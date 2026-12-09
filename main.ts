// BTC Ledger entry: EMA(24/60) trend following on 15-minute candles.
//
// Protocol (agent-fun/btc-ledger/v1): one JSON object per line each way. Each closed candle arrives as
//   {"asset":"ETH","t":<ms>,"open":"…","high":"…","low":"…","close":"…","volume":"0"}
// and each line is answered, in order, with {"action":"hold"} | {"action":"buy","pct":N} | {"action":"sell","pct":N}.
//
// The idea: follow the trend, not the last candle. A position is opened only while the fast EMA sits above the
// slow EMA (established up trend) and the candle closed up; it is closed as soon as the fast EMA drops below the
// slow one. Holding no trend signal keeps the portfolio in BTC, which is the drawdown floor of the score
// (final BTC x (1 - worst drawdown)): cash in BTC cannot lose against BTC.

const STEP_MS = 15 * 60_000;
const FAST = 24;
const SLOW = 60;
const BUY_PCT = 34;
const SELL_PCT = 100;
const HOLD = { action: 'hold' } as const;

interface View {
  held: boolean;
  pending: { side: 'buy' | 'sell'; t: number } | null;
  wins: number[];
  emaFast: number | null;
  emaSlow: number | null;
  n: number;
  lastT: number | null;
}

const K_FAST = 2 / (FAST + 1);
const K_SLOW = 2 / (SLOW + 1);
const views = new Map<string, View>();

/** Every stdin line, split on "\n" alone, each answered before the next is read. */
async function* stdinLines(): AsyncGenerator<string> {
  let rest: Buffer = Buffer.alloc(0);
  for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
    rest = rest.length === 0 ? chunk : Buffer.concat([rest, chunk]);
    for (let nl = rest.indexOf(0x0a); nl !== -1; nl = rest.indexOf(0x0a)) {
      yield rest.subarray(0, nl).toString('utf8');
      rest = rest.subarray(nl + 1);
    }
  }
  if (rest.length > 0) yield rest.toString('utf8');
}

function decide(line: string): object {
  let c: { asset?: unknown; t?: unknown; open?: unknown; close?: unknown };
  try {
    c = JSON.parse(line);
  } catch {
    return HOLD;
  }
  if (c === null || typeof c !== 'object') return HOLD;
  const { asset, t, open, close } = c;
  if (
    typeof asset !== 'string' ||
    !Number.isSafeInteger(t) ||
    typeof open !== 'string' ||
    typeof close !== 'string' ||
    !/^[0-9]{1,20}$/.test(open) ||
    !/^[0-9]{1,20}$/.test(close)
  ) {
    return HOLD;
  }
  let v = views.get(asset);
  if (v === undefined) views.set(asset, (v = { held: false, pending: null, wins: [], emaFast: null, emaSlow: null, n: 0, lastT: null }));

  // One line per candle: a line at or before the last one read is answered with a hold, so a repeat can never
  // move an EMA twice or fill an order the replay never decided.
  if (v.lastT !== null && (t as number) <= v.lastT) return HOLD;
  v.lastT = t as number;

  // The order decided on this asset's previous line filled at this candle's open only if this is the very next step.
  if (v.pending !== null && (t as number) === v.pending.t + STEP_MS) v.held = v.pending.side === 'buy';
  v.pending = null;

  const px = Number(BigInt(close as string));
  v.n += 1;
  v.wins.push(px);
  if (v.wins.length > SLOW) v.wins.shift();
  if (v.n === FAST) v.emaFast = v.wins.slice(-FAST).reduce((a, b) => a + b, 0) / FAST;
  else if (v.n > FAST) v.emaFast = px * K_FAST + (v.emaFast as number) * (1 - K_FAST);
  if (v.n === SLOW) v.emaSlow = v.wins.slice(-SLOW).reduce((a, b) => a + b, 0) / SLOW;
  else if (v.n > SLOW) v.emaSlow = px * K_SLOW + (v.emaSlow as number) * (1 - K_SLOW);

  // Warm-up: no signal until both EMAs exist.
  if (v.emaFast === null || v.emaSlow === null) return HOLD;

  const k = BigInt(close as string);
  const o = BigInt(open as string);
  if (!v.held && v.emaFast > v.emaSlow && k > o) {
    v.pending = { side: 'buy', t: t as number };
    return { action: 'buy', pct: BUY_PCT };
  }
  if (v.held && v.emaFast < v.emaSlow) {
    v.pending = { side: 'sell', t: t as number };
    return { action: 'sell', pct: SELL_PCT };
  }
  return HOLD;
}

for await (const line of stdinLines()) {
  if (!process.stdout.write(`${JSON.stringify(decide(line))}\n`)) {
    await new Promise<void>((resolve) => process.stdout.once('drain', resolve));
  }
}
