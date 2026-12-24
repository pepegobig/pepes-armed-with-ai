# pepes armed with ai · site

The static site in `../dist/`: Lobby's prototype scene, filling the browser window, with an
injected-wallet pill on Ethereum mainnet. Desktop browsers only.

## Build and preview

```sh
npm ci
python3 scripts/adapt-game.py   # prototype/index.html → public/game.html (only when the prototype changes)
npm run typecheck
npm test
npm run build                   # scripts/prepare.mjs → vite build → scripts/manifest.mjs, into ../dist
npm run check:export
npm run preview
```

`scripts/adapt-game.py` never edits the prototype. It strips the font CDN links, the inline
MetaMask script and the base64 music, extracts the medallion, hardens keyboard handling and
accessibility, and inserts the wallet-pill bridge. Run it twice and the output is identical.

## Tests

- `npm test`: unit tests for the holdings reader and display, the number conversion used to
  seed play balances, the wallet error copy and the manifest binding.
- `npm run test:browser`: Playwright against `../dist` on `127.0.0.1:4173` with a mocked
  injected wallet and mocked mainnet RPCs. Every request leaving the test server is aborted
  and reported. Results land in `../docs/frontend/browser-results.json` and `desktop.png`.

## Export and manifest

`deployment/network.json` holds the launch identity (`site`) and the Ethereum mainnet
`network` block. `scripts/prepare.mjs` writes `public/imd-deployment.json` from it with
`chainId` 1 and no contracts; `scripts/manifest.mjs` hashes every export asset into
`../dist/imd-deployment.json`; `scripts/check-export.mjs` verifies the manifest, the asset
hashes and sizes, and that no testnet string ships in any text asset.

## Wallet and holdings

`src/main.tsx` is the whole shell: wagmi with the injected connector on `mainnet`, and
`src/holdings.ts` reading ETH, $ICE and $IMD through public RPCs. The shell pushes one view
object into the scene (`pepeScene.wallet`); the scene calls back through `window.pepe.wallet`
for connect, switch, disconnect and refresh. On another chain the pill reads
"switch to Ethereum" and asks the wallet for chain `0x1`.

## Play mode

The scene keeps the prototype's own game logic and prices. When a wallet connects, the $ICE
and $IMD chips and the throne's demo wallet are seeded once per account from the real
holdings; play moves them from there. Nothing is sent or signed. The on-chain mainnet game
is planned as a separate release.
