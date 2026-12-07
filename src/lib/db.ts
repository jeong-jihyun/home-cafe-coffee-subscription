import "server-only";
import { neon } from "@neondatabase/serverless";

// Vercel의 Neon 연결이 넣어 주는 DATABASE_URL을 쓴다. 로컬 시험(localhost)은 pg로 접속.
const url = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
export const hasDb = () => !!url();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
let localPool: { query: (t: string, p: unknown[]) => Promise<{ rows: Row[] }> } | null = null;

async function run(text: string, params: unknown[]): Promise<Row[]> {
  const u = url();
  if (!u) throw new Error("DB가 아직 연결되지 않았어요");
  if (/localhost|127\.0\.0\.1/.test(u)) {
    if (!localPool) { const { Pool } = await import("pg"); localPool = new Pool({ connectionString: u }); }
    return (await localPool.query(text, params)).rows;
  }
  return (await neon(u).query(text, params)) as Row[];
}

const SCHEMA = [
  `create table if not exists users (
     id serial primary key, provider text not null, provider_id text not null,
     name text, email text, image text, created_at timestamptz default now(), unique (provider, provider_id))`,
  `create table if not exists profiles (user_id int primary key references users(id) on delete cascade, data jsonb not null, updated_at timestamptz default now())`,
  `create table if not exists addresses (
     user_id int primary key references users(id) on delete cascade, name text not null, phone text not null,
     zipcode text not null, addr1 text not null, addr2 text not null default '', consent_at timestamptz not null, updated_at timestamptz default now())`,
  `create table if not exists subscriptions (
     id serial primary key, user_id int not null references users(id) on delete cascade,
     type text not null, bean_ids text[] not null default '{}', grams int not null, grind text not null, cycle text not null,
     next_date date not null, status text not null default 'active', pause_until date,
     created_at timestamptz default now(), updated_at timestamptz default now())`,
  `create index if not exists subscriptions_user on subscriptions(user_id)`,
  `alter table subscriptions add column if not exists collection text`,
  `alter table subscriptions add column if not exists deliveries int not null default 0`,
  `alter table subscriptions add column if not exists next_free boolean not null default false`,
  `create table if not exists subscription_events (
     id serial primary key, subscription_id int not null references subscriptions(id) on delete cascade,
     event_type text not null, before_json jsonb, after_json jsonb, created_at timestamptz default now())`,
  `create table if not exists beans (
     id text primary key, name text not null, origin text not null default '', region text not null default '', process text not null default '',
     roaster text not null default '', notes text[] not null default '{}', description text not null default '', roasted date not null,
     acidity int not null, body int not null, bitter int not null, methods text[] not null default '{}', stock_g int not null default 0,
     price_per_200g int not null, decaf boolean not null default false, active boolean not null default true, updated_at timestamptz default now())`,
  `create table if not exists ratings (
     user_id int not null references users(id) on delete cascade, bean_id text not null, score int not null check (score between 1 and 5),
     note text not null default '', created_at timestamptz default now(), primary key (user_id, bean_id))`,
  `create table if not exists payment_methods (
     user_id int primary key references users(id) on delete cascade, provider text not null, label text not null, billing_key text not null, created_at timestamptz default now())`,
  `create table if not exists payments (
     id serial primary key, subscription_id int not null references subscriptions(id) on delete cascade, user_id int not null references users(id) on delete cascade,
     round int not null, amount int not null, status text not null, provider text not null, tx_id text, message text not null default '',
     created_at timestamptz default now(), updated_at timestamptz default now(), unique (subscription_id, round))`,
  `create table if not exists shipments (
     id serial primary key, subscription_id int not null references subscriptions(id) on delete cascade, round int not null,
     carrier text not null, tracking_no text not null, shipped_at timestamptz not null default now(), unique (subscription_id, round))`,
];
let ready: Promise<void> | null = null;
function ensure() {
  if (!ready) ready = (async () => { for (const s of SCHEMA) await run(s, []); })().catch((e) => { ready = null; throw e; });
  return ready;
}

export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  await ensure();
  return (await run(text, params)) as T[];
}
