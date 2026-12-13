"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  COL_TYPES, TEMPLATES, generatePrisma, generateSQL, generateTS,
  makeColumn, makeTable, stats, uid, validate,
  type Column, type Dialect, type Table,
} from "../lib/schema";

type OutputTab = "postgres" | "mysql" | "sqlite" | "prisma" | "typescript";

const LS_KEY = "schemaforge-v1";
const inputCls = "w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100 outline-none focus:border-cyan-400";
const btnCls = "rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-cyan-400 hover:text-white disabled:opacity-40";

export default function Home() {
  const [tables, setTables] = useState<Table[]>(() => TEMPLATES[0].build());
  const [tab, setTab] = useState<OutputTab>("postgres");
  const [copied, setCopied] = useState("");
  const [loaded, setLoaded] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Table[];
        if (Array.isArray(parsed) && parsed.length) setTables(parsed);
      }
    } catch { /* ignore */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) try { localStorage.setItem(LS_KEY, JSON.stringify(tables)); } catch { /* ignore */ }
  }, [tables, loaded]);

  const issues = useMemo(() => validate(tables), [tables]);
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");
  const s = useMemo(() => stats(tables), [tables]);

  const output = useMemo(() => {
    if (tab === "prisma") return generatePrisma(tables, "postgresql");
    if (tab === "typescript") return generateTS(tables);
    return generateSQL(tables, tab as Dialect);
  }, [tables, tab]);

  const outFile = tab === "prisma" ? "schema.prisma" : tab === "typescript" ? "types.ts" : `schema-${tab}.sql`;

  function patchTable(id: string, fn: (t: Table) => Table) {
    setTables((ts) => ts.map((t) => (t.id === id ? fn(t) : t)));
  }
  function patchColumn(tid: string, cid: string, patch: Partial<Column>) {
    patchTable(tid, (t) => ({ ...t, columns: t.columns.map((c) => (c.id === cid ? { ...c, ...patch } : c)) }));
  }
  function addTable() {
    const n = tables.length + 1;
    setTables((ts) => [...ts, makeTable(`table_${n}`, [
      makeColumn({ name: "id", type: "id", primary: true, autoIncrement: true }),
      makeColumn({ name: "name", type: "string" }),
      makeColumn({ name: "created_at", type: "datetime", defaultValue: "now()" }),
    ])]);
  }
  function duplicateTable(t: Table) {
    const copy: Table = {
      id: uid(), name: `${t.name}_copy`,
      columns: t.columns.map((c) => ({ ...c, id: uid() })),
    };
    setTables((ts) => [...ts, copy]);
  }
  function moveColumn(tid: string, idx: number, dir: -1 | 1) {
    patchTable(tid, (t) => {
      const cols = [...t.columns];
      const j = idx + dir;
      if (j < 0 || j >= cols.length) return t;
      [cols[idx], cols[j]] = [cols[j], cols[idx]];
      return { ...t, columns: cols };
    });
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(""), 2000);
    } catch { setCopied("Copy failed — select the text manually"); }
  }
  function download(name: string, text: string, type = "text/plain") {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  }
  function importJSON(file: File) {
    file.text().then((text) => {
      try {
        const parsed = JSON.parse(text) as Table[];
        if (Array.isArray(parsed) && parsed.every((t) => t && typeof t.name === "string" && Array.isArray(t.columns))) {
          setTables(parsed.map((t) => ({ ...t, id: t.id || uid(), columns: t.columns.map((c) => ({ ...makeColumn(), ...c, id: c.id || uid() })) })));
        } else alert("That file is not a SchemaForge backup.");
      } catch { alert("Could not read that file — it must be a SchemaForge JSON backup."); }
    });
  }

  const refOptions = tables.flatMap((t) =>
    t.columns.filter((c) => c.primary || c.unique).map((c) => `${t.name}.${c.name}`));

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          🗄️ Free · No sign-up · 100% in your browser
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          Schema<span className="text-cyan-400">Forge</span>
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-slate-400">
          Design your database visually — tables, columns, relations — and get ready-to-run
          PostgreSQL, MySQL or SQLite, a Prisma schema, and TypeScript types instantly.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm text-slate-300">
          <span className="rounded-full bg-slate-800 px-3 py-1">{s.tables} tables</span>
          <span className="rounded-full bg-slate-800 px-3 py-1">{s.columns} columns</span>
          <span className="rounded-full bg-slate-800 px-3 py-1">{s.relations} relations</span>
          <span className="rounded-full bg-slate-800 px-3 py-1">{s.enums} enums</span>
          <span className={`rounded-full px-3 py-1 font-semibold ${errors.length ? "bg-red-500/20 text-red-300" : warnings.length ? "bg-amber-500/20 text-amber-300" : "bg-emerald-500/20 text-emerald-300"}`}>
            {errors.length ? `${errors.length} error(s)` : warnings.length ? `${warnings.length} warning(s)` : "✓ Schema looks healthy"}
          </span>
        </div>
      </header>

      <section className="mb-6">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-slate-400">Start from a template</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TEMPLATES.map((tpl) => (
            <button key={tpl.name} onClick={() => { if (confirm(`Replace your current schema with the ${tpl.name} template?`)) setTables(tpl.build()); }}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-left transition hover:border-cyan-400">
              <div className="text-2xl">{tpl.emoji}</div>
              <div className="mt-1 font-bold">{tpl.name}</div>
              <div className="text-sm text-slate-400">{tpl.desc}</div>
            </button>
          ))}
        </div>
      </section>

      {(errors.length > 0 || warnings.length > 0) && (
        <section className="mb-6 space-y-2">
          {errors.map((i, k) => (
            <div key={`e${k}`} className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-200">⛔ {i.message}</div>
          ))}
          {warnings.map((i, k) => (
            <div key={`w${k}`} className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm text-amber-200">⚠️ {i.message}</div>
          ))}
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="mr-auto text-lg font-bold">Your tables</h2>
            <button className={btnCls} onClick={addTable}>+ Add table</button>
            <button className={btnCls} onClick={() => download("schemaforge-backup.json", JSON.stringify(tables, null, 2), "application/json")}>⬇ Backup JSON</button>
            <button className={btnCls} onClick={() => fileRef.current?.click()}>⬆ Import</button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) importJSON(f); e.target.value = ""; }} />
          </div>

          <div className="space-y-4">
            {tables.map((t) => (
              <article key={t.id} className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
                <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900 px-4 py-3">
                  <span className="text-cyan-400">▦</span>
                  <input value={t.name} aria-label="Table name"
                    onChange={(e) => patchTable(t.id, (x) => ({ ...x, name: e.target.value }))}
                    className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 font-mono text-base font-bold text-white outline-none focus:border-cyan-400 focus:bg-slate-950" />
                  <span className="hidden text-xs text-slate-500 sm:inline">{t.columns.length} cols</span>
                  <button className={btnCls} title="Duplicate table" onClick={() => duplicateTable(t)}>⧉</button>
                  <button className={`${btnCls} hover:border-red-400 hover:text-red-300`} title="Delete table"
                    onClick={() => { if (confirm(`Delete table "${t.name}"?`)) setTables((ts) => ts.filter((x) => x.id !== t.id)); }}>🗑</button>
                </div>

                <div className="space-y-2 p-3">
                  {t.columns.map((c, idx) => (
                    <div key={c.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <input value={c.name} aria-label="Column name"
                          onChange={(e) => patchColumn(t.id, c.id, { name: e.target.value })}
                          className={`${inputCls} min-w-[130px] flex-1 font-mono`} />
                        <select value={c.type} aria-label="Column type"
                          onChange={(e) => patchColumn(t.id, c.id, { type: e.target.value as Column["type"] })}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm outline-none focus:border-cyan-400">
                          {COL_TYPES.map((ct) => <option key={ct.value} value={ct.value}>{ct.label}</option>)}
                        </select>
                        <button className={btnCls} title="Move up" disabled={idx === 0} onClick={() => moveColumn(t.id, idx, -1)}>↑</button>
                        <button className={btnCls} title="Move down" disabled={idx === t.columns.length - 1} onClick={() => moveColumn(t.id, idx, 1)}>↓</button>
                        <button className={`${btnCls} hover:border-red-400 hover:text-red-300`} title="Delete column"
                          onClick={() => patchTable(t.id, (x) => ({ ...x, columns: x.columns.filter((y) => y.id !== c.id) }))}>✕</button>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-300">
                        {([
                          ["primary", "Primary key"], ["unique", "Unique"],
                          ["nullable", "Nullable"], ["autoIncrement", "Auto-increment"],
                        ] as [keyof Column, string][]).map(([key, label]) => (
                          <label key={key} className="flex cursor-pointer items-center gap-1.5">
                            <input type="checkbox" checked={Boolean(c[key])}
                              onChange={(e) => patchColumn(t.id, c.id, { [key]: e.target.checked } as Partial<Column>)}
                              className="h-4 w-4 accent-cyan-400" />
                            {label}
                          </label>
                        ))}
                        {c.primary && <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-xs font-bold text-amber-300">PK</span>}
                        {c.references && <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-xs font-bold text-violet-300">FK → {c.references}</span>}
                      </div>

                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        <label className="text-xs text-slate-400">
                          Default value
                          <input value={c.defaultValue} placeholder="e.g. 0, true, now(), draft"
                            onChange={(e) => patchColumn(t.id, c.id, { defaultValue: e.target.value })}
                            className={`${inputCls} mt-1`} />
                        </label>
                        <label className="text-xs text-slate-400">
                          References (foreign key)
                          <select value={c.references}
                            onChange={(e) => patchColumn(t.id, c.id, { references: e.target.value })}
                            className={`${inputCls} mt-1`}>
                            <option value="">— none —</option>
                            {refOptions.filter((r) => !r.startsWith(`${t.name}.`) || true).map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </label>
                        {c.type === "enum" && (
                          <label className="text-xs text-slate-400 sm:col-span-2">
                            Enum values (comma separated)
                            <input value={c.enumValues}
                              onChange={(e) => patchColumn(t.id, c.id, { enumValues: e.target.value })}
                              className={`${inputCls} mt-1`} />
                          </label>
                        )}
                        {c.references && (
                          <label className="text-xs text-slate-400">
                            On delete
                            <select value={c.onDelete}
                              onChange={(e) => patchColumn(t.id, c.id, { onDelete: e.target.value as Column["onDelete"] })}
                              className={`${inputCls} mt-1`}>
                              <option value="CASCADE">CASCADE — delete children too</option>
                              <option value="SET NULL">SET NULL — keep children, clear link</option>
                              <option value="RESTRICT">RESTRICT — block delete</option>
                              <option value="NO ACTION">NO ACTION</option>
                            </select>
                          </label>
                        )}
                      </div>
                    </div>
                  ))}
                  <button className={`${btnCls} w-full border-dashed py-2`}
                    onClick={() => patchTable(t.id, (x) => ({ ...x, columns: [...x.columns, makeColumn()] }))}>
                    + Add column
                  </button>
                </div>
              </article>
            ))}
            {tables.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
                No tables yet. <button className="font-semibold text-cyan-300 underline" onClick={addTable}>Add your first table</button>
              </div>
            )}
          </div>

          {s.relations > 0 && (
            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <h3 className="mb-2 font-bold">🔗 Relations</h3>
              <ul className="space-y-1 font-mono text-sm text-slate-300">
                {tables.flatMap((t) => t.columns.filter((c) => c.references).map((c) => (
                  <li key={c.id}>{t.name}.{c.name} <span className="text-violet-400">→</span> {c.references}
                    <span className="text-slate-500"> (on delete {c.onDelete.toLowerCase()})</span></li>
                )))}
              </ul>
            </div>
          )}
        </section>

        <section className="xl:sticky xl:top-6 xl:self-start">
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
            <div className="flex flex-wrap items-center gap-1 border-b border-slate-800 bg-slate-900 px-3 py-2">
              {([
                ["postgres", "PostgreSQL"], ["mysql", "MySQL"], ["sqlite", "SQLite"],
                ["prisma", "Prisma"], ["typescript", "TypeScript"],
              ] as [OutputTab, string][]).map(([key, label]) => (
                <button key={key} onClick={() => setTab(key)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${tab === key ? "bg-cyan-500 text-slate-950" : "text-slate-300 hover:bg-slate-800"}`}>
                  {label}
                </button>
              ))}
              <span className="ml-auto flex gap-2">
                <button className={btnCls} onClick={() => copyText(output, tab)}>{copied === tab ? "✓ Copied" : "Copy"}</button>
                <button className={btnCls} onClick={() => download(outFile, output)}>⬇ {outFile}</button>
              </span>
            </div>
            <pre className="max-h-[720px] overflow-auto p-4 font-mono text-[13px] leading-relaxed text-slate-200">{output}</pre>
          </div>
          {copied && copied !== tab && <p className="mt-2 text-sm text-amber-300">{copied}</p>}

          <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm leading-relaxed text-slate-400">
            <h3 className="mb-1 font-bold text-slate-200">How to use it</h3>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Pick a template or build your own tables and columns.</li>
              <li>Link tables with <strong className="text-slate-200">References</strong> — that creates real foreign keys.</li>
              <li>Watch the warnings: they catch plain-text passwords, money in floats, missing primary keys and broken relations.</li>
              <li>Copy the SQL into your database, or drop the Prisma schema into your project and run <code className="text-cyan-300">npx prisma migrate dev</code>.</li>
            </ol>
            <p className="mt-2">Your design auto-saves in this browser only — nothing is uploaded anywhere.</p>
          </div>
        </section>
      </div>

      <footer className="mt-10 border-t border-slate-800 pt-6 text-center text-sm text-slate-500">
        SchemaForge — built with Next.js, TypeScript &amp; Tailwind CSS. Free forever, no sign-up.
      </footer>
    </main>
  );
}
