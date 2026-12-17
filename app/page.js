"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const NAMES = ["arya","janvi","vrunda","dharmi","ankit","shlok","vikrant","allayna","rudransh"];
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : "?";
async function send(body) {
  const r = await fetch("/api", { method: "POST", body: JSON.stringify(body) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error);
}

export default function Home() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => fetch("/api", { cache: "no-store" })
    .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error); setData(d); })
    .catch(e => setError(e.message)), []);
  useEffect(() => { load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, [load]);
  const act = async body => {
    try { setError(""); await send(body); await load(); return true; }
    catch (e) { setError(e.message); return false; }
  };
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      {Array.from({ length: 30 }, (_, i) => (
        <span key={i} aria-hidden className="snow" style={{ left: (i * 37) % 100 + "%", animationDuration: 8 + i % 7 + "s", animationDelay: -i + "s" }}>&#10052;</span>
      ))}
      <header className="mb-8 text-center">
        <h1 className="text-5xl sm:text-7xl">Secret Santa Post</h1>
        <p className="hand mt-3 text-amber-200">No money. No paper. Just what you really want to say.</p>
      </header>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-600 p-3 text-center">{error}</p>}
      {!data ? <p className="text-center">Opening the post office...</p>
        : !data.role ? <Door act={act} />
        : <>
            {data.unlocked && <Letters letters={data.letters} />}
            {data.role === "admin" ? <Admin data={data} act={act} />
              : <><p className="mb-4 text-center">Your secret code: <b className="text-2xl tracking-widest text-amber-300">{data.code}</b><br />Save it. It is the only way back to your letter.</p>
                  {!data.unlocked && <Writer key={data.code} mine={data.mine} act={act} />}</>}
            <button className="btn ghost mx-auto mt-8 block" onClick={() => act({ do: "logout" })}>Log out</button>
          </>}
    </main>
  );
}

function Door({ act }) {
  const [view, setView] = useState("ask");
  const [f, setF] = useState({ email: "", password: "", code: "", make: "" });
  const codeBox = (k, label) => (
    <input className="field text-center tracking-widest" maxLength={7} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={label} placeholder={label} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase() })} />
  );
  const input = (k, label, type = "text") => (
    <input className="field" type={type} aria-label={label} placeholder={label} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />
  );
  return (
    <div className="mail mx-auto max-w-md"><div className="paper space-y-3 text-center">
      {view === "ask" && <>
        <h2 className="text-2xl">Are you the admin?</h2>
        <button className="btn w-full" onClick={() => setView("user")}>No, I have a letter to write</button>
        <button className="btn ghost w-full" onClick={() => setView("admin")}>Yes, I am the admin</button>
      </>}
      {view === "user" && <>
        <h2 className="text-2xl">New here? Make your code</h2>
        <p className="text-sm">7 letters and numbers. Keep it secret and do not use a name.</p>
        {codeBox("make", "Make your code")}
        <button className="btn w-full" disabled={f.make.length !== 7} onClick={() => act({ do: "register", code: f.make })}>Create my code</button>
        <h2 className="pt-4 text-2xl">Been here before?</h2>
        {codeBox("code", "Enter your code")}
        <button className="btn ghost w-full" disabled={f.code.length !== 7} onClick={() => act({ do: "code", code: f.code })}>Open my letter</button>
      </>}
      {view === "admin" && <>
        {input("email", "Email", "email")}{input("password", "Password", "password")}
        <button className="btn w-full" onClick={() => act({ do: "admin", ...f })}>Sign in</button>
      </>}
      {view !== "ask" && <button className="underline" onClick={() => setView("ask")}>Back</button>}
    </div></div>
  );
}

