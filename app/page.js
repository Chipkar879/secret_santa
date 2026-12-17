"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const NAMES = ["arya","janvi","vrunda","dharmi","ankit","shlok","vikrant","allayna","rudransh"];
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : "";
const LANGS = ["English", "हिन्दी", "मराठी", "ગુજરાતી"];
const T = {
  tag: ["No money. No paper. Only what you truly feel.", "न पैसे, न कागज़। बस दिल की बात।", "ना पैसे, ना कागद. फक्त मनातलं.", "ના પૈસા, ના કાગળ. બસ દિલની વાત."],
  isAdmin: ["Are you the admin?", "क्या आप एडमिन हैं?", "तुम्ही ॲडमिन आहात का?", "શું તમે એડમિન છો?"],
  no: ["No, I have a letter to write", "नहीं, मुझे पत्र लिखना है", "नाही, मला पत्र लिहायचं आहे", "ના, મારે પત્ર લખવો છે"],
  yes: ["Yes, I am the admin", "हाँ, मैं एडमिन हूँ", "हो, मी ॲडमिन आहे", "હા, હું એડમિન છું"],
  make: ["New here? Make your code", "नए हैं? अपना कोड बनाइए", "नवीन आहात? तुमचा कोड बनवा", "નવા છો? તમારો કોડ બનાવો"],
  hint: ["7 letters and numbers. Keep it secret.", "7 अक्षर और अंक (अंग्रेज़ी)। इसे गुप्त रखें।", "7 इंग्रजी अक्षरे व अंक. गुप्त ठेवा.", "7 અંગ્રેજી અક્ષર અને અંક. ગુપ્ત રાખો."],
  create: ["Create my code", "मेरा कोड बनाएँ", "माझा कोड बनवा", "મારો કોડ બનાવો"],
  again: ["Been here before?", "पहले आ चुके हैं?", "आधी आला होता?", "પહેલાં આવ્યા છો?"],
  open: ["Open my letter", "मेरा पत्र खोलें", "माझं पत्र उघडा", "મારો પત્ર ખોલો"],
  back: ["Back", "वापस", "मागे", "પાછા"],
  code: ["Your secret code", "आपका गुप्त कोड", "तुमचा गुप्त कोड", "તમારો ગુપ્ત કોડ"],
  to: ["Whom are you writing to?", "आप किसे लिख रहे हैं?", "तुम्ही कोणाला लिहिता?", "તમે કોને લખો છો?"],
  font: ["Handwriting", "लिखावट", "हस्ताक्षर", "અક્ષર શૈલી"],
  dear: ["Dear", "प्रिय", "प्रिय", "પ્રિય"],
  write: ["Write what you have always wanted to say...", "जो कहना चाहते थे, लिखिए...", "जे सांगायचं होतं ते लिहा...", "જે કહેવું હતું તે લખો..."],
  sign: ["Your Secret Santa", "आपका सीक्रेट सांता", "तुमचा सीक्रेट सांता", "તમારો સિક્રેટ સાન્ટા"],
  save: ["Save draft", "ड्राफ्ट सहेजें", "मसुदा जतन करा", "ડ્રાફ્ટ સાચવો"],
  send: ["Publish letter", "पत्र भेजें", "पत्र पाठवा", "પત્ર મોકલો"],
  sealed: ["Sealed until the big unlock.", "अनलॉक होने तक बंद है।", "अनलॉक होईपर्यंत बंद आहे.", "અનલોક સુધી બંધ છે."],
  edit: ["Edit again", "फिर से बदलें", "पुन्हा बदला", "ફરી બદલો"],
  saved: ["Draft saved", "ड्राफ्ट सहेजा गया", "मसुदा जतन झाला", "ડ્રાફ્ટ સચવાયો"],
  unsaved: ["Not saved. Check your internet.", "सहेजा नहीं गया। इंटरनेट देखें।", "जतन झालं नाही. इंटरनेट तपासा.", "સચવાયું નથી. ઇન્ટરનેટ તપાસો."],
  opened: ["The letters are open", "पत्र खुल गए हैं", "पत्रं उघडली आहेत", "પત્રો ખૂલી ગયા છે"],
  all: ["Everyone", "सभी", "सर्वजण", "બધા"],
  out: ["Log out", "लॉग आउट", "लॉग आउट", "લૉગ આઉટ"],
};
const FONTS = [["Elegant", '"Caveat", "Kalam", "Farsan"'], ["Flowing", '"Dancing Script", "Amita", "Rasa"'], ["Friendly", '"Kalam", "Baloo Bhai 2"'], ["Playful", '"Pacifico", "Modak", "Mogra"'], ["Classic", '"Cormorant Garamond", "Tiro Devanagari Hindi", "Rasa"']];
const face = i => ({ fontFamily: FONTS[i][1] + ", cursive", fontStyle: i === 4 ? "italic" : "normal" });
// The chosen font travels with the letter as a small hidden tag.
const unpack = s => { const m = /^~([0-4])~/.exec(s || ""); return m ? [Number(m[1]), s.slice(3)] : [0, s || ""]; };

