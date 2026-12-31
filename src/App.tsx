import { useEffect, useRef, useState } from "react";
import brand from "../brand.json";
import { copy, type Lang, type Copy } from "./i18n";

const BASE = import.meta.env.BASE_URL;

const IMAGES: Record<string, { src: string; link: string }> = {
  proarda: { src: `${BASE}work/proarda-2026-11.webp`, link: "https://proarda.com/" },
  udomi: { src: `${BASE}work/udomi-me-com.webp`, link: "https://udomi-me.com/" },
  kdrive: { src: `${BASE}work/k-drive-2026-12-04.webp`, link: "https://k-drive.hr" },
};

const mailto = (subject: string) => `mailto:${brand.email}?subject=${encodeURIComponent(subject)}`;
const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem("lang");
    if (saved === "en" || saved === "hr") return saved;
  } catch { /* storage can be blocked */ }
  return navigator.language.toLowerCase().startsWith("hr") ? "hr" : "en";
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = copy[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "hr" ? `${brand.name}, web aplikacije i stranice` : `${brand.name}, web software and websites`;
    try { localStorage.setItem("lang", lang); } catch { /* ignore */ }
  }, [lang]);

  useReveal();
  useTilt();

  return (
    <>
      <a className="skip" href="#main">{t.nav.skip}</a>
      <Nav t={t} lang={lang} setLang={setLang} />
      <main id="main">
        <Hero t={t} />
        <Services t={t} />
        <Work t={t} />
        <Process t={t} />
        <About t={t} />
        <Contact t={t} key={lang} />
      </main>
      <footer className="footer">
        <div className="wrap footerIn">
          <p>© 2026 {brand.name}. {t.footer.by}</p>
          <a className="link" href="#top">{t.footer.top}</a>
        </div>
      </footer>
    </>
  );
}

/** Marks the process steps "in" once they scroll into view, which draws their top lines. */
function useReveal() {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".steps");
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { el.classList.add("in"); io.disconnect(); }
    }, { rootMargin: "0px 0px -15% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
}

