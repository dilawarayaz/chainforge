import assert from "node:assert";
import { sha256, genesisBlock, mineBlock, validateChain, makeWallet, balanceOf, canSend } from "./lib/chain.ts";

let pass = 0; const ok = (c: boolean, m: string) => { assert.ok(c, m); pass++; };

const h = await sha256("hello");
ok(h === "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824", "sha256 known vector");
ok((await sha256("hello!")) !== h, "one letter changes hash");

const g = await genesisBlock(2);
ok(g.index === 0 && g.hash.startsWith("00"), "genesis mined");
const b1 = await mineBlock({ index: 1, timestamp: Date.now(), data: "second", txs: [], prevHash: g.hash }, 2);
ok(b1.hash.startsWith("00") && b1.prevHash === g.hash, "block1 mined + linked");
ok((await validateChain([g, b1], 2)).every(Boolean), "chain valid");

const tampered = { ...g, data: "hacked" };
const v = await validateChain([tampered, b1], 2);
ok(v[0] === false && v[1] === false, "tamper breaks block and all after");

const a = await makeWallet("A"); const b = await makeWallet("B");
ok(a.address.startsWith("0x") && a.address.length === 42 && a.address !== b.address, "wallet addresses");
const tx = { id: "1", from: a.address, to: b.address, amount: 30 };
const b2 = await mineBlock({ index: 2, timestamp: Date.now(), data: "tx", txs: [tx], prevHash: b1.hash }, 2);
ok(balanceOf(a.address, [g, b1, b2]) === 70, "sender balance 70");
ok(balanceOf(b.address, [g, b1, b2]) === 130, "receiver balance 130");
ok(canSend(a.address, 70, [g, b1, b2], []) === true, "can send exact balance");
ok(canSend(a.address, 71, [g, b1, b2], []) === false, "insufficient blocked");
ok(canSend(a.address, 10, [g, b1, b2], [{ id: "2", from: a.address, to: b.address, amount: 65 }]) === false, "pending mempool deducted");
ok(canSend(a.address, -5, [g], []) === false, "negative blocked");

console.log(`ALL ${pass} TESTS PASS`);
