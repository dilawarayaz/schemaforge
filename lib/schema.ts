// SchemaForge core engine: model, validation, SQL / Prisma / TypeScript generators.

export type ColType =
  | "id" | "string" | "text" | "int" | "bigint" | "float" | "decimal"
  | "boolean" | "datetime" | "date" | "json" | "uuid" | "enum";

export interface Column {
  id: string;
  name: string;
  type: ColType;
  primary: boolean;
  unique: boolean;
  nullable: boolean;
  autoIncrement: boolean;
  defaultValue: string;
  enumValues: string; // comma separated, for type=enum
  references: string; // "table.column" or ""
  onDelete: "CASCADE" | "SET NULL" | "RESTRICT" | "NO ACTION";
}

export interface Table {
  id: string;
  name: string;
  columns: Column[];
}

export const COL_TYPES: { value: ColType; label: string }[] = [
  { value: "id", label: "ID (auto)" },
  { value: "string", label: "String / VARCHAR" },
  { value: "text", label: "Text" },
  { value: "int", label: "Integer" },
  { value: "bigint", label: "BigInt" },
  { value: "float", label: "Float" },
  { value: "decimal", label: "Decimal (money)" },
  { value: "boolean", label: "Boolean" },
  { value: "datetime", label: "DateTime" },
  { value: "date", label: "Date" },
  { value: "json", label: "JSON" },
  { value: "uuid", label: "UUID" },
  { value: "enum", label: "Enum" },
];

let counter = 0;
export function uid(): string {
  counter += 1;
  return `id_${Date.now().toString(36)}_${counter}_${Math.random().toString(36).slice(2, 7)}`;
}

export function makeColumn(partial: Partial<Column> = {}): Column {
  return {
    id: uid(), name: "column_name", type: "string", primary: false,
    unique: false, nullable: false, autoIncrement: false, defaultValue: "",
    enumValues: "draft, published", references: "", onDelete: "CASCADE",
    ...partial,
  };
}

export function makeTable(name: string, columns: Column[]): Table {
  return { id: uid(), name, columns };
}

const idCol = () => makeColumn({ name: "id", type: "id", primary: true, autoIncrement: true });
const tsCols = () => [
  makeColumn({ name: "created_at", type: "datetime", defaultValue: "now()" }),
  makeColumn({ name: "updated_at", type: "datetime", defaultValue: "now()" }),
];

export interface Template { name: string; emoji: string; desc: string; build: () => Table[] }