/** Project screenshots lean toward the pointer while you hover them. Mouse only. */
function useTilt() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const shots = Array.from(document.querySelectorAll<HTMLElement>(".projectShot"));
    const cleanups = shots.map((el) => {
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(1100px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateZ(0)`;
      };
      const leave = () => { el.style.transform = ""; };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
    });
    return () => cleanups.forEach((c) => c());
  }, []);
}

function Nav({ t, lang, setLang }: { t: Copy; lang: Lang; setLang: (l: Lang) => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  const links = [
    ["work", t.nav.work], ["services", t.nav.services], ["process", t.nav.process], ["about", t.nav.about], ["contact", t.nav.contact],
  ] as const;

  return (
    <header className="nav">
      <div className="wrap navIn">
        <a href="#top" className="mark" aria-label={`${brand.name}, ${t.nav.home}`}>
          <span className="markDot" aria-hidden="true" />{brand.name}
        </a>
        <nav aria-label="Sections" className="navLinks">
          {links.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
        <div className="langs" role="group" aria-label="Language">
          {(["en", "hr"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
          ))}
        </div>
        <a className="btn btnSolid navCta" href="#contact">{t.nav.cta}</a>
        <button type="button" className="btn btnLine menuBtn" aria-expanded={open} aria-controls="sheet" onClick={() => setOpen((o) => !o)}>
          {open ? t.nav.close : t.nav.menu}
        </button>
      </div>
      <div id="sheet" className="sheet" hidden={!open}>
        <nav aria-label="Sections" className="wrap">
          {links.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>)}
        </nav>
      </div>
    </header>
  );
}

function Hero({ t }: { t: Copy }) {
  return (
    <section id="top" className="hero" aria-labelledby="hero-title">
      <div className="wrap heroGrid">
        <div>
          <h1 id="hero-title">{t.hero.title}</h1>
          <p className="lead">{t.hero.lead}</p>
          <div className="actions">
            <a className="btn btnSolid btnLg" href="#contact">{t.hero.primary}</a>
            <a className="btn btnLine btnLg" href="#work">{t.hero.secondary}</a>
          </div>
          <p className="meta">{t.hero.meta}</p>
        </div>
        <Stack />
      </div>
    </section>
  );
}

/* A software stack as three floating layers in real 3D (CSS 3D transforms, inline SVG on each
   layer). They spread apart once on load, packets of data rise through them, and the whole
   scene leans toward the pointer. Decorative only, so hidden from assistive tech. */
function Stack() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--px", String((e.clientX / window.innerWidth - 0.5) * 2));
        el.style.setProperty("--py", String((e.clientY / window.innerHeight - 0.5) * 2));
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, []);

  const packets = [
    { x: 92, y: 74, d: 0 }, { x: 214, y: 188, d: 1.1 }, { x: 150, y: 120, d: 2.2 }, { x: 60, y: 210, d: 3.1 },
  ];

  return (
    <div className="heroArt" aria-hidden="true" ref={ref}>
      <div className="scene">
        <div className="spin">
          {/* Data layer, bottom */}
          <div className="plate plateData" style={{ "--z": "-96px", "--d": "0ms" } as React.CSSProperties}>
            <svg viewBox="0 0 300 300" fill="none" stroke="currentColor" strokeWidth="2">
              <text x="22" y="40" className="plateLabel">DB</text>
              {[0, 1, 2, 3, 4].map((r) => (
                <g key={r} transform={`translate(0 ${r * 42})`}>
                  <rect x="22" y="64" width="256" height="30" rx="6" opacity={0.9 - r * 0.12} />
                  <line x1="92" y1="64" x2="92" y2="94" opacity={0.5} />
                  <line x1="176" y1="64" x2="176" y2="94" opacity={0.5} />
                </g>
              ))}
            </svg>
          </div>
          {/* Logic layer, middle */}
          <div className="plate plateLogic" style={{ "--z": "0px", "--d": "80ms" } as React.CSSProperties}>
            <svg viewBox="0 0 300 300" fill="none" stroke="currentColor" strokeWidth="2">
              <text x="22" y="40" className="plateLabel">API</text>
              <path d="M70 110 L150 80 L230 120 M70 110 L100 210 L190 220 L230 120 M150 80 L190 220 M100 210 L60 250" opacity="0.7" />
              {[[70, 110], [150, 80], [230, 120], [100, 210], [190, 220], [60, 250]].map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="11" className="node" />
              ))}
            </svg>
          </div>
          {/* Interface layer, top */}
          <div className="plate plateUi" style={{ "--z": "96px", "--d": "160ms" } as React.CSSProperties}>
            <svg viewBox="0 0 300 300" fill="none" stroke="currentColor" strokeWidth="2">
              <text x="22" y="40" className="plateLabel">UI</text>
              <rect x="22" y="62" width="256" height="30" rx="8" />
              <rect x="22" y="108" width="120" height="86" rx="10" />
              <rect x="158" y="108" width="120" height="86" rx="10" />
              <rect x="22" y="212" width="96" height="36" rx="18" className="uiBtn" />
              <line x1="140" y1="230" x2="250" y2="230" opacity="0.6" />
              <line x1="140" y1="244" x2="214" y2="244" opacity="0.6" />
            </svg>
          </div>
          {packets.map((p, i) => (
            <span key={i} className="packet" style={{ left: `${p.x}px`, top: `${p.y}px`, animationDelay: `${p.d + 1.4}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Head({ id, title, lead }: { id: string; title: string; lead?: string }) {
  return (
    <div className="head">
      <h2 id={id}>{title}</h2>
      {lead && <p>{lead}</p>}
    </div>
  );
}

function Services({ t }: { t: Copy }) {
  const offers = [
    { key: "teams", o: t.services.teams, cls: "offerBlue" },
    { key: "business", o: t.services.business, cls: "offerInk" },
  ];
  return (
    <section id="services" className="section" aria-labelledby="services-title">
      <div className="wrap">
        <Head id="services-title" title={t.services.title} lead={t.services.lead} />
        <div className="offers">
          {offers.map(({ key, o, cls }) => (
            <article key={key} className={`offer ${cls}`}>
              <h3>{o.title}</h3>
              <p className="offerBody">{o.body}</p>
              <ul>{o.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <a className="btn btnLight" href={mailto(o.subject)}>{o.cta}</a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Work({ t }: { t: Copy }) {
  return (
    <section id="work" className="section sectionTint" aria-labelledby="work-title">
      <div className="wrap">
        <Head id="work-title" title={t.work.title} lead={t.work.lead} />
        <ul className="projects">
          {t.work.projects.map((p) => {
            const img = IMAGES[p.id];
            return (
              <li key={p.id} className="project">
                <div className="projectText">
                  <p className="tag">{p.own ? t.work.own : t.work.client}</p>
                  <h3>{p.name}</h3>
                  <p className="kind">{p.kind}</p>
                  <p className="summary">{p.summary}</p>
                  <ul className="facts">{p.facts.map((f) => <li key={f}>{f}</li>)}</ul>
                  <a className="link" href={img.link} target="_blank" rel="noreferrer">{t.work.visit} {host(img.link)}</a>
                </div>
                <a className="projectShot" href={img.link} target="_blank" rel="noreferrer" aria-label={`${t.work.visit} ${p.name}`}>
                  <img src={img.src} alt={`${p.name}`} width={1600} height={800} loading="lazy" decoding="async" />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Process({ t }: { t: Copy }) {
  return (
    <section id="process" className="section" aria-labelledby="process-title">
      <div className="wrap">
        <Head id="process-title" title={t.process.title} />
        <ol className="steps">
          {t.process.steps.map((s, i) => (
            <li key={s.title}>
              <span className="stepNo" aria-hidden="true">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function About({ t }: { t: Copy }) {
  return (
    <section id="about" className="section sectionTint" aria-labelledby="about-title">
      <div className="wrap aboutGrid">
        <img className="portrait" src={`${BASE}work/portrait.webp`} alt={t.about.alt} width={480} height={480} loading="lazy" decoding="async" />
        <div>
          <h2 id="about-title" className="aboutTitle">{t.about.title}</h2>
          <p className="aboutBody">{t.about.body}</p>
          <a className="link" href={brand.portfolio} target="_blank" rel="noreferrer">{t.about.link}, {host(brand.portfolio)}</a>
        </div>
      </div>
    </section>
  );
}

type Fields = { name: string; email: string; kind: string; message: string };

function Contact({ t }: { t: Copy }) {
  const c = t.contact;
  const [form, setForm] = useState<Fields>({ name: "", email: "", kind: "", message: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (!form.name.trim()) found.name = c.errName;
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) found.email = c.errEmail;
    if (form.message.trim().length < 2) found.message = c.errMessage;
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) { document.getElementById(`f-${first}`)?.focus(); return; }
    const subject = encodeURIComponent(`${form.kind || c.mailSubject}: ${form.name.trim()}`);
    const body = encodeURIComponent(`${form.message.trim()}\n\n${form.name.trim()} (${form.email.trim()})`);
    window.location.href = `mailto:${brand.email}?subject=${subject}&body=${body}`;
    setOpened(true);
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(brand.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${brand.email}`;
    }
  };

  const field = (name: "name" | "email" | "message", label: string, type: "text" | "email" | "area", auto: string) => {
    const err = errors[name];
    const common = { id: `f-${name}`, name, value: form[name], onChange, autoComplete: auto, className: "input", "aria-invalid": err ? true : undefined, "aria-describedby": err ? `e-${name}` : undefined };
    return (
      <div className="field">
        <label htmlFor={`f-${name}`}>{label}</label>
        {type === "area" ? <textarea rows={5} {...common} /> : <input type={type} {...common} />}
        {err && <p id={`e-${name}`} className="error">{err}</p>}
      </div>
    );
  };

  return (
    <section id="contact" className="section contact" aria-labelledby="contact-title">
      <div className="wrap contactGrid">
        <div>
          <h2 id="contact-title" className="contactTitle">{c.title}</h2>
          <p className="contactLead">{c.lead}</p>
          <p className="emailRow">
            <a className="emailLink" href={`mailto:${brand.email}`}>{brand.email}</a>
            <button type="button" className="btn btnLight copyBtn" onClick={copyEmail} aria-live="polite">{copied ? c.copied : c.copy}</button>
          </p>
        </div>
        <div className="formCard">
          {opened ? (
            <div className="sent" role="status">
              <h3>{c.sentTitle}</h3>
              <p>{c.sentBody(brand.email)}</p>
              <button type="button" className="btn btnLine" onClick={() => { setOpened(false); setForm({ name: "", email: "", kind: "", message: "" }); }}>{c.again}</button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate>
              <div className="pair">
                {field("name", c.name, "text", "name")}
                {field("email", c.email, "email", "email")}
              </div>
              <div className="field">
                <label htmlFor="f-kind">{c.kind} <span className="optional">{c.kindOptional}</span></label>
                <select id="f-kind" name="kind" value={form.kind} onChange={onChange} className="input">
                  <option value="">{c.choose}</option>
                  {c.kinds.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
              {field("message", c.message, "area", "off")}
              <div className="submitRow">
                <button type="submit" className="btn btnSolid btnLg">{c.send}</button>
                <a className="link" href={`mailto:${brand.email}`}>{c.direct}</a>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
