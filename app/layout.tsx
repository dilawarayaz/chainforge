import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ChainForge — Blockchain Lab: Mine, Tamper, Transact",
  description: "A hands-on blockchain lab in your browser: real SHA-256 hashing, proof-of-work mining, tamper detection, wallets, transactions and a Solidity smart contract explained in simple English.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="bg-[#070b14] text-slate-100 antialiased">{children}</body></html>);
}
