import { promises as fs } from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

export type Coll = "users" | "departments" | "staff" | "cycles" | "appraisals" | "templates" | "settings";
export const uid = () => crypto.randomUUID();

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const usingSupabase = !!(SB_URL && SB_KEY);

/* ---------- Supabase backend (online / Vercel) ---------- */
const sb = () => createClient(SB_URL!, SB_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

const supa = {
  async list<T>(c: Coll): Promise<T[]> {
    const out: T[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb().from("records").select("data").eq("coll", c).range(from, from + 999);
      if (error) throw new Error("Database error: " + error.message);
      out.push(...(data ?? []).map((r) => r.data as T));
      if (!data || data.length < 1000) break;
    }
    return out;
  },
  async get<T>(c: Coll, id: string): Promise<T | null> {
    const { data, error } = await sb().from("records").select("data").eq("coll", c).eq("id", id).maybeSingle();
    if (error) throw new Error("Database error: " + error.message);
    return (data?.data as T) ?? null;
  },
  async put(c: Coll, id: string, d: unknown) {
    const { error } = await sb().from("records").upsert({ coll: c, id, data: d });
    if (error) throw new Error("Database error: " + error.message);
  },
  async del(c: Coll, id: string) {
    await sb().from("records").delete().eq("coll", c).eq("id", id);
  },
};

/* ---------- Local file backend (npm run dev / npm start) ---------- */
const FILE = path.join(process.cwd(), "data", "db.json");
type Dump = Record<Coll, Record<string, unknown>>;
let cache: Dump | null = null;
let chain: Promise<unknown> = Promise.resolve();

async function load(): Promise<Dump> {
  if (cache) return cache;
  try { cache = JSON.parse(await fs.readFile(FILE, "utf8")); cache!.templates ??= {}; cache!.settings ??= {}; }
  catch { cache = { users: {}, departments: {}, staff: {}, cycles: {}, appraisals: {}, templates: {}, settings: {} }; }
  return cache!;
}
async function flush() {
  chain = chain.then(async () => {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE + ".tmp", JSON.stringify(cache, null, 1));
    await fs.rename(FILE + ".tmp", FILE);
  });
  await chain;
}
const file = {
  async list<T>(c: Coll) { return Object.values((await load())[c]) as T[]; },
  async get<T>(c: Coll, id: string) { return (((await load())[c][id]) as T) ?? null; },
  async put(c: Coll, id: string, d: unknown) { (await load())[c][id] = d; await flush(); },
  async del(c: Coll, id: string) { delete (await load())[c][id]; await flush(); },
};

function backend() {
  if (!usingSupabase && process.env.VERCEL)
    throw new Error("Database not connected. In Vercel add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see README).");
  return usingSupabase ? supa : file;
}

export const list = <T,>(c: Coll) => backend().list<T>(c);
export const get = <T,>(c: Coll, id: string) => backend().get<T>(c, id);
export const put = (c: Coll, id: string, d: unknown) => backend().put(c, id, d);
export const del = (c: Coll, id: string) => backend().del(c, id);
