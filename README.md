# Pepes Armed With AI

Play it: https://do-it-for-imd.swarmderby.workers.dev/play/pepes-armed

A small browser game. A pepe raids a fridge for ice, pees on it to make more, and flies up a pizza tower on the ice. The tower is full of bugs. A slice
on the way up pays 50, 250 or 1,000 $DOITFORIMD, while the prize pot of the game lasts.

- The climb is skill only. There is no dice roll and no entry fee, and nobody pays to win.
- Ice is only fuel. It is free and worth nothing outside the game.
- The golden throne swaps imdUSD and $DOITFORIMD in the game's own Uniswap v4 pool. 0.75% of a swap fills the prize pot, 0.25% lets
  other people play for free. A swap wins nothing. The hook
  contract is `0xc339a529af7a65c2e4d703692d58b1899d3fa888` on Ethereum ([audit](https://api.imd.fun/jobs/d74520ed-b5a7-4a1b-bc02-270a509a558f/report.md)).

## The code

The whole game is `dist/`: one page (`index.html`) with its script, its fonts, one picture and the music. There is no build step and no dependency.

```sh
cd dist && python3 -m http.server 8000    # then open http://localhost:8000
```

The game never sees a wallet. It talks to the page around it with `postMessage`:

| Message | From | Meaning |
|---|---|---|
| `{playToEarn: "start" \| "coin" \| "task" \| "end", n}` | game | a round starts or ends. One coin is 50 $DOITFORIMD, one task is 250 |
| `{arcade: "hello"}` | game | asks for the state |
| `{arcade: "swap", sell, amount}` | game | asks the arcade to offer a swap |
| `{arcade: "state", pot, per, earning, swaps}` | arcade | the prize pot, tokens for one imdUSD, whether this player earns, whether swaps are open |
| `{arcade: "paid", earned}` | arcade | what the last round paid |
| `{arcade: "swapped", text}` | arcade | a swap is confirmed on Ethereum |

Without the arcade around it, the game plays the same, and nothing is paid. The arcade and the hook contract: https://github.com/pepegobig/do-it-for-imd

Arrow keys move and jump. Space strikes, aims and flies. `E` opens the throne, `C` cashes out in the tower, `M` turns the music off.

The version before December 2026, with its test-network contracts, is under the tag `testnet-version`.

## License

MIT, see `LICENSE`. The fonts keep their own licenses (`dist/font-licenses.txt`).
