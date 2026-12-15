# SELL ME IF YOU CAN

Manga-style sales negotiation game. The current game is a static HTML application with local saves and a deterministic customer engine. KUB integration is optional; players can continue playing without connecting a wallet.

## KUB Chain MVP

- Mainnet chain ID: `96`
- RPC: `https://rpc.bitkubchain.io`
- Currency: KUB
- Explorer: `https://kubscan.com`
- Solidity: `0.8.24`
- EVM target: `istanbul`
- Transactions: legacy type 0, with `eth_gasPrice` queried dynamically

### Local install and tests

Requires Node.js 20+.

```bash
npm install
npm test
npm run compile
```

### Deploy to KUB Mainnet

1. Copy `.env.example` to `.env`.
2. Set `DEPLOYER_PRIVATE_KEY` locally. Never commit it or put it in Vercel.
3. Ensure the deployer wallet has enough KUB for gas.
4. Run `npm run deploy:kub`.
5. Copy the printed contract address into `kub-config.js`.
6. Push the change; Vercel can then serve the updated static site.
7. Set `KUB_GAME_CONTRACT` in local `.env` and run `npm run verify:kub`.

Do not deploy to Mainnet until tests pass and the wallet flow has been tested with a test account.

### On-chain records

A completed sale can be submitted as a record containing product ID, customer ID, fictional sale price and profit in CR units. CR is not KUB and no funds are transferred to the player. The connected wallet pays network gas.

The contract prevents a wallet from reusing a sale ID. It cannot independently prove a game sale was legitimate; do not attach financial rewards to client-submitted records without server-side or cryptographic validation.

### Wallet caveat

The frontend detects KUB Wallet through EIP-6963 when its provider announces `com.kubwallet`, and can fall back to an EIP-1193 injected provider. For a guaranteed Bitkub NEXT Wallet integration outside its dApp browser, request the official NEXT SDK Client ID and Project ID and integrate its SDK as documented by KUB.
