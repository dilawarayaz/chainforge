# ChainForge — Blockchain Lab: Mine, Tamper, Transact

A hands-on blockchain lab in your browser. Mine real SHA-256 blocks with proof-of-work, break the chain by tampering with old data, send coins between wallets through a mempool — and read a real Solidity smart contract explained in simple English.

**▶ Live demo:** https://chainforge-dilawars-projects-825d5766.vercel.app/

## Features

- ⛓️ **Live chain visualizer** — genesis block, index, timestamp, data, prevHash, hash, nonce
- ⛏️ **Real mining** — SHA-256 via WebCrypto, adjustable difficulty (hash must start with zeros), live try counter
- 🔴 **Tamper detection** — edit any block's data and it plus every block after it turns red; re-mine to repair
- 👛 **Wallets** — create wallets (address derived from a hash), 100 CF starting balance
- 📨 **Transactions + mempool** — send coins, they wait in the mempool, mining a block confirms them; insufficient balance is blocked
- 🎓 **Learn panel** — hash, block, mining, consensus, mempool and smart contracts in simple English
- 📜 **Real Solidity contract** — [`contracts/TokenVault.sol`](contracts/TokenVault.sol) (deposit / withdraw / balances / events / onlyOwner) with a [line-by-line guide](contracts/README.md), also shown in the app's Contract tab

## Tech stack

Next.js (App Router) + TypeScript + Tailwind CSS. 100% client-side, no API keys, no backend. Educational demo — the coins have no value.

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

Lib tests: `node --experimental-strip-types test-lib.mts` (13 tests: hashing, mining, tamper, balances).
