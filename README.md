# SELL ME IF YOU CAN

Manga-style sales negotiation game. The existing game remains a static HTML application with local saves and a deterministic customer engine. KUB integration is optional: players can play without connecting a wallet.

## KUB Chain MVP

- Mainnet chain ID: `96`
- RPC: `https://rpc.bitkubchain.io`
- Native currency: KUB
- Explorer: `https://www.kubscan.com`
- Solidity: `0.8.24`
- EVM target: `istanbul`
- Transactions: legacy type 0; gas price is read dynamically with `eth_gasPrice`

## Local install, compile and tests

Requires Node.js 20+.

```bash
npm install
npm test
npm run compile
```

The GitHub Actions workflow also runs compile and tests on pushes and pull requests.

## Wallet connection

The page supports two paths:

1. **KUB Wallet via WalletConnect** (recommended for the KUB Wallet app). Create a public dApp Project ID at [WalletConnect Cloud](https://cloud.walletconnect.com), then put it in `walletConnectProjectId` in `kub-config.js`. The WalletConnect Project ID is public client configuration, not a wallet secret.
2. **Injected EIP-1193 wallet** for browser wallets/extensions. It must support KUB Mainnet or allow the app to add/switch to Chain ID 96.

KUB Wallet's current app listing says it supports connecting to dApps via WalletConnect. Sources: [KUB Wallet on Google Play](https://play.google.com/store/apps/details?id=com.bbt.bitkubnext), [KUB Connect to KUB](https://docs.kubchain.com/about-kub/connect-to-kub).

KUB also publishes a separate NEXT SDK integration. That flow requires Client ID and Project ID from Bitkub Chain Playground plus configured OAuth redirect URIs; it is not the WalletConnect path used by this minimal static front end. See [NEXT SDK docs](https://docs.kubchain.com/build-on-kub/libraries-and-sdks/next-sdk).

## Configure the frontend

Edit `kub-config.js` after deploying the contract:

- `walletConnectProjectId`: public WalletConnect Cloud dApp Project ID
- `contractAddress`: deployed `SellMeGame` address

The Vercel site can then serve the static files from the repository root. The root rewrite points to `Sell-Me-Products.html`.

## Deploy to KUB Mainnet

1. Copy `.env.example` to a local `.env`.
2. Set `DEPLOYER_PRIVATE_KEY` locally. Never commit it, paste it into chat, or put it in Vercel.
3. Ensure the deployment wallet has enough KUB for gas.
4. Run `npm run compile` and `npm test` first.
5. Run `npm run deploy:kub`.
6. Copy the printed contract address into `kub-config.js`.
7. Set `KUB_GAME_CONTRACT` locally and run `npm run verify:kub`.
8. Push the configured `kub-config.js` to the deploy branch and deploy that branch on Vercel.

Do not deploy to Mainnet until tests pass and the wallet flow has been exercised with a test account. The deployment script requires explicit `--network kub` and requests a legacy type-0 deployment transaction.

## On-chain sale records

A completed profitable game sale can be submitted as an on-chain record containing a random per-deal ID, product ID, customer ID, fictional sale price and profit, all in CR units. CR is not KUB; no user payment or token transfer is part of this MVP. The connected wallet pays the network gas.

The contract blocks duplicate sale IDs per player and exposes player stats, paginated sales, and a leaderboard. It cannot independently prove that a sale happened in the game because the browser is the source of the record. Do not attach financial rewards to these records without a stronger server-side or cryptographic verification design.

## Current scope / honest limitations

- Local gameplay and local save continue to work without a wallet.
- KUB Wallet connection uses WalletConnect and requires the dApp Project ID to be configured.
- On-chain saving stays disabled until a real Mainnet contract address is inserted.
- No contract has been deployed by this repository yet.
- No real sale has been recorded on KUB yet.
- The Leaderboard is a small-demo on-chain view; it is not a production-scale indexed leaderboard.
