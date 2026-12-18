"use client";
import { useEffect, useState } from "react";
import { Block, Tx, Wallet, genesisBlock, mineBlock, validateChain, makeWallet, balanceOf, canSend, short, START_BALANCE } from "../lib/chain";

const CONTRACT = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title TokenVault — a tiny savings vault on Ethereum
contract TokenVault {
    address public owner;
    mapping(address => uint256) public balances;

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);

    constructor() { owner = msg.sender; }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    function deposit() external payable {
        require(msg.value > 0, "Send some ETH");
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Not enough balance");
        balances[msg.sender] -= amount;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        require(ok, "Transfer failed");
        emit Withdrawn(msg.sender, amount);
    }

    function myBalance() external view returns (uint256) {
        return balances[msg.sender];
    }
}`;

const LEARN: [string, string][] = [
  ["Hash", "A fingerprint of data. Change one letter and the whole fingerprint changes. ChainForge uses real SHA-256, the same hash Bitcoin uses."],
  ["Block", "A box holding data and transactions. Each block also stores the previous block's hash — that link is the 'chain'."],
  ["Mining (Proof of Work)", "Miners race to find a nonce (a random number) that makes the block hash start with zeros. It takes real computing work, so faking history is expensive."],
  ["Tamper detection", "Edit an old block and its hash no longer matches. Every block after it breaks too. That is why blockchains are called immutable."],
  ["Wallet & address", "Your address is made from a hash. It is safe to share — people send coins to it. Your private key (not shown here) is what proves the coins are yours."],
  ["Mempool", "The waiting room. New transactions sit in the mempool until a miner puts them into a block. Only then is the payment final."],
  ["Consensus", "Thousands of computers agree on one chain: the longest valid chain wins. No single boss decides."],
  ["Smart contract", "A small program living on the blockchain. It follows its rules automatically — see the TokenVault contract in the Contract tab."],
];

export default function Home() {
  const [tab, setTab] = useState<"chain" | "wallets" | "learn" | "contract">("chain");
  const [chain, setChain] = useState<Block[]>([]);
  const [valid, setValid] = useState<boolean[]>([]);
  const [difficulty, setDifficulty] = useState(3);
  const [data, setData] = useState("");
  const [mining, setMining] = useState("");
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [mempool, setMempool] = useState<Tx[]>([]);
  const [name, setName] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [amount, setAmount] = useState("10");
  const [msg, setMsg] = useState("");

  useEffect(() => { (async () => {
    const g = await genesisBlock(3);
    const a = await makeWallet("Dilawar"); const b = await makeWallet("Ayesha");
    setChain([g]); setWallets([a, b]); setFrom(a.address); setTo(b.address);
  })(); }, []);

  useEffect(() => { if (chain.length) validateChain(chain, difficulty).then(setValid); }, [chain, difficulty]);

  const nameOf = (addr: string) => wallets.find(w => w.address === addr)?.name || short(addr);

  async function mine() {
    if (mining) return;
    setMining("Mining… searching for a hash starting with " + "0".repeat(difficulty));
    const prev = chain[chain.length - 1];
    const block = await mineBlock({
      index: chain.length, timestamp: Date.now(),
      data: data.trim() || `Block ${chain.length} mined in ChainForge`,
      txs: mempool, prevHash: prev.hash,
    }, difficulty, n => setMining(`Mining… ${n.toLocaleString()} tries so far`));
    setChain([...chain, block]); setMempool([]); setData(""); setMining("");
    setMsg(`⛏️ Block #${block.index} mined after ${block.nonce.toLocaleString()} tries.`);
  }

  async function remine(i: number) {
    if (mining) return;
    setMining(`Re-mining block #${i} and everything after it…`);
    const next = [...chain];
    for (let j = i; j < next.length; j++) {
      const prevHash = j === 0 ? "0".repeat(64) : next[j - 1].hash;
      next[j] = await mineBlock({ index: next[j].index, timestamp: next[j].timestamp, data: next[j].data, txs: next[j].txs, prevHash }, difficulty);
    }
    setChain(next); setMining(""); setMsg("✅ Chain repaired — all hashes valid again.");
  }

  function tamper(i: number, value: string) {
    setChain(chain.map((b, j) => j === i ? { ...b, data: value } : b));
  }

  async function addWallet() {
    if (!name.trim()) return;
    const w = await makeWallet(name.trim());
    setWallets([...wallets, w]); setName("");
    setMsg(`👛 Wallet created for ${w.name} with ${START_BALANCE} CF starting balance.`);
  }

  function send() {
    const amt = parseFloat(amount);
    if (!from || !to || from === to) { setMsg("⚠️ Choose two different wallets."); return; }
    if (!canSend(from, amt, chain, mempool)) { setMsg(`⚠️ ${nameOf(from)} does not have ${amt} CF available.`); return; }
    setMempool([...mempool, { id: Math.random().toString(36).slice(2), from, to, amount: amt }]);
    setMsg(`📨 ${amt} CF from ${nameOf(from)} to ${nameOf(to)} is in the mempool. Mine a block to confirm it.`);
  }

  const btn = "rounded-xl bg-emerald-500 px-4 py-2.5 font-semibold text-emerald-950 hover:bg-emerald-400 disabled:opacity-50";
  const input = "w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-slate-100 outline-none focus:border-emerald-400";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="fadeup">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-400">Tool #54 · Blockchain Lab</p>
        <h1 className="mt-1 text-4xl font-extrabold">⛓️ ChainForge</h1>
        <p className="mt-2 max-w-2xl text-slate-300">Your first blockchain, live in the browser. Mine real SHA-256 blocks, break the chain by tampering, send coins between wallets — and read a real Solidity smart contract explained in simple English.</p>
      </header>

      <nav className="mt-6 flex flex-wrap gap-2">
        {(["chain", "wallets", "learn", "contract"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${tab === t ? "bg-emerald-500 text-emerald-950" : "bg-slate-800 text-slate-200"}`}>
            {t === "chain" ? "⛓️ Chain" : t === "wallets" ? "👛 Wallets & Send" : t === "learn" ? "🎓 Learn" : "📜 Smart Contract"}
          </button>
        ))}
      </nav>

      {msg && <p className="mt-4 rounded-xl border border-emerald-800 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-200">{msg}</p>}

      {tab === "chain" && (
        <section className="mt-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <label className="text-sm text-slate-300">Data for the next block</label>
            <input className={input + " mt-1"} value={data} onChange={e => setData(e.target.value)} placeholder="e.g. Dilawar paid Ayesha for design work" />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="text-sm text-slate-300">Difficulty (leading zeros): <b>{difficulty}</b></label>
              <input type="range" min={1} max={5} value={difficulty} onChange={e => setDifficulty(+e.target.value)} className="accent-emerald-400" />
              <button className={btn} onClick={mine} disabled={!!mining || !chain.length}>⛏️ Mine block{mempool.length ? ` (${mempool.length} tx waiting)` : ""}</button>
            </div>
            {mining && <p className="mt-2 text-sm text-amber-300">{mining}</p>}
            <p className="mt-2 text-xs text-slate-400">Try it: edit any block's data below and watch the chain break red. Then re-mine to fix it — notice how much work that takes. That work is what protects Bitcoin.</p>
          </div>

          <div className="mt-5 space-y-4">
            {chain.map((b, i) => (
              <article key={i} className={`fadeup rounded-2xl border p-4 ${valid[i] === false ? "border-red-700 bg-red-950/40" : "border-slate-800 bg-slate-900/60"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">Block #{b.index} {b.index === 0 && <span className="text-emerald-400">(Genesis)</span>}</h3>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${valid[i] === false ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}>{valid[i] === false ? "❌ BROKEN" : "✅ VALID"}</span>
                </div>
                <label className="mt-3 block text-xs uppercase tracking-wide text-slate-400">Data (edit to tamper)</label>
                <input className={input + " mt-1"} value={b.data} onChange={e => tamper(i, e.target.value)} />
                {b.txs.length > 0 && <ul className="mt-2 space-y-1 text-sm text-slate-300">{b.txs.map(t => <li key={t.id}>💸 {nameOf(t.from)} → {nameOf(t.to)} : <b>{t.amount} CF</b></li>)}</ul>}
                <dl className="mt-3 space-y-1 break-all font-mono text-xs text-slate-400">
                  <div>prevHash: <span className="text-slate-300">{b.prevHash}</span></div>
                  <div>hash: <span className="text-emerald-300">{b.hash}</span></div>
                  <div>nonce: {b.nonce.toLocaleString()} · time: {new Date(b.timestamp).toLocaleString()}</div>
                </dl>
                {valid[i] === false && <button className={btn + " mt-3"} onClick={() => remine(i)} disabled={!!mining}>🔧 Re-mine from here</button>}
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "wallets" && (
        <section className="mt-6 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {wallets.map(w => (
              <div key={w.address} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="font-bold">👛 {w.name}</p>
                <p className="break-all font-mono text-xs text-slate-400">{w.address}</p>
                <p className="mt-2 text-2xl font-extrabold text-emerald-300">{balanceOf(w.address, chain, mempool)} CF</p>
                <p className="text-xs text-slate-400">starts with {START_BALANCE} CF · pending sends already deducted</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <h3 className="font-bold">Create a wallet</h3>
            <div className="mt-2 flex gap-2"><input className={input} value={name} onChange={e => setName(e.target.value)} placeholder="Name, e.g. Ali" /><button className={btn} onClick={addWallet}>Create</button></div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <h3 className="font-bold">Send coins</h3>
            <div className="mt-2 grid gap-2 sm:grid-cols-4">
              <select className={input} value={from} onChange={e => setFrom(e.target.value)}>{wallets.map(w => <option key={w.address} value={w.address}>From: {w.name}</option>)}</select>
              <select className={input} value={to} onChange={e => setTo(e.target.value)}>{wallets.map(w => <option key={w.address} value={w.address}>To: {w.name}</option>)}</select>
              <input className={input} type="number" min="0" step="any" value={amount} onChange={e => setAmount(e.target.value)} />
              <button className={btn} onClick={send}>📨 Send to mempool</button>
            </div>
            <h4 className="mt-4 font-semibold">Mempool ({mempool.length} waiting)</h4>
            {mempool.length === 0 ? <p className="text-sm text-slate-400">Empty. Send coins, then mine a block in the Chain tab to confirm them.</p>
              : <ul className="mt-1 space-y-1 text-sm">{mempool.map(t => <li key={t.id}>⏳ {nameOf(t.from)} → {nameOf(t.to)} : {t.amount} CF</li>)}</ul>}
            <button className={btn + " mt-3"} onClick={mine} disabled={!!mining}>⛏️ Mine block with these transactions</button>
            {mining && <p className="mt-2 text-sm text-amber-300">{mining}</p>}
          </div>
        </section>
      )}

      {tab === "learn" && (
        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          {LEARN.map(([t, d]) => (
            <article key={t} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <h3 className="font-bold text-emerald-300">{t}</h3><p className="mt-1 text-sm text-slate-300">{d}</p>
            </article>
          ))}
        </section>
      )}

      {tab === "contract" && (
        <section className="mt-6 space-y-4">
          <p className="text-slate-300">This is a real Solidity smart contract — the same code is in the GitHub repo under <code className="text-emerald-300">contracts/TokenVault.sol</code>, with a line-by-line guide in <code className="text-emerald-300">contracts/README.md</code>. It is a savings vault: anyone deposits ETH, only the owner of each balance can withdraw it.</p>
          <pre className="overflow-x-auto rounded-2xl border border-slate-800 bg-black/60 p-4 text-xs leading-relaxed text-slate-200">{CONTRACT}</pre>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
            <li><b>mapping</b> = a dictionary from wallet address to balance, like <code>Record&lt;string, number&gt;</code>.</li>
            <li><b>msg.sender</b> = the wallet calling the function. <b>msg.value</b> = ETH sent with the call.</li>
            <li><b>require</b> = if the check fails, stop and undo everything.</li>
            <li><b>onlyOwner</b> = a guard so only the deployer can call protected functions.</li>
            <li><b>events</b> = public receipts your Next.js frontend listens to.</li>
            <li>Next step in real life: compile in Remix, deploy to Sepolia testnet, connect with wagmi + viem.</li>
          </ul>
        </section>
      )}

      <footer className="mt-10 border-t border-slate-800 pt-4 text-sm text-slate-400">
        Built with Next.js, TypeScript and Tailwind CSS. Real SHA-256 via WebCrypto, 100% client-side, no API keys. Educational demo — coins here have no value.
      </footer>
    </main>
  );
}