export const TEMPLATES: Template[] = [
  {
    name: "Blog", emoji: "✍️", desc: "Users, posts, comments, tags",
    build: () => [
      makeTable("users", [idCol(),
        makeColumn({ name: "name", type: "string" }),
        makeColumn({ name: "email", type: "string", unique: true }),
        makeColumn({ name: "password_hash", type: "string" }),
        makeColumn({ name: "role", type: "enum", enumValues: "admin, author, reader", defaultValue: "reader" }),
        ...tsCols()]),
      makeTable("posts", [idCol(),
        makeColumn({ name: "author_id", type: "int", references: "users.id" }),
        makeColumn({ name: "title", type: "string" }),
        makeColumn({ name: "slug", type: "string", unique: true }),
        makeColumn({ name: "body", type: "text", nullable: true }),
        makeColumn({ name: "status", type: "enum", enumValues: "draft, published, archived", defaultValue: "draft" }),
        makeColumn({ name: "published_at", type: "datetime", nullable: true }),
        ...tsCols()]),
      makeTable("comments", [idCol(),
        makeColumn({ name: "post_id", type: "int", references: "posts.id" }),
        makeColumn({ name: "author_id", type: "int", references: "users.id" }),
        makeColumn({ name: "body", type: "text" }),
        makeColumn({ name: "is_approved", type: "boolean", defaultValue: "false" }),
        ...tsCols()]),
      makeTable("tags", [idCol(),
        makeColumn({ name: "name", type: "string", unique: true }),
        makeColumn({ name: "slug", type: "string", unique: true })]),
      makeTable("post_tags", [
        makeColumn({ name: "post_id", type: "int", primary: true, references: "posts.id" }),
        makeColumn({ name: "tag_id", type: "int", primary: true, references: "tags.id" })]),
    ],
  },
  {
    name: "E-commerce", emoji: "🛒", desc: "Customers, products, orders, items",
    build: () => [
      makeTable("customers", [idCol(),
        makeColumn({ name: "name", type: "string" }),
        makeColumn({ name: "email", type: "string", unique: true }),
        makeColumn({ name: "phone", type: "string", nullable: true }),
        ...tsCols()]),
      makeTable("products", [idCol(),
        makeColumn({ name: "name", type: "string" }),
        makeColumn({ name: "sku", type: "string", unique: true }),
        makeColumn({ name: "price", type: "decimal" }),
        makeColumn({ name: "stock", type: "int", defaultValue: "0" }),
        makeColumn({ name: "is_active", type: "boolean", defaultValue: "true" }),
        ...tsCols()]),
      makeTable("orders", [idCol(),
        makeColumn({ name: "customer_id", type: "int", references: "customers.id", onDelete: "RESTRICT" }),
        makeColumn({ name: "status", type: "enum", enumValues: "pending, paid, shipped, delivered, cancelled", defaultValue: "pending" }),
        makeColumn({ name: "total", type: "decimal" }),
        makeColumn({ name: "placed_at", type: "datetime", defaultValue: "now()" }),
        ...tsCols()]),
      makeTable("order_items", [idCol(),
        makeColumn({ name: "order_id", type: "int", references: "orders.id" }),
        makeColumn({ name: "product_id", type: "int", references: "products.id", onDelete: "RESTRICT" }),
        makeColumn({ name: "quantity", type: "int", defaultValue: "1" }),
        makeColumn({ name: "unit_price", type: "decimal" })]),
    ],
  },
  {
    name: "SaaS App", emoji: "☁️", desc: "Workspaces, members, subscriptions",
    build: () => [
      makeTable("users", [idCol(),
        makeColumn({ name: "email", type: "string", unique: true }),
        makeColumn({ name: "name", type: "string", nullable: true }),
        makeColumn({ name: "avatar_url", type: "string", nullable: true }),
        ...tsCols()]),
      makeTable("workspaces", [idCol(),
        makeColumn({ name: "name", type: "string" }),
        makeColumn({ name: "slug", type: "string", unique: true }),
        makeColumn({ name: "owner_id", type: "int", references: "users.id" }),
        ...tsCols()]),
      makeTable("workspace_members", [idCol(),
        makeColumn({ name: "workspace_id", type: "int", references: "workspaces.id" }),
        makeColumn({ name: "user_id", type: "int", references: "users.id" }),
        makeColumn({ name: "role", type: "enum", enumValues: "owner, admin, member, viewer", defaultValue: "member" }),
        ...tsCols()]),
      makeTable("subscriptions", [idCol(),
        makeColumn({ name: "workspace_id", type: "int", unique: true, references: "workspaces.id" }),
        makeColumn({ name: "plan", type: "enum", enumValues: "free, pro, team, enterprise", defaultValue: "free" }),
        makeColumn({ name: "status", type: "enum", enumValues: "active, past_due, cancelled", defaultValue: "active" }),
        makeColumn({ name: "current_period_end", type: "datetime", nullable: true }),
        ...tsCols()]),
    ],
  },
  {
    name: "Blank starter", emoji: "🌱", desc: "One users table to build on",
    build: () => [
      makeTable("users", [idCol(),
        makeColumn({ name: "name", type: "string" }),
        makeColumn({ name: "email", type: "string", unique: true }),
        ...tsCols()]),
    ],
  },
];

// ---------- validation ----------
export interface Issue { level: "error" | "warning"; message: string }

const IDENT = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
const RESERVED = new Set(["user", "order", "group", "select", "table", "where", "key", "index", "check", "primary", "references"]);

