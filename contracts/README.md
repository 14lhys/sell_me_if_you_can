# KUB Chain sales-recording MVP

This contract stores completed, fictional in-game sale records. It does **not** transfer funds, mint tokens, custody assets, or prove that a real-world sale happened. Browser-submitted records are self-reported and should not be used for financial rewards.

## Network and compiler

- Mainnet chain ID: `96`
- RPC: `https://rpc.bitkubchain.io`
- Explorer: `https://www.kubscan.com`
- Solidity: `0.8.24`
- EVM target: `istanbul`
- Transactions: legacy type 0
- Gas price: query dynamically with `eth_gasPrice`

## Install, compile and test

```bash
npm install
npm run compile
npm test
```

## Deploy

Create a local `.env` only (never commit it):

```
DEPLOYER_PRIVATE_KEY=0x...
KUB_RPC_URL=https://rpc.bitkubchain.io
KUB_GAME_CONTRACT=
```

Fund the deployment wallet with KUB and deploy:

```bash
npm run deploy:kub
```

Set the printed address in `kub-config.js` and in `KUB_GAME_CONTRACT`, then run:

```bash
npm run verify:kub
```

## Frontend flow

1. Connect KUB Wallet through WalletConnect (or an injected EIP-1193 wallet).
2. Verify chain ID 96 before sending.
3. After a successful sale, let the player choose **Save sale on KUB**.
4. Generate a unique random 32-byte sale ID.
5. Call `recordSale(saleId, productId, customerId, salePrice, profit)`.
6. Query `eth_gasPrice` and send legacy type 0.
7. Wait for a successful transaction receipt, then show its KUB Scan URL.
8. Read the player's statistics and leaderboard through the public RPC.

The in-game debt/progress remains in local storage. A failed wallet transaction must not undo or block gameplay.
