export interface Tx { id: string; from: string; to: string; amount: number; }
export interface Block { index: number; timestamp: number; data: string; txs: Tx[]; prevHash: string; hash: string; nonce: number; }
export interface Wallet { name: string; address: string; }

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
export function blockPayload(b: Omit<Block, "hash">): string {
  return `${b.index}|${b.timestamp}|${b.data}|${JSON.stringify(b.txs)}|${b.prevHash}|${b.nonce}`;
}
export async function computeHash(b: Omit<Block, "hash">): Promise<string> { return sha256(blockPayload(b)); }

export async function mineBlock(b: Omit<Block, "hash" | "nonce">, difficulty: number, onTry?: (nonce: number) => void): Promise<Block> {
  const target = "0".repeat(difficulty);
  let nonce = 0;
  for (;;) {
    const candidate = { ...b, nonce };
    const hash = await computeHash(candidate);
    if (hash.startsWith(target)) return { ...candidate, hash };
    nonce++;
    if (onTry && nonce % 200 === 0) { onTry(nonce); await new Promise(r => setTimeout(r, 0)); }
  }
}
export async function genesisBlock(difficulty = 2): Promise<Block> {
  return mineBlock({ index: 0, timestamp: 1700000000000, data: "Genesis Block — the first block. Every chain starts here.", txs: [], prevHash: "0".repeat(64) }, difficulty);
}
export async function validateChain(chain: Block[], difficulty: number): Promise<boolean[]> {
  const target = "0".repeat(difficulty);
  const out: boolean[] = [];
  for (let i = 0; i < chain.length; i++) {
    const b = chain[i];
    const hashOk = (await computeHash(b)) === b.hash && b.hash.startsWith(target);
    const linkOk = i === 0 ? b.prevHash === "0".repeat(64) : b.prevHash === chain[i - 1].hash;
    out.push(hashOk && linkOk && (i === 0 || out[i - 1]));
  }
  return out;
}
export async function makeWallet(name: string): Promise<Wallet> {
  const h = await sha256(name + "|" + Math.random().toString(36).slice(2) + "|" + Date.now());
  return { name, address: "0x" + h.slice(0, 40) };
}
export const START_BALANCE = 100;
export function balanceOf(address: string, chain: Block[], mempool: Tx[] = []): number {
  let bal = START_BALANCE;
  for (const b of chain) for (const t of b.txs) {
    if (t.from === address) bal -= t.amount;
    if (t.to === address) bal += t.amount;
  }
  for (const t of mempool) if (t.from === address) bal -= t.amount;
  return Math.round(bal * 100) / 100;
}
export function canSend(from: string, amount: number, chain: Block[], mempool: Tx[]): boolean {
  return amount > 0 && balanceOf(from, chain, mempool) >= amount;
}
export const short = (s: string) => s.length > 18 ? s.slice(0, 10) + "…" + s.slice(-6) : s;