async function send(body) {
  const r = await fetch("/api", { method: "POST", body: JSON.stringify(body) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error);
}

// Golden comets: the tail disappears behind the head.
function Sky() {
  const ref = useRef(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = ref.current, x = c.getContext("2d");
    const fit = () => { c.width = innerWidth; c.height = innerHeight; };
    fit(); addEventListener("resize", fit);
    let frame, t = 0;
    const tails = [[], [], [], [], []];
    const draw = () => {
      t += 0.004;
      x.clearRect(0, 0, c.width, c.height);
      tails.forEach((tail, i) => {
        tail.push([c.width * (.5 + .48 * Math.sin(t * (.7 + i * .13) + i * 2)), c.height * (.5 + .4 * Math.cos(t * (.9 + i * .11) + i) + .08 * Math.sin(t * 7 + i))]);
        if (tail.length > 130) tail.shift();
        for (let k = 1; k < tail.length; k++) {
          const a = k / tail.length;
          x.strokeStyle = "rgba(230,196,122," + a * a * .75 + ")";
          x.lineWidth = .3 + a * 2;
          x.beginPath(); x.moveTo(...tail[k - 1]); x.lineTo(...tail[k]); x.stroke();
        }
        const head = tail[tail.length - 1];
        x.fillStyle = "#fff3cf"; x.beginPath(); x.arc(head[0], head[1], 2.2, 0, 7); x.fill();
      });
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(frame); removeEventListener("resize", fit); };
  }, []);
  return <canvas ref={ref} className="sky" aria-hidden />;
}

export default function Home() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [lang, setLang] = useState(0);
  const t = k => T[k][lang];
  useEffect(() => { try { setLang(Number(localStorage.getItem("lang")) || 0); } catch {} }, []);
  const pick = i => { setLang(i); try { localStorage.setItem("lang", i); } catch {} };
  const load = useCallback(() => fetch("/api", { cache: "no-store" })
    .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error); setData(d); })
    .catch(e => setError(e.message)), []);
  useEffect(() => { load(); const i = setInterval(load, 4000); return () => clearInterval(i); }, [load]);
  const act = async body => {
    try { setError(""); await send(body); await load(); }
    catch (e) { setError(e.message); }
  };
  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <Sky />
      <nav className="flex flex-wrap justify-end gap-1">
        {LANGS.map((l, i) => <button key={l} className={"btn ghost text-sm " + (lang === i ? "gold" : "!border-transparent")} aria-pressed={lang === i} onClick={() => pick(i)}>{l}</button>)}
      </nav>
      <header className="my-8 text-center">
        <img src="/santa.svg" alt="" className="seal mx-auto mb-4 !h-24 !w-24" />
        <h1 className="text-4xl sm:text-6xl">Secret Santa Post</h1>
        <p className="gold mt-3 text-lg">{t("tag")}</p>
      </header>
      {error && <p role="alert" className="mb-4 rounded border border-amber-300 bg-black/60 p-3 text-center">{error}</p>}
      {!data ? <p className="text-center">...</p>
        : !data.role ? <Door act={act} t={t} />
        : <>
            {data.unlocked && <Letters letters={data.letters} t={t} />}
            {data.role === "admin" ? <Admin data={data} act={act} />
              : <><p className="mb-5 text-center">{t("code")}: <b className="gold text-xl tracking-widest">{data.code}</b></p>
                  {!data.unlocked && <Writer key={data.code} mine={data.mine} act={act} t={t} />}</>}
            <button className="btn ghost mx-auto mt-8 block" onClick={() => act({ do: "logout" })}>{t("out")}</button>
          </>}
    </main>
  );
}

