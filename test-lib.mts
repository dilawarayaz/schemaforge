import { TEMPLATES, generatePrisma, generateSQL, generateTS, makeColumn, makeTable, stats, validate } from "./lib/schema.ts";

let fail = 0;
const check = (name: string, cond: boolean) => { console.log(cond ? "PASS" : "FAIL", name); if (!cond) fail++; };

const blog = TEMPLATES[0].build();
check("blog has 5 tables", blog.length === 5);
check("blog validates clean (no errors)", validate(blog).filter(i => i.level === "error").length === 0);

const pg = generateSQL(blog, "postgres");
check("pg creates enum type", pg.includes("CREATE TYPE users_role_enum AS ENUM ('admin', 'author', 'reader');"));
check("pg FK cascade", pg.includes('FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE'));
check("pg composite PK", pg.includes('PRIMARY KEY ("post_id", "tag_id")'));
check("pg FK index", pg.includes("CREATE INDEX idx_posts_author_id"));
check("pg serial id", pg.includes('"id" SERIAL PRIMARY KEY'));
check("pg default now", pg.includes("DEFAULT NOW()"));
check("pg enum default quoted", pg.includes("DEFAULT 'reader'"));

const my = generateSQL(TEMPLATES[1].build(), "mysql");
check("mysql auto_increment", my.includes("AUTO_INCREMENT"));
check("mysql enum inline", my.includes("ENUM('pending', 'paid', 'shipped', 'delivered', 'cancelled')"));
check("mysql restrict FK", my.includes("ON DELETE RESTRICT"));
check("mysql decimal money", my.includes("DECIMAL(12,2)"));
check("mysql engine", my.includes("ENGINE=InnoDB"));

const lite = generateSQL(TEMPLATES[3].build(), "sqlite");
check("sqlite pragma", lite.includes("PRAGMA foreign_keys = ON;"));
check("sqlite autoincrement", lite.includes("INTEGER PRIMARY KEY AUTOINCREMENT"));

const prisma = generatePrisma(blog, "postgresql");
check("prisma model User", prisma.includes("model User {"));
check("prisma relation", prisma.includes("@relation(fields: [authorId], references: [id], onDelete: Cascade)"));
check("prisma back-relation list", prisma.includes("posts Post[]"));
check("prisma enum", prisma.includes("enum UsersRole {"));
check("prisma map", prisma.includes('@@map("users")'));
check("prisma composite id", prisma.includes("@@id([postId, tagId])"));
check("prisma updatedAt", prisma.includes("@updatedAt"));

const ts = generateTS(blog);
check("ts interface Post", ts.includes("export interface Post {"));
check("ts enum union", ts.includes("'draft' | 'published' | 'archived'"));
check("ts nullable", ts.includes("body?: string | null;"));

const bad = [makeTable("order", [makeColumn({ name: "password", type: "string" }),
  makeColumn({ name: "price", type: "float" }),
  makeColumn({ name: "owner_id", type: "int", references: "ghost.id" })]),
  makeTable("order", [])];
const issues = validate(bad);
check("dup table error", issues.some(i => i.level === "error" && i.message.includes("Duplicate table")));
check("missing ref error", issues.some(i => i.message.includes("missing table")));
check("password warning", issues.some(i => i.message.includes("password_hash")));
check("money float warning", issues.some(i => i.message.includes("Decimal")));
check("reserved warning", issues.some(i => i.message.includes("reserved")));
check("no PK warning", issues.some(i => i.message.includes("no primary key")));

const s = stats(blog);
check("stats relations", s.relations === 5);
check("stats tables", s.tables === 5);

console.log(fail === 0 ? "ALL PASS" : `${fail} FAILURES`);
process.exit(fail ? 1 : 0);