export function validate(tables: Table[]): Issue[] {
  const issues: Issue[] = [];
  if (tables.length === 0) issues.push({ level: "error", message: "Add at least one table." });
  const tableNames = new Map<string, number>();
  for (const t of tables) tableNames.set(t.name.toLowerCase(), (tableNames.get(t.name.toLowerCase()) ?? 0) + 1);

  for (const t of tables) {
    if (!IDENT.test(t.name)) issues.push({ level: "error", message: `Table "${t.name || "(empty)"}": name must start with a letter/underscore and contain only letters, numbers, underscores.` });
    if ((tableNames.get(t.name.toLowerCase()) ?? 0) > 1) issues.push({ level: "error", message: `Duplicate table name "${t.name}".` });
    if (RESERVED.has(t.name.toLowerCase())) issues.push({ level: "warning", message: `Table "${t.name}" is a reserved SQL word — it will be quoted, but renaming is safer.` });
    if (t.columns.length === 0) issues.push({ level: "error", message: `Table "${t.name}" has no columns.` });
    const pks = t.columns.filter((c) => c.primary);
    if (t.columns.length > 0 && pks.length === 0) issues.push({ level: "warning", message: `Table "${t.name}" has no primary key — every table should have one.` });

    const colNames = new Map<string, number>();
    for (const c of t.columns) colNames.set(c.name.toLowerCase(), (colNames.get(c.name.toLowerCase()) ?? 0) + 1);
    for (const c of t.columns) {
      if (!IDENT.test(c.name)) issues.push({ level: "error", message: `${t.name}.${c.name || "(empty)"}: invalid column name.` });
      if ((colNames.get(c.name.toLowerCase()) ?? 0) > 1) issues.push({ level: "error", message: `${t.name}: duplicate column "${c.name}".` });
      if (c.type === "enum" && enumList(c).length < 2) issues.push({ level: "error", message: `${t.name}.${c.name}: enum needs at least 2 values (comma separated).` });
      if (c.primary && c.nullable) issues.push({ level: "warning", message: `${t.name}.${c.name}: primary keys cannot be NULL — nullable will be ignored.` });
      if (c.references) {
        const [rt, rc] = c.references.split(".");
        const target = tables.find((x) => x.name === rt);
        if (!target) issues.push({ level: "error", message: `${t.name}.${c.name} references missing table "${rt}".` });
        else if (!target.columns.some((x) => x.name === rc)) issues.push({ level: "error", message: `${t.name}.${c.name} references missing column "${c.references}".` });
        else if (!target.columns.find((x) => x.name === rc)?.primary && !target.columns.find((x) => x.name === rc)?.unique)
          issues.push({ level: "warning", message: `${t.name}.${c.name} references ${c.references}, which is not a primary key or unique — most databases will reject this.` });
      }
      if (/password/i.test(c.name) && c.type === "string" && !/hash/i.test(c.name))
        issues.push({ level: "warning", message: `${t.name}.${c.name}: never store plain passwords — rename to password_hash and store a bcrypt/argon2 hash.` });
      if (/(price|amount|total|balance|cost)/i.test(c.name) && (c.type === "float" || c.type === "int"))
        issues.push({ level: "warning", message: `${t.name}.${c.name}: money in ${c.type} causes rounding bugs — use Decimal.` });
    }
  }
  return issues;
}

export function enumList(c: Column): string[] {
  return c.enumValues.split(",").map((s) => s.trim()).filter(Boolean);
}

// ---------- SQL generation ----------
export type Dialect = "postgres" | "mysql" | "sqlite";

function sqlType(c: Column, d: Dialect, tableName: string): string {
  switch (c.type) {
    case "id": return d === "postgres" ? "SERIAL" : d === "mysql" ? "INT" : "INTEGER";
    case "string": return d === "sqlite" ? "TEXT" : "VARCHAR(255)";
    case "text": return "TEXT";
    case "int": return d === "sqlite" ? "INTEGER" : "INT";
    case "bigint": return d === "postgres" ? "BIGINT" : d === "mysql" ? "BIGINT" : "INTEGER";
    case "float": return d === "postgres" ? "DOUBLE PRECISION" : d === "mysql" ? "DOUBLE" : "REAL";
    case "decimal": return d === "sqlite" ? "NUMERIC" : "DECIMAL(12,2)";
    case "boolean": return d === "postgres" ? "BOOLEAN" : d === "mysql" ? "TINYINT(1)" : "INTEGER";
    case "datetime": return d === "postgres" ? "TIMESTAMPTZ" : d === "mysql" ? "DATETIME" : "TEXT";
    case "date": return d === "sqlite" ? "TEXT" : "DATE";
    case "json": return d === "postgres" ? "JSONB" : d === "mysql" ? "JSON" : "TEXT";
    case "uuid": return d === "postgres" ? "UUID" : d === "mysql" ? "CHAR(36)" : "TEXT";
    case "enum": {
      const vals = enumList(c).map((v) => `'${v.replace(/'/g, "''")}'`).join(", ");
      if (d === "mysql") return `ENUM(${vals})`;
      if (d === "postgres") return `${tableName}_${c.name}_enum`;
      return `TEXT CHECK (${c.name} IN (${vals}))`;
    }
  }
}

