# TokenVault.sol — explained in simple English

A smart contract is a small program that lives on the blockchain. Nobody can change it after it is deployed, and it follows its rules automatically — no bank, no middleman.

## Line by line

- `pragma solidity ^0.8.20;` — "This code needs Solidity version 0.8.20 or newer." Solidity is the language of Ethereum smart contracts.
- `contract TokenVault { ... }` — Starts the contract, like a class in TypeScript.
- `address public owner;` — Stores the wallet address of the person who deployed the contract.
- `mapping(address => uint256) public balances;` — A dictionary: wallet address → how much ETH that person saved. Like `Record<string, number>` in TypeScript.
- `event Deposited(...)` / `event Withdrawn(...)` — Events are public receipts. Apps listen to them to update the UI when money moves.
- `constructor()` — Runs once, at deployment. It saves the deployer as `owner`. `msg.sender` means "the wallet calling this function".
- `modifier onlyOwner` — A guard. Functions with `onlyOwner` can only be called by the owner; anyone else gets the error "Only owner".
- `deposit() external payable` — `payable` means this function can receive ETH. `msg.value` is how much ETH was sent. We add it to the sender's balance and emit a receipt.
- `withdraw(amount)` — First check the sender really has that much (`require` = if false, stop and undo everything). Then subtract, then send the ETH back with `.call{value: amount}`. We subtract **before** sending — this order prevents a famous hack called reentrancy.
- `myBalance() view` — `view` means read-only: it costs no gas and changes nothing.
- `vaultTotal() onlyOwner` — Only the owner can see the total ETH locked in the vault.

## How you would deploy it (real life)

1. Install Hardhat or Foundry, or open Remix (remix.ethereum.org) in the browser.
2. Compile the contract, connect a wallet (MetaMask) on a test network like Sepolia.
3. Deploy — you get a contract address. Anyone can now call `deposit()` with ETH.
4. A Next.js frontend talks to it with wagmi + viem: read `myBalance()`, send `deposit()` transactions.

Never deploy with real money until the code is tested and audited — on a blockchain, a bug cannot be patched quietly.
