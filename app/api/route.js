import { createClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import crypto from "crypto";

const NAMES = ["arya","janvi","vrunda","dharmi","ankit","shlok","vikrant","allayna","rudransh","sahil","anuj","neha","gulrez miss","varsha miss"];
const db = () => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) throw new Error("Supabase keys are missing.");
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
};
const sign = v => crypto.createHmac("sha256", process.env.SESSION_SECRET).update(v).digest("hex");
const json = (d, s = 200) => Response.json(d, { status: s });
const ok = r => { if (r.error) throw r.error; return r.data; };
const safe = fn => async req => {
  try { return await fn(req); }
  catch (e) { console.error(e); return json({ error: "Server problem: " + e.message }, 500); }
};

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
const isOpen = async d => ok(await d.from("settings").select().eq("id", 1).single()).unlocked;

export const GET = safe(async () => {
  const me = await who();
  if (!me) return json({ role: null });
  const d = db();
  const unlocked = await isOpen(d);
  const preview = me === "admin" && Date.now() < Date.parse("2026-12-20T00:00:00Z");
  const letters = unlocked || preview ? ok(await d.from("letters").select(preview ? "id,code,recipient,body" : "id,recipient,body").eq("published", true).order("id")) : [];
  if (me === "admin") {
    const all = ok(await d.from("letters").select("recipient,published,body").order("id"));
    return json({ role: "admin", unlocked, preview: preview && !unlocked, letters,
      toWhom: all.filter(x => x.published).map(x => x.recipient),
      drafts: all.filter(x => !x.published && x.body.replace(/^~\d~/, "").trim()).length,
      devices: ok(await d.from("devices").select("device")).map(x => x.device) });
  }
  const code = me.slice(2);
  if (!ok(await d.from("writers").select("code").eq("code", code).maybeSingle())) return json({ role: null });
  const mine = ok(await d.from("letters").select("n,recipient,body,published").eq("code", code));
  return json({ role: "user", code, unlocked, letters, mine });
});

export const POST = safe(async req => {
  const b = await req.json();
  const d = db();
  if (b.do === "register") {
    const code = String(b.code || "").trim().toUpperCase();
    if (!/^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9]{7}$/.test(code)) return json({ error: "Use exactly 7 characters, with at least one letter and one number." }, 400);
    if (NAMES.some(n => code.includes(n.split(" ")[0].toUpperCase()))) return json({ error: "Do not put a classmate's or teacher's name in your code." }, 400);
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
    const row = ok(await d.from("writers").select("code").eq("code", typed).maybeSingle());
    if (!row) return json({ error: "No letter has that code. Check the 7 characters." }, 404);
    await login("u:" + row.code); await logDevice(); return json({});
  }
  if (b.do === "logout") { (await cookies()).delete("s"); return json({}); }

  const me = await who();
  if (!me) return json({ error: "Please log in again." }, 401);
  if (me === "admin") {
    if (b.do === "unlock") ok(await d.from("settings").update({ unlocked: !!b.value }).eq("id", 1));
    return json({});
  }
  if (await isOpen(d)) return json({ error: "Letters are open now, so writing is closed." }, 403);
  const code = me.slice(2);
  const n = Number(b.n);
  if (![1, 2, 3].includes(n)) return json({ error: "You can write only 3 letters." }, 400);
  if (b.do === "unpublish") {
    ok(await d.from("letters").update({ published: false }).eq("code", code).eq("n", n));
    return json({});
  }
  const recipient = String(b.recipient || "") || null;
  const body = String(b.body || "").slice(0, 5000);
  const publish = b.do === "publish";
  if (recipient && !NAMES.includes(recipient)) return json({ error: "That name is not in our list." }, 400);
  if (publish && (!recipient || !body.replace(/^~\d~/, "").trim())) return json({ error: "Choose a name and write something first." }, 400);
  const old = ok(await d.from("letters").select("published").eq("code", code).eq("n", n).maybeSingle());
  if (old?.published && !publish) return json({});
  const r = await d.from("letters").upsert({ code, n, recipient, body, published: publish }, { onConflict: "code,n" });
  if (r.error?.code === "23505") return json({ error: "You already have a letter for that person." }, 409);
  ok(r);
  return json({});
});