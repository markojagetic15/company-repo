import { useEffect, useRef, useState } from "react";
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

/* A short fake loader driven by the real aurora: the logo (a ring with a small amber moon) is the O of an
   outlined wordmark, and the moon travels once around the ring while the 3D aurora behind it grows from nothing (curtains rise from the horizon and flow toward you), then the loader fades
   out and the hero title rises in. Skipped with reduced motion
   (index.html only sets data-loading when motion is allowed). */
function Loader({ out, onFilled }: { out: boolean; onFilled: () => void }) {
  const moon = useRef<SVGGElement>(null);

  useEffect(() => {
    const T = Number(new URLSearchParams(location.search).get("loaderMs")) || 3800, t0 = performance.now();
    let raf = 0;
    const f = (now: number) => {
      const k = Math.min(1, (now - t0) / T);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      intro.p = e;
      moon.current?.setAttribute("transform", `rotate(${(45 + 360 * e).toFixed(1)})`);
      if (k < 1) raf = requestAnimationFrame(f); else onFilled();
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [onFilled]);

  return (
    <div className={out ? "loader out" : "loader"} role="status" aria-label="Loading">
      <div className="loaderIn">
        <p className="loaderMark" aria-hidden="true">
          <svg className="lmLogo" viewBox="-26 -26 52 52" focusable="false">
            <circle r="16" fill="none" stroke="#eef2ff" strokeWidth="0.55" />
            <circle r="10" fill="none" stroke="#eef2ff" strokeWidth="0.55" />
            <g ref={moon} transform="rotate(45)"><circle cy="-19.8" r="6" fill="#ffc86b" /></g>
          </svg>
          <span className="lmOut">{brand.name.slice(1)}</span>
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [phase, setPhase] = useState<"run" | "out" | "done">(() => (document.documentElement.dataset.loading ? "run" : "done"));
  const t = copy[lang];

  const onFilled = useRef(() => {
    delete document.documentElement.dataset.loading;
    setPhase("out");
    window.setTimeout(() => setPhase("done"), 900);
  }).current;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "hr" ? `${brand.name}, izrađeno da radi i nakon lansiranja` : `${brand.name}, built to keep working after launch`;
    try { localStorage.setItem("lang", lang); } catch { /* ignore */ }
  }, [lang]);

  useReveal();
  useTilt();

  return (
    <>
      {phase !== "done" && <Loader out={phase === "out"} onFilled={onFilled} />}
      <LightField />
      <Cursor label={t.work.visit} />
      <a className="skip" href="#main">{t.nav.skip}</a>
      <Nav t={t} lang={lang} setLang={setLang} />
      <main id="main">
        <Hero t={t} />
        <Marquee items={t.marquee} />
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

/** The cursor is a light. A fixed starfield covers the page; stars near the pointer brighten and
    swell with a cool white glow. A soft glow follows the pointer over everything, so cards and text
    catch it too. Scrolling drifts the stars at different speeds, so they have depth. Drawn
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
    const REACH = 220;
    let w = 0, h = 0, raf = 0;
    let stars: { x: number; y: number; d: number; r: number }[] = [];
    let tx = -1000, ty = -1000, mx = tx, my = ty, lastY = -1;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round((w * h) / 2600) }, () => ({ x: Math.random() * w, y: Math.random() * h, d: 0.25 + Math.random() * 0.75, r: 0.5 + Math.random() * 0.9 }));
      kick();
    };

    const draw = () => {
      raf = 0;
      mx += (tx - mx) * 0.16; my += (ty - my) * 0.16;
      root.style.setProperty("--lx", `${mx.toFixed(1)}px`);
      root.style.setProperty("--ly", `${my.toFixed(1)}px`);
      const sy = window.scrollY;
      ctx.clearRect(0, 0, w, h);
      for (const st of stars) {
        const y = (((st.y - sy * st.d * 0.14) % h) + h) % h;
        const d = Math.hypot(st.x - mx, y - my);
        const near = d < REACH ? 1 - d / REACH : 0;
        const k = near * near;
        const a = Math.min(1, 0.18 + st.d * 0.4 + k * 0.5);
        ctx.beginPath();
        ctx.arc(st.x, y, st.r + k * 1.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${Math.round(200 - 20 * k)}, ${Math.round(215 + 40 * k)}, ${Math.round(255 - 10 * k)}, ${a})`;
        ctx.fill();
      }
      lastY = sy;
      if (Math.abs(tx - mx) + Math.abs(ty - my) > 0.5) raf = requestAnimationFrame(draw);
    };
    function kick() { if (!raf) raf = requestAnimationFrame(draw); }

    const onMove = (e: PointerEvent) => {
      tx = e.clientX; ty = e.clientY; kick();
      const card = (e.target as Element | null)?.closest?.(".lit") as HTMLElement | null;
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
    };
    const onScroll = () => { if (window.scrollY !== lastY) kick(); };
    root.style.setProperty("--lx", "-1000px");
    root.style.setProperty("--ly", "-1000px");
    size();
    window.addEventListener("resize", size);
    if (!reduce && fine) window.addEventListener("scroll", onScroll, { passive: true });
    if (fine && !reduce) window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("resize", size);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas ref={ref} className="backdrop" aria-hidden="true" />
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

/* The hero title is an outline over the aurora. Letters near the pointer lift a little (mouse only),
   and they rise in on load. Plain outline text with reduced motion or on touch screens. */
function HeroTitle({ text }: { text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  let n = 0;

  useEffect(() => {
    const h1 = ref.current;
    if (!h1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const chars = Array.from(h1.querySelectorAll<HTMLElement>(".ch"));
    const pos: { cx: number; cy: number }[] = [];
    const lift: number[] = chars.map(() => 0);
    let px = -9999, py = -9999, lastMove = -99999, raf = 0, visible = true;

    const measure = () => {
      chars.forEach((c, i) => { pos[i] = { cx: c.offsetLeft + c.offsetWidth / 2, cy: c.offsetTop + c.offsetHeight / 2 }; });
    };
    measure();
    document.fonts?.ready.then(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(h1);

    const frame = (now: number) => {
      raf = 0;
      const r = h1.getBoundingClientRect();
      const active = now - lastMove < 1200;
      chars.forEach((c, i) => {
        let v = 0;
        if (active) {
          const d = Math.hypot(px - r.left - pos[i].cx, py - r.top - pos[i].cy);
          const k = Math.max(0, 1 - d / 240);
          v = Math.round(-k * k * 12 * 2) / 2;
        }
        if (v !== lift[i]) { lift[i] = v; c.style.setProperty("--lift", `${v}px`); }
      });
      if (visible && active) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (visible && !raf) raf = requestAnimationFrame(frame); };
    const onMove = (e: PointerEvent) => { px = e.clientX; py = e.clientY; lastMove = performance.now(); wake(); };
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
    io.observe(h1);
    window.addEventListener("pointermove", onMove);
    return () => {
      io.disconnect(); ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [text]);

  return (
    <h1 id="hero-title" ref={ref} aria-label={text}>
      <svg className="olDefs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="ol" x="-10%" y="-10%" width="120%" height="120%">
          <feMorphology in="SourceAlpha" operator="erode" radius="2" result="er" />
          <feComposite in="SourceGraphic" in2="er" operator="out" />
        </filter>
        <filter id="ols" x="-10%" y="-10%" width="120%" height="120%">
          <feMorphology in="SourceAlpha" operator="erode" radius="1" result="er" />
          <feComposite in="SourceGraphic" in2="er" operator="out" />
        </filter>
      </svg>
      {text.split(" ").map((word, wi, all) => (
        <span key={wi} aria-hidden="true">
          <span className="word">
            {Array.from(word).map((ch, ci) => (
              <span key={ci} className="ch" data-c={ch} style={{ "--i": n++ } as React.CSSProperties}>{ch}</span>
            ))}
          </span>
          {wi < all.length - 1 ? " " : ""}
        </span>
      ))}
    </h1>
  );
}

function Hero({ t }: { t: Copy }) {
  return (
    <section id="top" className="hero" aria-labelledby="hero-title">
      <Orb />
      <div className="wrap heroGrid">
        <div>
          <HeroTitle text={t.hero.title} />
          <p className="lead">{t.hero.lead}</p>
          <div className="actions">
            <a className="btn btnSolid btnLg" href="#contact">{t.hero.primary}</a>
            <a className="btn btnLine btnLg" href="#work">{t.hero.secondary}</a>
          </div>
          <p className="meta">{t.hero.meta}</p>
        </div>
      </div>
    </section>
  );
}

/* An aurora made of points, in real 3D. Five curtains snake from the far horizon to the front and
   slowly flow toward you; every point sits on a vertical ray, so they read as streaks of light that
   ripple and shimmer, big and close in front and fine and hazy far away. It fills the hero, turns
   a little with the pointer, and the cursor is a light: points near it scatter and burn amber.
   Raw WebGL, additive points. Pauses off screen; one still frame for reduced motion; a CSS glow
   if WebGL is unavailable. */
/* Intro progress, 0 to 1. The loader drives it; the aurora grows with it. 1 when there is no loader. */
const intro = { p: typeof document !== "undefined" && document.documentElement.dataset.loading ? 0 : 1 };

const ORB_VERT = `
attribute vec3 a0; attribute float aR;
uniform float uTime, uAsp, uPx, uHaze, uMax, uIntro; uniform vec2 uMouse, uRot;
varying vec3 vCol; varying float vA;
void main(){
  float t = uTime, v = a0.y, k = a0.z;
  // The curtains run from far away to the front, and slowly flow toward you.
  float ei = uIntro * uIntro * (3.0 - 2.0 * uIntro);
  float uu = fract(a0.x + t * 0.010 - (1.0 - ei) * (1.0 - ei) * 0.5);
  float zc = mix(30.0, 1.7, pow(uu, 0.62));
  float path = (k - 2.0) * 3.0 + sin(zc * 0.27 + k * 1.7 + t * 0.15) * 1.9 + sin(zc * 0.11 + k * 0.9 - t * 0.08) * 2.6;
  float base = -0.35 + sin(zc * 0.38 + k * 2.3 + t * 0.25) * 0.4;
  vec3 p;
  p.x = path + sin(v * 4.0 + zc * 0.8 - t * 0.9 + k) * 0.28 * v + sin(zc * 1.3 + t * 0.5) * 0.05;
  p.y = base + v * 4.2 * mix(0.12, 1.0, ei);
  p.z = zc;
  p.x -= uRot.x; p.y -= uRot.y;
  vec2 s = p.xy / p.z * 1.7; s.x /= uAsp; s.y -= 0.3;
  vec2 d = s - uMouse; d.x *= uAsp;
  float dist = length(d);
  float lit = exp(-dist * dist * 9.0);
  vec2 dir = d / (dist + 0.0001);
  s += vec2(dir.x / uAsp, dir.y) * lit * 0.07;
  gl_Position = vec4(s, 0.0, 1.0);
  float g = clamp(v + (k - 2.0) * 0.10, 0.0, 1.0);
  vec3 c0 = vec3(0.30, 1.00, 0.60), c1 = vec3(0.10, 0.90, 1.00), c2 = vec3(0.25, 0.50, 1.00), c3 = vec3(0.62, 0.36, 1.00), c4 = vec3(1.00, 0.32, 0.72);
  vec3 base3 = mix(c0, c1, smoothstep(0.0, 0.25, g));
  base3 = mix(base3, c2, smoothstep(0.2, 0.5, g));
  base3 = mix(base3, c3, smoothstep(0.45, 0.75, g));
  base3 = mix(base3, c4, smoothstep(0.7, 1.0, g));
  base3 = mix(base3, vec3(0.3, 0.4, 0.95), (1.0 - uu) * 0.3);
  float fade = smoothstep(0.0, 0.10, uu) * (1.0 - smoothstep(0.90, 1.0, uu));
  float shimmer = 0.55 + 0.45 * sin(a0.x * 977.0 + t * 1.4 + k * 2.0);
  float band = 0.75 + 0.25 * sin(zc * 0.6 - t * 1.2);
  float edge = 1.0 - smoothstep(0.0, 0.05, v);
  vCol = mix(base3, vec3(0.9, 1.0, 1.0), lit * 0.25);
  vA = (0.25 + 0.75 * (1.0 - v) + edge * 0.9) * shimmer * band * fade * 1.0 + lit * 0.25 * fade;
  vA *= smoothstep(0.0, 0.3, uIntro);
  float haze = step(0.9, aR) * uHaze;
  vA *= mix(1.0, 0.22, haze);
  gl_PointSize = min(uMax, max(1.8, uPx * 7.0 / zc * (0.6 + aR * 0.8) * (1.0 + lit * 0.5)) * mix(1.0, 9.0, haze));
}`;
const ORB_FRAG = `
precision mediump float;
varying vec3 vCol; varying float vA;
void main(){
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, r) * vA * 2.4;
  gl_FragColor = vec4(vCol * a, a);
}`;

function Orb() {
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = ref.current, box = wrap.current;
    if (!canvas || !box) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) { setFallback(true); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const mobile = window.innerWidth < 700 || !fine;
    const N = mobile ? 15000 : 120000;

    const compile = (type: number, src: string) => { const o = gl.createShader(type)!; gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, ORB_VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, ORB_FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { setFallback(true); return; }
    gl.useProgram(prog);

    const A0 = new Float32Array(N * 3), AR = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const k = Math.floor(Math.random() * 5);
      const u = Math.floor(Math.random() * 520) / 520 + Math.random() * 0.0006;
      const v = Math.pow(Math.random(), 1.3);
      A0.set([u, v, k], i * 3);
      AR[i] = Math.random();
    }
    const feed = (name: string, data: Float32Array, size: number) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const l = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0);
    };
    feed("a0", A0, 3); feed("aR", AR, 1);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const uTime = U("uTime"), uAsp = U("uAsp"), uPx = U("uPx"), uHaze = U("uHaze"), uMax = U("uMax"), uIntro = U("uIntro"), uMouse = U("uMouse"), uRot = U("uRot");
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);

    let w = 1, h = 1, dpr = 1, raf = 0, visible = true;
    let mx = 9, my = 9, tmx = 9, tmy = 9, rx = 0, ry = 0, trx = 0, try_ = 0;
    const t0 = performance.now();
    const size = () => {
      dpr = mobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const r = box.getBoundingClientRect();
      const sc = mobile ? 0.6 : 1;
      w = Math.max(1, Math.round(r.width * dpr * sc)); h = Math.max(1, Math.round(r.height * dpr * sc));
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
      if (reduce) frame(0);
    };
    let lastDraw = 0;
    const frame = (now: number) => {
      raf = 0;
      if (mobile && !reduce && now - lastDraw < 30) { raf = requestAnimationFrame(frame); return; }
      lastDraw = now;
      const t = reduce ? 2 : (now - t0) / 1000;
      mx += (tmx - mx) * 0.12; my += (tmy - my) * 0.12;
      rx += (trx - rx) * 0.05; ry += (try_ - ry) * 0.05;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, t); gl.uniform1f(uAsp, w / h);
      gl.uniform1f(uPx, 3.4 * dpr * Math.min(1.3, Math.max(0.7, w / dpr / 1400)) * (mobile ? 1.9 : 1));
      gl.uniform1f(uHaze, mobile ? 0 : 1);
      gl.uniform1f(uMax, mobile ? 9 : 80);
      gl.uniform1f(uIntro, intro.p);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform2f(uRot, rx + Math.sin(t * 0.12) * 0.5, ry);
      gl.drawArrays(gl.POINTS, 0, N);
      if (!reduce && visible) raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      tmx = ((e.clientX - r.left) / r.width) * 2 - 1;
      tmy = 1 - ((e.clientY - r.top) / r.height) * 2;
      trx = Math.max(-1, Math.min(1, tmx)) * 1.2;
      try_ = Math.max(-1, Math.min(1, tmy)) * 0.35;
    };
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !raf && !reduce) raf = requestAnimationFrame(frame);
    });
    io.observe(box);
    size();
    window.addEventListener("resize", size);
    if (fine && !reduce) window.addEventListener("pointermove", onMove);
    if (!reduce) raf = requestAnimationFrame(frame);
    return () => {
      io.disconnect();
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="orb" ref={wrap} aria-hidden="true">
      {!fallback && <canvas ref={ref} />}
    </div>
  );
}

function Marquee({ items }: { items: string[] }) {
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marqueeTrack">
        {[0, 1].map((n) => (
          <ul key={n}>{items.map((x) => <li key={x}>{x}</li>)}</ul>
        ))}
      </div>
    </div>
  );
}