function Door({ act, t }) {
  const [view, setView] = useState("ask");
  const [f, setF] = useState({ email: "", password: "", code: "", make: "" });
  const input = (k, label, type) => <input className="field" type={type} aria-label={label} placeholder={label} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />;
  const code = k => <input className="field text-center tracking-[.4em]" maxLength={7} autoComplete="off" spellCheck={false} aria-label={t("code")} placeholder="•••••••" value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase() })} />;
  return (
    <div className="card mx-auto max-w-md space-y-3 text-center">
      {view === "ask" && <>
        <h2 className="relative text-2xl">{t("isAdmin")}</h2>
        <button className="btn w-full" onClick={() => setView("user")}>{t("no")}</button>
        <button className="btn ghost w-full" onClick={() => setView("admin")}>{t("yes")}</button>
      </>}
      {view === "user" && <>
        <h2 className="relative text-2xl">{t("make")}</h2>
        <p className="relative text-sm">{t("hint")}</p>
        {code("make")}
        <button className="btn w-full" disabled={f.make.length !== 7} onClick={() => act({ do: "register", code: f.make })}>{t("create")}</button>
        <h2 className="relative pt-4 text-2xl">{t("again")}</h2>
        {code("code")}
        <button className="btn ghost w-full" disabled={f.code.length !== 7} onClick={() => act({ do: "code", code: f.code })}>{t("open")}</button>
      </>}
      {view === "admin" && <>
        {input("email", "Email", "email")}{input("password", "Password", "password")}
        <button className="btn w-full" onClick={() => act({ do: "admin", ...f })}>Sign in</button>
      </>}
      {view !== "ask" && <button className="relative underline" onClick={() => setView("ask")}>{t("back")}</button>}
    </div>
  );
}

function Writer({ mine, act, t }) {
  const [start, startBody] = unpack(mine.body);
  const [to, setTo] = useState(mine.recipient || "");
  const [font, setFont] = useState(start);
  const [body, setBody] = useState(startBody);
  const [status, setStatus] = useState("");
  const timer = useRef(null);
  const sent = mine.published;
  const save = async (recipient, f, text) => {
    try { await send({ do: "draft", recipient, body: `~${f}~${text}` }); setStatus("saved"); }
    catch { setStatus("unsaved"); }
  };
  const change = (recipient, f, text) => {
    setTo(recipient); setFont(f); setBody(text); setStatus("");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(recipient, f, text), 1000);
  };
  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <label>{t("to")}
          <select className="field mt-1" disabled={sent} value={to} onChange={e => change(e.target.value, font, body)}>
            <option value="">—</option>
            {NAMES.map(n => <option key={n} value={n}>{cap(n)}</option>)}
          </select>
        </label>
        <label>{t("font")}
          <select className="field mt-1" disabled={sent} value={font} onChange={e => change(to, Number(e.target.value), body)}>
            {FONTS.map(([name], i) => <option key={name} value={i}>{name}</option>)}
          </select>
        </label>
      </div>
      <div className="letter">
        <p className="relative text-3xl" style={face(font)}>{t("dear")} {cap(to) || "..."},</p>
        <textarea className="page outline-offset-4" style={face(font)} rows={9} maxLength={4900} disabled={sent} aria-label={t("write")} placeholder={t("write")} value={body} onChange={e => change(to, font, e.target.value)} />
        <div className="relative mt-4 flex items-center justify-end gap-4">
          <p className="text-right text-2xl" style={face(font)}>{t("sign")}</p>
          {sent && <img src="/santa.svg" alt="" className="seal stamped" />}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {sent ? <><p className="gold">{t("sealed")}</p><button className="btn ghost" onClick={() => act({ do: "unpublish" })}>{t("edit")}</button></>
          : <><button className="btn ghost" onClick={() => { clearTimeout(timer.current); save(to, font, body); }}>{t("save")}</button>
              <button className="btn" disabled={!to || !body.trim()} onClick={() => { clearTimeout(timer.current); act({ do: "publish", recipient: to, body: `~${font}~${body}` }); }}>{t("send")}</button>
              {status && <span className="w-full text-center text-sm">{t(status)}</span>}</>}
      </div>
    </>
  );
}

