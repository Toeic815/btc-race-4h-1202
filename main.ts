// cbBTC 1-minute scalp bot: dip-buying mean reversion, long only, one position at a time.
//
// Two tiers, both buy a volatility-normalised drop and sell on a fixed hold:
//   A (rare, big):   the close fell more than KA sigma over LA bars  -> buy ~90% of equity, hold HA bars.
//   B (frequent, $100): the close fell more than KB sigma over LB bars, or nothing was bought for
//                       IDLE bars -> buy the minimum size, hold HB bars. Tier B stops once CAP own
//                       fills exist: it is there so a quiet 4h race still reaches the 20-fill guardrail
//                       at the cheapest possible cost, not because it has an edge.
// sigma is the root-mean-square 1-bar return over the last (up to) SIG_N closes, so thresholds scale
// with the current volatility. No clock, no randomness: everything derives from the bars.

import { BPS, runBars, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const LA = 80;
const KA = 2.5;
const HA = 20;
const A_WEIGHT_BPS = 9_000n;
const LB = 20;
const KB = 1.0;
const HB = 8;
const IDLE = 4;
const CAP = 26;
const B_NOTIONAL = 101_000_000n; // 101 USDC: a margin over the 100 USDC minimum buy
const SIG_N = 240;
const MIN_HISTORY = 30;
const BUY_SLIPPAGE_BPS = 100;
const SELL_SLIPPAGE_BPS = 300;

const closes: number[] = [];
let fills = 0;
let big = false;
let entryBar = -1; // bar index at which the open position's buy fills
let lastExit = 0; // bar index at which the last sell fills

/** Root-mean-square 1-bar return over the last n closes (n <= closes.length - 1). */
function sigma(n: number): number {
  const end = closes.length - 1;
  let s = 0;
  for (let j = end - n + 1; j <= end; j++) {
    const r = closes[j] / closes[j - 1] - 1;
    s += r * r;
  }
  return Math.sqrt(s / n);
}

await runBars({
  onBatch(state, batch) {
    for (const bar of batch.bars) if (bar.symbol === SYMBOL) closes.push(Number(bar.c));
    for (const f of batch.fills) if (f.status === 'filled') fills++;
    if (state.warmingUp) return [];
    const i = closes.length - 1;
    if (i < MIN_HISTORY) return [];

    const held = state.positions.get(SYMBOL);
    if (held !== undefined) {
      if (entryBar < 0) entryBar = i; // the buy has just filled (it fills at this bar's open)
      if (i - entryBar >= (big ? HA : HB)) {
        lastExit = i + 1; // entryBar stays set, so a refused sell is sent again on the next bar
        const sell: SellInput = { side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: SELL_SLIPPAGE_BPS };
        return [sell];
      }
      return [];
    }
    entryBar = -1;

    const n = Math.min(SIG_N, i);
    const sig = sigma(n);
    let notional = 0n;
    if (i >= LA && closes[i] / closes[i - LA] - 1 < -KA * sig * Math.sqrt(LA)) {
      big = true;
      notional = (state.equity * A_WEIGHT_BPS) / BPS;
    } else if (fills < CAP && (closes[i] / closes[i - LB] - 1 < -KB * sig * Math.sqrt(LB) || i - lastExit >= IDLE)) {
      big = false;
      notional = B_NOTIONAL;
    }
    if (notional === 0n) return [];
    if (notional > state.cash) notional = state.cash;
    if (notional < BigInt(state.hello.fees.min_notional_quote_units)) return [];
    const buy: BuyInput = { side: 'buy', symbol: SYMBOL, notional_quote_units: notional, max_slippage_bps: BUY_SLIPPAGE_BPS };
    return [buy];
  },
});