function sqlDefault(c: Column, d: Dialect): string {
  const v = c.defaultValue.trim();
  if (!v) return "";
  if (v === "now()") return d === "postgres" ? " DEFAULT NOW()" : d === "mysql" ? " DEFAULT CURRENT_TIMESTAMP" : " DEFAULT CURRENT_TIMESTAMP";
  if (v === "true" || v === "false") {
    if (d === "postgres") return ` DEFAULT ${v.toUpperCase()}`;
    return ` DEFAULT ${v === "true" ? 1 : 0}`;
  }
  if (/^-?\d+(\.\d+)?$/.test(v)) return ` DEFAULT ${v}`;
  return ` DEFAULT '${v.replace(/'/g, "''")}'`;
}

const q = (name: string, d: Dialect) => (d === "mysql" ? `\`${name}\`` : `"${name}"`);

export function generateSQL(tables: Table[], d: Dialect): string {
  const lines: string[] = [
    `-- SchemaForge · ${d === "postgres" ? "PostgreSQL" : d === "mysql" ? "MySQL" : "SQLite"} schema`,
    `-- ${tables.length} table(s) · generated ${new Date().toISOString().slice(0, 10)}`,
    "",
  ];
  if (d === "sqlite") lines.push("PRAGMA foreign_keys = ON;", "");
  if (d === "postgres") {
    for (const t of tables) for (const c of t.columns) {
      if (c.type === "enum") {
        const vals = enumList(c).map((v) => `'${v.replace(/'/g, "''")}'`).join(", ");
        lines.push(`CREATE TYPE ${t.name}_${c.name}_enum AS ENUM (${vals});`);
      }
    }
    if (lines[lines.length - 1] !== "") lines.push("");
  }
  for (const t of tables) {
    const pks = t.columns.filter((c) => c.primary);
    const parts: string[] = [];
    for (const c of t.columns) {
      let line = `  ${q(c.name, d)} ${sqlType(c, d, t.name)}`;
      if (d === "mysql" && c.autoIncrement && (c.type === "id" || c.type === "int" || c.type === "bigint")) line += " AUTO_INCREMENT";
      if (d === "sqlite" && c.primary && pks.length === 1 && (c.type === "id" || c.type === "int")) line += c.autoIncrement ? " PRIMARY KEY AUTOINCREMENT" : " PRIMARY KEY";
      else if (pks.length === 1 && c.primary && d !== "sqlite") line += " PRIMARY KEY";
      if (!c.nullable && !c.primary) line += " NOT NULL";
      if (c.unique && !c.primary) line += " UNIQUE";
      line += sqlDefault(c, d);
      parts.push(line);
    }
    if (pks.length > 1) parts.push(`  PRIMARY KEY (${pks.map((c) => q(c.name, d)).join(", ")})`);
    for (const c of t.columns) {
      if (c.references) {
        const [rt, rc] = c.references.split(".");
        parts.push(`  FOREIGN KEY (${q(c.name, d)}) REFERENCES ${q(rt, d)}(${q(rc, d)}) ON DELETE ${c.onDelete}`);
      }
    }
    lines.push(`CREATE TABLE ${q(t.name, d)} (`, parts.join(",\n"), d === "mysql" ? ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;" : ");", "");
  }
  // helpful indexes on foreign keys (postgres/sqlite don't auto-index FKs)
  const idx: string[] = [];
  for (const t of tables) for (const c of t.columns) {
    if (c.references && !c.primary) idx.push(`CREATE INDEX idx_${t.name}_${c.name} ON ${q(t.name, d)}(${q(c.name, d)});`);
  }
  if (idx.length && d !== "mysql") lines.push("-- Indexes for foreign keys (faster joins & deletes)", ...idx, "");
  return lines.join("\n").trimEnd() + "\n";
}

