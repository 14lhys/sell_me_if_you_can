# KUB Chain sales-recording MVP

This contract records completed, fictional in-game sales. It does **not** transfer funds, mint tokens, custody assets, or prove that a real-world sale occurred. A browser client can submit arbitrary game results; use this for demo/leaderboard evidence, not valuable rewards.

## Network

- Chain ID: 96
- RPC: https://rpc.bitkubchain.io
- Solidity: 0.8.24
- EVM target: istanbul
- Transactions: legacy type 0
- Gas price: fetch dynamically via `eth_gasPrice` (Hardhat `gasPrice: "auto"`)

## Install

```bash
npm install
```

## Compile and test

```bash
npx hardhat compile
npx hardhat test
```

## Deploy

Create a local `.env` (never commit it):

```
DEPLOYER_PRIVATE_KEY=0x...
KUB_RPC_URL=https://rpc.bitkubchain.io
```

Fund the deployer address with enough KUB for deployment gas, then:

```bash
npx hardhat run scripts/deploy-kub.js --network kub
```

Set `KUB_GAME_CONTRACT` to the printed address and verify with:

```bash
npx hardhat run scripts/verify-kub.js --network kub
```

The deploy script explicitly uses transaction type 0. Do not add private keys to Vercel or frontend source.

## Frontend integration contract

The browser should:
1. Connect the player's Bitkub NEXT / compatible EIP-1193 wallet.
2. Verify `eth_chainId == 0x60`; request chain switch/add only through the wallet.
3. On a completed game sale, let the player click "Save on KUB".
4. Generate a cryptographically random 32-byte `saleId` using `crypto.getRandomValues`.
5. Call `recordSale(saleId, productId, customerId, salePrice, profit)` from the connected account.
6. Wait for receipt status 1 and show transaction hash and KUBScan link.
7. Fetch stats/sales with read-only RPC. Never claim an on-chain save before confirmation.

The game currently stores progress in localStorage. Keep that save independent from on-chain transaction state so wallet failures do not break gameplay.
