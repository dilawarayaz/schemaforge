import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "SchemaForge — Visual Database Schema Designer",
  description: "Design tables, columns and relations visually and generate PostgreSQL, MySQL, SQLite, Prisma schema and TypeScript types instantly. Free, no sign-up, 100% client-side.",
  keywords: ["database schema designer", "sql generator", "prisma schema generator", "er diagram builder", "create table generator"],
  openGraph: { title: "SchemaForge — Visual Database Schema Designer", description: "Design your database visually, get SQL + Prisma + TypeScript instantly. Free and instant.", type: "website" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="bg-slate-950 text-slate-100 antialiased">{children}</body></html>);
}