// ---------- Prisma generation ----------
const pascal = (s: string) => s.split(/[_\s]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const camel = (s: string) => { const p = pascal(s); return p ? p[0].toLowerCase() + p.slice(1) : s; };
const singular = (s: string) => (s.endsWith("ies") ? s.slice(0, -3) + "y" : s.endsWith("ses") ? s.slice(0, -2) : s.endsWith("s") ? s.slice(0, -1) : s);

function prismaType(c: Column, tableName: string): string {
  switch (c.type) {
    case "id": case "int": return "Int";
    case "bigint": return "BigInt";
    case "string": case "text": case "uuid": return "String";
    case "float": return "Float";
    case "decimal": return "Decimal";
    case "boolean": return "Boolean";
    case "datetime": case "date": return "DateTime";
    case "json": return "Json";
    case "enum": return pascal(`${tableName}_${c.name}`);
  }
}

export function generatePrisma(tables: Table[], provider: string): string {
  const lines: string[] = [
    "// SchemaForge · Prisma schema",
    "generator client {",
    '  provider = "prisma-client-js"',
    "}",
    "",
    "datasource db {",
    `  provider = "${provider}"`,
    '  url      = env("DATABASE_URL")',
    "}",
    "",
  ];
  for (const t of tables) for (const c of t.columns) {
    if (c.type === "enum") {
      lines.push(`enum ${pascal(`${t.name}_${c.name}`)} {`);
      for (const v of enumList(c)) lines.push(`  ${v.replace(/[^a-zA-Z0-9_]/g, "_")}`);
      lines.push("}", "");
    }
  }
  for (const t of tables) {
    lines.push(`model ${pascal(singular(t.name))} {`);
    const pks = t.columns.filter((c) => c.primary);
    for (const c of t.columns) {
      const attrs: string[] = [];
      if (c.primary && pks.length === 1) attrs.push("@id");
      if (c.autoIncrement && (c.type === "id" || c.type === "int")) attrs.push("@default(autoincrement())");
      else if (c.type === "uuid" && c.primary) attrs.push("@default(uuid())");
      if (c.unique && !c.primary) attrs.push("@unique");
      const dv = c.defaultValue.trim();
      if (dv && !c.autoIncrement) {
        if (dv === "now()") attrs.push(c.name === "updated_at" ? "@updatedAt" : "@default(now())");
        else if (c.type === "enum") attrs.push(`@default(${dv.replace(/[^a-zA-Z0-9_]/g, "_")})`);
        else if (dv === "true" || dv === "false" || /^-?\d+(\.\d+)?$/.test(dv)) attrs.push(`@default(${dv})`);
        else attrs.push(`@default("${dv.replace(/"/g, '\\"')}")`);
      }
      if (c.name !== camel(c.name)) attrs.push(`@map("${c.name}")`);
      const opt = c.nullable && !c.primary ? "?" : "";
      lines.push(`  ${camel(c.name)} ${prismaType(c, t.name)}${opt}${attrs.length ? " " + attrs.join(" ") : ""}`);
    }
    // relations
    for (const c of t.columns) {
      if (c.references) {
        const [rt, rc] = c.references.split(".");
        const relName = camel(singular(rt));
        const onDelete = c.onDelete === "SET NULL" ? "SetNull" : c.onDelete === "RESTRICT" ? "Restrict" : c.onDelete === "NO ACTION" ? "NoAction" : "Cascade";
        lines.push(`  ${relName} ${pascal(singular(rt))}${c.nullable ? "?" : ""} @relation(fields: [${camel(c.name)}], references: [${camel(rc)}], onDelete: ${onDelete})`);
      }
    }
    for (const other of tables) {
      if (other === t) continue;
      for (const c of other.columns) {
        if (c.references?.split(".")[0] === t.name) {
          const list = c.unique || c.primary ? "" : "[]";
          lines.push(`  ${camel(other.name)} ${pascal(singular(other.name))}${list ? "[]" : "?"}`);
        }
      }
    }
    if (pks.length > 1) lines.push(`  @@id([${pks.map((c) => camel(c.name)).join(", ")}])`);
    lines.push(`  @@map("${t.name}")`, "}", "");
  }
  return lines.join("\n").trimEnd() + "\n";
}

// ---------- TypeScript generation ----------
function tsType(c: Column): string {
  switch (c.type) {
    case "id": case "int": case "bigint": case "float": case "decimal": return "number";
    case "boolean": return "boolean";
    case "json": return "Record<string, unknown>";
    case "enum": return enumList(c).map((v) => `'${v}'`).join(" | ") || "string";
    default: return "string";
  }
}

export function generateTS(tables: Table[]): string {
  const lines = ["// SchemaForge · TypeScript interfaces", ""];
  for (const t of tables) {
    lines.push(`export interface ${pascal(singular(t.name))} {`);
    for (const c of t.columns) {
      const comment = c.references ? ` // → ${c.references}` : c.primary ? " // primary key" : "";
      lines.push(`  ${camel(c.name)}${c.nullable && !c.primary ? "?" : ""}: ${tsType(c)}${c.nullable && !c.primary ? " | null" : ""};${comment}`);
    }
    lines.push("}", "");
  }
  return lines.join("\n").trimEnd() + "\n";
}

export function stats(tables: Table[]) {
  return {
    tables: tables.length,
    columns: tables.reduce((n, t) => n + t.columns.length, 0),
    relations: tables.reduce((n, t) => n + t.columns.filter((c) => c.references).length, 0),
    enums: tables.reduce((n, t) => n + t.columns.filter((c) => c.type === "enum").length, 0),
  };
}
