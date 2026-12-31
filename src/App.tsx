import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import brand from "../brand.json";
import { copy, type Lang, type Copy } from "./i18n";

const BASE = import.meta.env.BASE_URL;

const IMAGES: Record<string, { src: string; link: string }> = {
  proarda: { src: `${BASE}work/proarda-2026-11.webp`, link: "https://proarda.com/" },
  udomi: { src: `${BASE}work/udomi-me-com.webp`, link: "https://udomi-me.com/" },
  dwell: { src: `${BASE}work/dwell-optimal.webp`, link: "https://www.dwelloptimal.com/" },
  kdrive: { src: `${BASE}work/k-drive-2026-12-04.webp`, link: "https://k-drive.hr" },
  oa: { src: `${BASE}work/oa.webp`, link: "https://oa.hr/" },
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
    document.title = lang === "hr" ? `${brand.name}, izrađeno da radi i nakon lansiranja` : `${brand.name}, built to keep working after launch`;
    try { localStorage.setItem("lang", lang); } catch { /* ignore */ }
  }, [lang]);

  useReveal();
  useTilt();

  return (
    <>
      <LightField />
      <Cursor label={t.work.visit} />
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

/** Scroll reveals: anything marked data-reveal that starts below the fold waits, then eases in.
    Elements already on screen are never hidden, and reduced motion skips all of it. */
function useReveal() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const steps = document.querySelector<HTMLElement>(".steps");
    if (reduce || typeof IntersectionObserver === "undefined") { steps?.classList.add("in"); return; }
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        const el = en.target as HTMLElement;
        el.classList.remove("reveal-pre");
        el.classList.add("reveal-in");
        if (el === steps || el.contains(steps)) steps?.classList.add("in");
        io.unobserve(el);
      }
    }, { rootMargin: "0px 0px -12% 0px" });
    for (const el of els) {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) continue;
      el.classList.add("reveal-pre");
      io.observe(el);
    }
    if (steps && steps.getBoundingClientRect().top < window.innerHeight * 0.85) steps.classList.add("in");
    else if (steps && !steps.closest("[data-reveal]")) io.observe(steps);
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

/** A custom cursor: a dot that follows exactly and a ring that trails it. The ring grows over
    links and buttons and turns into a labelled "view" disc over project screenshots. Buttons
    also lean toward the pointer. Mouse only; touch and reduced-motion users get the normal cursor
    or no smoothing. */
function Cursor({ label }: { label: string }) {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    let x = -100, y = -100, rx = x, ry = y, raf = 0, shown = false;
    let magnet: HTMLElement | null = null;

    const tick = () => {
      rx += (x - rx) * (reduce ? 1 : 0.18);
      ry += (y - ry) * (reduce ? 1 : 0.18);
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.1 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const setState = (target: EventTarget | null) => {
      const el = target instanceof Element ? target : null;
      const shot = el?.closest(".projectShot");
      const text = el?.closest("input, textarea, select");
      const link = el?.closest("a, button, label, summary");
      root.dataset.cursor = text ? "hidden" : shot ? "view" : link ? "link" : "";
    };

    const onMove = (e: PointerEvent) => {
      if (!shown) { shown = true; root.classList.add("hasCursor"); rx = e.clientX; ry = e.clientY; }
      x = e.clientX; y = e.clientY;
      setState(e.target);
      kick();
      const btn = (e.target as Element | null)?.closest<HTMLElement>(".btn");
      if (magnet && magnet !== btn) { magnet.style.removeProperty("--mx"); magnet.style.removeProperty("--my"); magnet = null; }
      if (btn && !reduce) {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty("--mx", `${(x - (r.left + r.width / 2)) * 0.18}px`);
        btn.style.setProperty("--my", `${(y - (r.top + r.height / 2)) * 0.28}px`);
        magnet = btn;
      }
    };
    const onLeave = () => { root.dataset.cursor = "hidden"; };
    const onDown = () => { root.dataset.press = "1"; };
    const onUp = () => { delete root.dataset.press; };

    window.addEventListener("pointermove", onMove);
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      cancelAnimationFrame(raf);
      root.classList.remove("hasCursor");
      delete root.dataset.cursor;
    };
  }, []);

  return (
    <>
      <div className="cursorRing" ref={ring} aria-hidden="true"><span className="ringShape"><span className="ringLabel">{label}</span></span></div>
      <div className="cursorDot" ref={dot} aria-hidden="true" />
    </>
  );
}

