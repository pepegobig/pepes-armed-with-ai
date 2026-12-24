# pepes armed with ai

Play it: https://pepes-armed.site.identitymd.eth.limo/

A small browser game: a pepe walks a starry stage, pees on a fridge to swap tokens,
rolls for a jackpot, buys compute at a golden throne and climbs a pizza tower.

`prototype/` is the working game. Everything in it runs in the browser: balances, swaps,
prices and dice rolls are simulated. `SPEC.md` describes the testnet contract version that
shipped before the mainnet site: a Uniswap v4 hook that feeds a jackpot
from every swap, a token, and a site that played against them.

## The site — `pepes-armed`

The shippable IPFS/static-hosting release is the repository-root `dist/` directory, a
relative-base Vite export of `web/` for desktop browsers. The page is the game only: the
prototype scene fills the browser window and nothing is rendered around it. The wallet pill in
the scene connects an injected wallet on Ethereum mainnet and shows the real ETH, $ICE and
$IMD it holds; the game's play balances start from those holdings and then move with play.
Nothing is sent or signed: until the mainnet jackpot contract ships, the fridge, throne, tank
and climb run on play balances, and the only chain traffic is the three read-only balance
calls. `dist/imd-deployment.json` binds the site to Ethereum mainnet with no contracts.

Install, validate, rebuild, and preview from `web/` (Node 22+):

```sh
cd web
npm ci
npm run typecheck
npm test
npm run build
npm run check:export
npm run preview
```

Publish the already-built directory under the site name `pepes-armed` with the selected IPFS
pinning provider, for example `ipfs add -r ../dist`. Pin the resulting CID, then configure the
provider's `pepes-armed` site/name record to that CID. Do not rewrite paths or rebuild during
publication: `dist/index.html` refers only to `./` relative assets and works at a gateway
subpath.

## Run the prototype

Serve the folder over HTTP (the music is loaded from `assets/`):

```sh
cd prototype && python3 -m http.server 8000
# open http://localhost:8000
```

Left and right arrows move and Up jumps. Space or `X` swings, pees (hold to aim, release to fire) or fires the climb jets. `T` flips the swap direction, `E` opens the golden throne (`1`-`3` buy, `Esc` closes), `C` cashes out of the climb, and `M` mutes the music.

## Build the contracts

The Foundry toolchain is fixed and vendored: `foundry.toml` (solc 0.8.26, cancun), `remappings.txt` and `lib/`
(forge-std, OpenZeppelin, solmate, Uniswap v4-core) are ordinary files, so `forge build` and `forge test` work
offline. Contracts go in `src/`, tests in `test/`; leave the toolchain files as they are.

## Status

- Prototype: complete, off-chain.
- Site: interim mainnet build (game only, play balances seeded from real holdings, no on-chain
  actions).
- Contracts: PepeIce and JackpotHook (testnet, superseded; the mainnet PepeJackpot game is in
  design). See [contract and deployment documentation](docs/CONTRACTS.md),
  [security assumptions](docs/SECURITY.md), [launch manifest](launch.json) and
  [ABI exports](docs/abi/).
- Source publication, independent release review, attestation, admission, testnet deployment and
  the live-contract frontend were IdentityMD service stages of the testnet release.

## License

MIT, see `LICENSE`. Vendored libraries under `lib/` keep their own licenses.
