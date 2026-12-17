import { createClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import crypto from "crypto";

const NAMES = ["arya","janvi","vrunda","dharmi","ankit","shlok","vikrant","allayna","rudransh"];
const db = () => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) throw new Error("Supabase keys are missing. Run supabase.ps1 (on Vercel, add the environment variables).");
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
};
const sign = v => crypto.createHmac("sha256", process.env.SESSION_SECRET).update(v).digest("hex");
const json = (d, s = 200) => Response.json(d, { status: s });
const ok = r => { if (r.error) throw r.error; return r.data; };

async function who() {
  const [v, s] = ((await cookies()).get("s")?.value || "").split(".");
  return v && s === sign(v) ? v : null;
}
async function login(v) {
  (await cookies()).set("s", v + "." + sign(v), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 60, path: "/" });
}
// Stored on its own, never linked to a code or a letter.
async function logDevice() {
  const a = (await headers()).get("user-agent") || "";
  const os = /iPhone/.test(a) ? "iPhone" : /iPad/.test(a) ? "iPad" : /Android/.test(a) ? "Android" : /Windows/.test(a) ? "Windows PC" : /Mac/.test(a) ? "Mac" : "Other device";
  const br = /Edg/.test(a) ? "Edge" : /Chrome|CriOS/.test(a) ? "Chrome" : /Firefox/.test(a) ? "Firefox" : /Safari/.test(a) ? "Safari" : "browser";
  ok(await db().from("devices").insert({ device: os + ", " + br }));
}

const safe = fn => async req => {
  try { return await fn(req); }
  catch (e) { console.error(e); return json({ error: "Server problem: " + e.message }, 500); }
};
export const GET = safe(async () => {
  const me = await who();
  if (!me) return json({ role: null });
  const d = db();
  const unlocked = ok(await d.from("settings").select().eq("id", 1).single()).unlocked;
  const letters = unlocked ? ok(await d.from("writers").select("id,recipient,body,slot").eq("published", true).order("slot")) : [];
  if (me === "admin") {
    const all = ok(await d.from("writers").select("id,recipient,slot,published,body").order("id"));
    return json({ role: "admin", unlocked, letters,
      queue: all.filter(x => x.published).map(({ id, recipient, slot }) => ({ id, recipient, slot })),
      drafts: all.filter(x => !x.published && x.body).length,
      devices: ok(await d.from("devices").select("device")).map(x => x.device) });
  }
  const mine = ok(await d.from("writers").select("recipient,body,published").eq("code", me.slice(2)).maybeSingle());
  if (!mine) return json({ role: null });
  return json({ role: "user", code: me.slice(2), unlocked, letters, mine });
});

export const POST = safe(async req => {
  const b = await req.json();
  const d = db();
  if (b.do === "register") {
    const code = String(b.code || "").trim().toUpperCase();
    if (!/^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9]{7}$/.test(code)) return json({ error: "Use exactly 7 characters, with at least one letter and one number." }, 400);
    if (NAMES.some(n => code.includes(n.toUpperCase()))) return json({ error: "Do not put a classmate's name in your code." }, 400);
    const r = await d.from("writers").insert({ code });
    if (r.error?.code === "23505") return json({ error: "That code is not available. Try another." }, 409);
    ok(r);
    await login("u:" + code); await logDevice(); return json({});
  }
  if (b.do === "code" || b.do === "admin") {
    await new Promise(r => setTimeout(r, 800));
    if (b.do === "admin") {
      if (String(b.email).trim().toLowerCase() !== process.env.ADMIN_EMAIL || b.password !== process.env.ADMIN_PASSWORD)
        return json({ error: "Wrong email or password." }, 401);
      await login("admin"); return json({});
    }
    const typed = String(b.code || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{7}$/.test(typed)) return json({ error: "A code is exactly 7 letters or numbers." }, 400);
    const row = ok(await d.from("writers").select("code").eq("code", typed).maybeSingle());
    if (!row) return json({ error: "No letter has that code. Check the 7 characters." }, 404);
    await login("u:" + row.code); await logDevice(); return json({});
  }
  if (b.do === "logout") { (await cookies()).delete("s"); return json({}); }

  const me = await who();
  if (!me) return json({ error: "Please log in again." }, 401);
  const unlocked = ok(await d.from("settings").select().eq("id", 1).single()).unlocked;
  if (me === "admin") {
    if (b.do === "slot") {
      if (b.slot) ok(await d.from("writers").update({ slot: null }).eq("slot", b.slot));
      ok(await d.from("writers").update({ slot: b.slot }).eq("id", b.id));
    }
    if (b.do === "unlock") ok(await d.from("settings").update({ unlocked: !!b.value }).eq("id", 1));
    return json({});
  }
  if (unlocked) return json({ error: "Letters are open now, so writing is closed." }, 403);
  const code = me.slice(2);
  const recipient = String(b.recipient || "").trim().toLowerCase();
  const body = String(b.body || "").slice(0, 5000);
  if (b.do === "draft") ok(await d.from("writers").update({ recipient, body }).eq("code", code).eq("published", false));
  if (b.do === "publish") {
    if (!NAMES.includes(recipient)) return json({ error: "That name is not in our class list." }, 400);
    if (!body.trim()) return json({ error: "Your letter is empty." }, 400);
    ok(await d.from("writers").update({ recipient, body, published: true }).eq("code", code));
  }
  if (b.do === "unpublish") ok(await d.from("writers").update({ published: false, slot: null }).eq("code", code));
  return json({});
});