function Writer({ mine, act }) {
  const [to, setTo] = useState(mine.recipient || "");
  const [body, setBody] = useState(mine.body || "");
  const [status, setStatus] = useState("Saves by itself while you type");
  const timer = useRef(null);
  const sent = mine.published;
  const valid = NAMES.includes(to.trim().toLowerCase());
  const save = async (recipient, text) => {
    try { await send({ do: "draft", recipient, body: text }); setStatus("Draft saved"); }
    catch { setStatus("Not saved yet. Check your internet and press Save draft."); }
  };
  const change = (recipient, text) => {
    setTo(recipient); setBody(text); setStatus("Saving...");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(recipient, text), 1000);
  };
  return (
    <div className="mail"><div className="paper space-y-3">
      <label className="block font-bold">Whom do you want to write to?
        <input className="field mt-1" list="names" disabled={sent} value={to} placeholder="Type their name" onChange={e => change(e.target.value, body)} />
      </label>
      <datalist id="names">{NAMES.map(n => <option key={n} value={cap(n)} />)}</datalist>
      {to && !valid && <p className="text-red-700">Use a name from our class list.</p>}
      <textarea className="hand ruled w-full resize-none outline-offset-4" rows={10} maxLength={5000} disabled={sent} aria-label="Your letter" placeholder="Dear you..." value={body} onChange={e => change(to, e.target.value)} />
      {sent ? <>
        <p className="font-bold text-green-700">Published. It stays sealed until the big unlock.</p>
        <button className="btn ghost" onClick={() => act({ do: "unpublish" })}>Edit again</button>
      </> : <>
        <p className="text-sm">{status}. Not sent until you press Publish.</p>
        <div className="flex flex-wrap gap-3">
          <button className="btn ghost" onClick={() => { clearTimeout(timer.current); save(to, body); }}>Save draft</button>
          <button className="btn" disabled={!valid || !body.trim()} onClick={() => { clearTimeout(timer.current); act({ do: "publish", recipient: to, body }); }}>Publish letter</button>
        </div>
      </>}
    </div></div>
  );
}

function Admin({ data, act }) {
  const [picked, setPicked] = useState(null);
  const { queue, devices, drafts, unlocked } = data;
  const place = (id, slot) => { if (id) act({ do: "slot", id, slot }); setPicked(null); };
  const chip = l => (
    <button key={l.id} draggable onDragStart={e => e.dataTransfer.setData("text", l.id)}
      onClick={e => { e.stopPropagation(); setPicked(l.id); }}
      className={"btn text-sm " + (picked === l.id ? "ring-4 ring-white" : "")}>Letter to {cap(l.recipient)}</button>
  );
  const zone = slot => ({ onDragOver: e => e.preventDefault(), onDrop: e => place(e.dataTransfer.getData("text"), slot), onClick: () => picked && place(picked, slot) });
  const counts = devices.reduce((a, d) => ({ ...a, [d]: (a[d] || 0) + 1 }), {});
  return (
    <section className="space-y-6">
      <p>{queue.length} published, {drafts} unpublished drafts. Drag a letter to a number (on a phone, tap the letter, then the number).</p>
      <div {...zone(null)} className="flex min-h-20 flex-wrap gap-2 rounded-2xl border-2 border-dashed border-white/40 p-3">{queue.filter(l => !l.slot).map(chip)}</div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {NAMES.map((_, i) => (
          <div key={i} {...zone(i + 1)} className="min-h-28 rounded-2xl bg-white/10 p-3">
            <h2 className="mb-2 text-3xl text-amber-300">{i + 1}</h2>
            {queue.filter(l => l.slot === i + 1).map(chip)}
          </div>
        ))}
      </div>
      <button className="btn w-full text-xl" onClick={() => act({ do: "unlock", value: !unlocked })}>{unlocked ? "Lock the letters again" : "Unlock all letters for everyone"}</button>
      <div>
        <h2 className="text-2xl">Devices used</h2>
        {Object.entries(counts).map(([d, n]) => <p key={d}>{d}: {n} login{n > 1 ? "s" : ""}</p>)}
      </div>
    </section>
  );
}

function Letters({ letters }) {
  const [name, setName] = useState("");
  return (
    <section className="mb-10 space-y-6">
      <h2 className="text-center text-3xl">The letters are open!</h2>
      <select className="field" aria-label="Show letters for" value={name} onChange={e => setName(e.target.value)}>
        <option value="">Everyone</option>
        {NAMES.map(n => <option key={n} value={n}>{cap(n)}</option>)}
      </select>
      {letters.filter(l => !name || l.recipient === name).map(l => (
        <article key={l.id} className="mail open"><div className="paper">
          <p className="font-bold">{l.slot ? "Number " + l.slot + ", " : ""}to {cap(l.recipient)}</p>
          <p className="hand whitespace-pre-wrap break-words">{l.body}</p>
        </div></article>
      ))}
    </section>
  );
}