function Head({ id, title, lead, n }: { id: string; title: string; lead?: string; n: string }) {
  return (
    <div className="head" data-reveal>
      <p className="eyebrow">{n}</p>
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
        <Head id="services-title" n="01" title={t.services.title} lead={t.services.lead} />
        <div className="offers">
          {offers.map(({ key, o, cls }) => (
            <article key={key} className={`offer lit ${cls}`} data-reveal style={{ "--rd": `${offers.findIndex((x) => x.key === key) * 140}ms` } as React.CSSProperties}>
              <span className="offerNo" aria-hidden="true">{key === "teams" ? "A" : "B"}</span>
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
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); }),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    items.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [t]);

  return (
    <section id="work" className="section sectionTint" aria-labelledby="work-title">
      <div className="wrap">
        <Head id="work-title" n="02" title={t.work.title} lead={t.work.lead} />
        <div className="workSplit">
          <nav className="workIndex" aria-label={t.work.title}>
            <ol>
              {t.work.projects.map((p, i) => (
                <li key={p.id}>
                  <a href={`#project-${p.id}`} className={i === active ? "on" : undefined} aria-current={i === active ? "true" : undefined}>
                    <span>{String(i + 1).padStart(2, "0")}</span>{p.name}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <ul className="projects">
            {t.work.projects.map((p, i) => {
              const img = IMAGES[p.id];
              return (
                <li key={p.id} id={`project-${p.id}`} className="project" data-reveal data-i={i} ref={(el) => { items.current[i] = el; }}>
                  <a className="projectShot" href={img.link} target="_blank" rel="noreferrer" aria-label={`${t.work.visit} ${p.name}`}>
                    <img src={img.src} alt={`${p.name}`} width={1600} height={1000} loading="lazy" decoding="async" />
                  </a>
                  <div className="projectText">
                    <p className="tag">{p.own ? t.work.own : t.work.client}</p>
                    <h3>{p.name}</h3>
                    <p className="kind">{p.kind}</p>
                    <p className="summary">{p.summary}</p>
                    {p.facts.length > 0 && <ul className="facts">{p.facts.map((f) => <li key={f}>{f}</li>)}</ul>}
                    <a className="link" href={img.link} target="_blank" rel="noreferrer">{t.work.visit} {host(img.link)}</a>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Process({ t }: { t: Copy }) {
  return (
    <section id="process" className="section" aria-labelledby="process-title">
      <div className="wrap">
        <Head id="process-title" n="03" title={t.process.title} />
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
          <p className="eyebrow">04</p>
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
          <p className="eyebrow">05</p>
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