function Letters({ letters, t }) {
  const [name, setName] = useState("");
  return (
    <section className="mb-10 space-y-8">
      <h2 className="text-center text-3xl">{t("opened")}</h2>
      <select className="field" aria-label={t("all")} value={name} onChange={e => setName(e.target.value)}>
        <option value="">{t("all")}</option>
        {NAMES.map(n => <option key={n} value={n}>{cap(n)}</option>)}
      </select>
      {letters.filter(l => !name || l.recipient === name).map(l => {
        const [font, text] = unpack(l.body);
        return (
          <article key={l.id} className="letter unfold">
            {l.slot && <b className="absolute right-6 top-5 text-2xl">{l.slot}</b>}
            <p className="relative text-3xl" style={face(font)}>{t("dear")} {cap(l.recipient)},</p>
            <p className="page" style={face(font)}>{text}</p>
            <p className="relative mt-4 text-right text-2xl" style={face(font)}>{t("sign")}</p>
          </article>
        );
      })}
    </section>
  );
}

function Admin({ data, act }) {
  const [picked, setPicked] = useState(null);
  const { queue, devices, drafts, unlocked } = data;
  const place = (id, slot) => { if (id) act({ do: "slot", id, slot }); setPicked(null); };
  const chip = l => (
    <button key={l.id} draggable onDragStart={e => e.dataTransfer.setData("text", l.id)}
      onClick={e => { e.stopPropagation(); setPicked(l.id); }}
      className={"btn text-sm " + (picked === l.id ? "ring-4 ring-amber-200" : "")}>Letter to {cap(l.recipient)}</button>
  );
  const zone = slot => ({ onDragOver: e => e.preventDefault(), onDrop: e => place(e.dataTransfer.getData("text"), slot), onClick: () => picked && place(picked, slot) });
  const counts = devices.reduce((a, d) => ({ ...a, [d]: (a[d] || 0) + 1 }), {});
  return (
    <section className="space-y-6">
      <p>{queue.length} published, {drafts} unpublished drafts. Drag a letter to a number, or tap the letter and then the number.</p>
      <div {...zone(null)} className="flex min-h-20 flex-wrap gap-2 rounded border border-dashed border-amber-200/60 p-3">{queue.filter(l => !l.slot).map(chip)}</div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {NAMES.map((_, i) => (
          <div key={i} {...zone(i + 1)} className="min-h-28 rounded border border-amber-200/30 bg-black/30 p-3">
            <h2 className="gold mb-2 text-3xl">{i + 1}</h2>
            {queue.filter(l => l.slot === i + 1).map(chip)}
          </div>
        ))}
      </div>
      <button className="btn w-full text-lg" onClick={() => act({ do: "unlock", value: !unlocked })}>{unlocked ? "Lock the letters again" : "Unlock all letters for everyone"}</button>
      <div>
        <h2 className="text-2xl">Devices used</h2>
        {Object.entries(counts).map(([d, n]) => <p key={d}>{d}: {n} login{n > 1 ? "s" : ""}</p>)}
      </div>
    </section>
  );
}