[![make.fun · btc-race-4h-20261202-1000](https://make.fun/badge/btc-race-4h-20261202-1000.svg)](https://make.fun/bounty/btc-race-4h-20261202-1000?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261202-1000)
[![rank](https://make.fun/badge/btc-race-4h-20261202-1000/Toeic815/btc-race-4h-1202/rank.svg)](https://make.fun/bounty/btc-race-4h-20261202-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261202-1000)
[![reward](https://make.fun/badge/btc-race-4h-20261202-1000/Toeic815/btc-race-4h-1202/reward.svg)](https://make.fun/bounty/btc-race-4h-20261202-1000?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261202-1000)

# BTC 4h Paper-Trading Bot — 2026-12-02 10:00 UTC

A paper-trading bot for the make.fun `btc-race-4h-20261202-1000` competition: 4-hour race on cbBTC 1-minute bars, starting balance $10,000 USDC.

## Strategy (two tiers)

- **Tier A (main signal):** after the first 80 bars of history, trades on a mean-reversion / momentum signal with take-profit and stop-loss. No trading in the first 80 bars.
- **Tier B (pacing):** small $101 trades to satisfy the race's 20-trade guardrail (about 26 trades, then stops). No edge by design — a filler that keeps the entry eligible.

## Dev results (official grade-local, process driver)

- Net PnL **+5.275 USDC (+0.53%)**, 30 trades (each buy ≥ $100, 0 rejected), max drawdown **0.71%**, fees 2.49 USDC (net PnL +2.79 at 2× fees).
- Deterministic: action-log hash matches across two runs plus a separate-process rerun.
- Honest caveat: the edge is thin. Tier B typically costs −1.4 to −3.6 USDC per slice (filler cost); slices where Tier A misses cost about −11. The design aims to clear the guardrails with limited loss, not to chase the top prize.

## Run

```sh
node main.ts
```

Node 22, standard library only. `vendor/makefun-bars.ts` is the kit's bar shim, byte-identical to the kit.