/** The cursor is a light. A fixed field of dots covers the page; the dots near the pointer swell
    and glow warm, shading to green farther out, and are pushed gently aside. A soft glow follows the
    pointer over everything, so cards and text catch it too. Scrolling drifts the dot field. Drawn
    only while something is changing. Reduced motion and touch get the still, unlit field. */
function LightField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const GAP = 34, REACH = 260;
    let w = 0, h = 0, raf = 0;
    let tx = -1000, ty = -1000, mx = tx, my = ty, lastY = -1;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      kick();
    };

    const draw = () => {
      raf = 0;
      mx += (tx - mx) * 0.16; my += (ty - my) * 0.16;
      root.style.setProperty("--lx", `${mx.toFixed(1)}px`);
      root.style.setProperty("--ly", `${my.toFixed(1)}px`);
      const sy = window.scrollY;
      ctx.clearRect(0, 0, w, h);
      const off = (((-sy * 0.16) % GAP) + GAP) % GAP;
      for (let gy = -GAP + off; gy < h + GAP; gy += GAP) {
        for (let gx = GAP / 2; gx < w + GAP; gx += GAP) {
          const dx = gx - mx, dy = gy - my;
          const d = Math.hypot(dx, dy);
          const near = d < REACH ? 1 - d / REACH : 0;
          const push = near * near * 16;
          const px = d > 0.1 ? gx + (dx / d) * push : gx;
          const py = d > 0.1 ? gy + (dy / d) * push : gy;
          ctx.beginPath();
          ctx.arc(px, py, 1.3 + near * 3.2, 0, Math.PI * 2);
          if (near > 0.02) {
            // Warm at the centre of the light, green at its edge.
            const k = near * near;
            const r = Math.round(94 + (255 - 94) * k), g = Math.round(242 - (242 - 205) * k), b = Math.round(180 - (180 - 120) * k);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.16 + near * 0.8})`;
          } else {
            ctx.fillStyle = "rgba(190, 205, 255, 0.14)";
          }
          ctx.fill();
        }
      }
      lastY = sy;
      if (Math.abs(tx - mx) + Math.abs(ty - my) > 0.5) raf = requestAnimationFrame(draw);
    };
    function kick() { if (!raf) raf = requestAnimationFrame(draw); }

    const onMove = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; kick(); };
    const onScroll = () => { if (window.scrollY !== lastY) kick(); };
    root.style.setProperty("--lx", "-1000px");
    root.style.setProperty("--ly", "-1000px");
    size();
    window.addEventListener("resize", size);
    if (!reduce) window.addEventListener("scroll", onScroll, { passive: true });
    if (fine && !reduce) window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("resize", size);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="backdrop" aria-hidden="true" />
      <div className="light" aria-hidden="true" />
    </>
  );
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
        <Stack t={t} />
      </div>
    </section>
  );
}

/* The three floating layers are the projects, and they follow you down the page.
   In the hero they sit in the pinned frame and fan apart as you scroll. Past the hero the same
   object lifts out of the frame and docks in a corner (desktop only), where it reacts to the
   section you are in: it turns toward you in Work and pulls out the layer of the project being
   read, and it collapses into one stack at Contact. Real 3D (CSS 3D transforms). Mouse-only
   affordance, so it is hidden from assistive tech; the page works without it. */
const LAYERS = [
  { id: "proarda", z: "120px" },
  { id: "udomi", z: "0px" },
  { id: "kdrive", z: "-120px" },
] as const;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function Stack({ t }: { t: Copy }) {
  const holder = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // On wide screens the scene is rendered at page level (a portal) so it can float above every
  // section; the hero's frame only holds its place. On phones it stays inline in the hero.
  const [desk, setDesk] = useState(() => !reduce && window.innerWidth >= 900);
  useEffect(() => {
    const on = () => setDesk(!reduce && window.innerWidth >= 900);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, [reduce]);

  useEffect(() => {
    const box = holder.current, el = stage.current;
    if (!box || !el) return;
    if (reduce) { el.style.setProperty("--sp", "0.7"); return; }

    const hero = box.closest<HTMLElement>(".hero");
    let raf = 0;
    const SECTIONS = ["services", "work", "process", "about", "contact"];

    const update = () => {
      raf = 0;
      if (!hero) return;
      const vw = window.innerWidth, vh = window.innerHeight;
      const hr = hero.getBoundingClientRect();
      const run = Math.max(hr.height - vh, vh * 0.8);
      const scrolled = -hr.top;
      el.style.setProperty("--sp", clamp01(scrolled / (run * 0.6)).toFixed(4));

      if (!desk) { el.dataset.view = "hero"; return; }
      const e = clamp01((scrolled - run * 0.55) / (run * 0.45));

      const r = box.getBoundingClientRect();
      const aw = r.width;
      const D = Math.min(250, Math.max(180, vw * 0.16));

      // Which section is under the middle of the screen?
      let view = "hero";
      if (e >= 1) {
        view = "services";
        for (const id of SECTIONS) {
          const sec = document.getElementById(id);
          if (!sec) continue;
          const sr = sec.getBoundingClientRect();
          if (sr.top <= vh * 0.5 && sr.bottom > vh * 0.5) view = id;
        }
      }
      let active = "-1";
      if (view === "work") {
        for (const it of Array.from(document.querySelectorAll<HTMLElement>(".project"))) {
          const ir = it.getBoundingClientRect();
          if (ir.top <= vh * 0.5 && ir.bottom > vh * 0.5) active = String(LAYERS.findIndex((l) => `project-${l.id}` === it.id));
        }
      }
      el.dataset.view = view;
      el.dataset.active = active;

      const ee = e * e * (3 - 2 * e);
      const dockX = view === "contact" ? 28 : vw - D - 28;
      const dockY = vh - D - 28;
      const x = lerp(r.left, dockX, ee), y = lerp(r.top, dockY, ee), sc = lerp(1, D / aw, ee);
      el.style.visibility = "visible";
      el.style.width = `${aw}px`;
      el.style.height = `${aw}px`;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      // Once docked, a change of corner (Contact) glides instead of snapping.
      el.classList.toggle("docked", e >= 1);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let praf = 0;
    const onMove = (ev: PointerEvent) => {
      cancelAnimationFrame(praf);
      praf = requestAnimationFrame(() => {
        el.style.setProperty("--px", String((ev.clientX / window.innerWidth - 0.5) * 2));
        el.style.setProperty("--py", String((ev.clientY / window.innerHeight - 0.5) * 2));
      });
    };
    if (fine) window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf); cancelAnimationFrame(praf);
    };
  }, [desk, reduce]);

  const stageEl = (
      <div className={desk ? "stage fixed" : "stage"} ref={stage} data-view="hero" aria-hidden="true" style={desk ? { visibility: "hidden" } : undefined}>
        <div className="scene">
          <div className="spin">
            {LAYERS.map((l, i) => {
              const project = t.work.projects.find((p) => p.id === l.id)!;
              return (
                <a key={l.id} href={`#project-${l.id}`} tabIndex={-1} className="plate" style={{ "--z": l.z, "--d": `${i * 90}ms` } as React.CSSProperties}>
                  <span className="plateImg"><img src={IMAGES[l.id].src} alt="" width={1600} height={1000} decoding="async" /></span>
                  <span className="glare" />
                  <span className="plateName">{project.name}</span>
                </a>
              );
            })}
          </div>
        </div>
      </div>
  );

  return (
    <div className="heroArt" ref={holder}>
      {desk ? createPortal(stageEl, document.body) : stageEl}
    </div>
  );
}

function Head({ id, title, lead }: { id: string; title: string; lead?: string }) {
  return (
    <div className="head" data-reveal>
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
            <article key={key} className={`offer ${cls}`} data-reveal style={{ "--rd": `${offers.findIndex((x) => x.key === key) * 140}ms` } as React.CSSProperties}>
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
              <li key={p.id} id={`project-${p.id}`} className="project" data-reveal>
                <div className="projectText">
                  <p className="tag">{p.own ? t.work.own : t.work.client}</p>
                  <h3>{p.name}</h3>
                  <p className="kind">{p.kind}</p>
                  <p className="summary">{p.summary}</p>
                  {p.facts.length > 0 && <ul className="facts">{p.facts.map((f) => <li key={f}>{f}</li>)}</ul>}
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
        <ol className="steps" data-reveal>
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
      <div className="wrap aboutGrid" data-reveal>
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
      <div className="wrap contactGrid" data-reveal>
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
