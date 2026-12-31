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
      <Aurora />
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

/** The night sky behind the whole page: stars and three layered aurora curtains, drawn by a small
    fragment shader at reduced resolution. The curtains lean toward the pointer, lift as you scroll
    down and calm down so text stays readable. Without WebGL the CSS night gradient shows instead;
    with reduced motion it draws a single still frame. */
const VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uScroll;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.0; a *= 0.5; } return v; }

void main(){
  vec2 frag = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 uv = vec2(frag.x * asp, frag.y);
  float t = uTime;

  vec3 sky = mix(vec3(0.016, 0.022, 0.06), vec3(0.03, 0.05, 0.12), pow(1.0 - frag.y, 1.6));
  sky += vec3(0.0, 0.045, 0.05) * smoothstep(0.4, 0.0, frag.y);

  vec2 g = uv * 80.0; vec2 id = floor(g); vec2 f = fract(g) - 0.5;
  float h = hash(id);
  float star = step(0.986, h) * smoothstep(0.26, 0.0, length(f + (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.5));
  star *= 0.55 + 0.45 * sin(t * (0.8 + h * 3.0) + h * 40.0);
  sky += vec3(0.78, 0.88, 1.0) * star;

  vec3 aur = vec3(0.0);
  for (int i = 0; i < 3; i++){
    float fi = float(i);
    float x = uv.x * 1.25 + fi * 2.7 + (uMouse.x - 0.5) * 0.55;
    float drift = t * (0.045 + fi * 0.018);
    float base = 0.60 + fi * 0.07 + (fbm(vec2(x * 0.9 + drift, fi * 3.0)) - 0.5) * 0.44 - uScroll * 0.4 + (uMouse.y - 0.5) * 0.06;
    float d = frag.y - base;
    float rays = fbm(vec2(x * 13.0 + fi * 7.0, t * 0.07));
    float curtain = smoothstep(-0.012, 0.02, d) * exp(-max(d, 0.0) * (3.0 + fi));
    curtain += exp(d * 22.0) * step(d, 0.0) * 0.1;
    float inten = curtain * (0.3 + 1.0 * rays);
    vec3 c = mix(vec3(0.22, 1.0, 0.62), vec3(0.16, 0.78, 0.95), smoothstep(0.0, 0.25, d));
    c = mix(c, vec3(0.62, 0.42, 1.0), smoothstep(0.12, 0.6, d) * (0.55 + 0.2 * fi));
    aur += c * inten * (0.58 - fi * 0.11);
  }
  float calm = mix(1.0, 0.5, clamp(uScroll, 0.0, 1.0));
  vec3 col = sky + aur * calm * 0.95;
  col *= 1.0 - 0.28 * pow(length(frag - 0.5) * 1.15, 2.0);
  gl_FragColor = vec4(col, 1.0);
}`;

function Aurora() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) { cv.style.display = "none"; return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src); gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { cv.style.display = "none"; return; }
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.style.display = "none"; return; }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes"), uTime = gl.getUniformLocation(prog, "uTime");
    const uMouse = gl.getUniformLocation(prog, "uMouse"), uScroll = gl.getUniformLocation(prog, "uScroll");

    let raf = 0, mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5;
    const t0 = performance.now();
    const size = () => {
      const k = window.innerWidth < 700 ? 0.4 : 0.5;
      cv.width = Math.max(2, Math.round(window.innerWidth * k));
      cv.height = Math.max(2, Math.round(window.innerHeight * k));
      gl.viewport(0, 0, cv.width, cv.height);
    };
    const render = () => {
      mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
      gl.uniform2f(uRes, cv.width, cv.height);
      gl.uniform1f(uTime, reduce ? 14 : (performance.now() - t0) / 1000);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform1f(uScroll, clamp01(window.scrollY / (window.innerHeight * 2.5)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = () => { render(); raf = requestAnimationFrame(loop); };
    const onMove = (e: PointerEvent) => { tx = e.clientX / window.innerWidth; ty = 1 - e.clientY / window.innerHeight; };

    size();
    window.addEventListener("resize", () => { size(); if (reduce) render(); });
    if (reduce) { render(); window.addEventListener("scroll", render, { passive: true }); return; }
    window.addEventListener("pointermove", onMove);
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); };
  }, []);

  return <canvas ref={ref} className="aurora" aria-hidden="true" />;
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
        <Orbits t={t} />
      </div>
    </section>
  );
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* The projects as planets. Each one circles a glowing core on its own tilted orbit, and is lit from
   the core: the bright side always faces it. The scene is projected by hand (rotation matrices plus
   perspective) so planets can pass in front of and behind the core, rings fade where they are
   far away, and the pointer and scroll turn the whole system. Hover a planet to slow it down. */
const BODIES = [
  { id: "proarda", r: 0.34, inc: 0.38, node: 0.3, w: 0.34, ph: 0.4, size: 92, ring: "94, 242, 180" },
  { id: "udomi", r: 0.5, inc: 0.62, node: 2.2, w: 0.25, ph: 2.3, size: 86, ring: "169, 140, 255" },
  { id: "dwell", r: 0.64, inc: 0.22, node: 4.4, w: 0.19, ph: 3.9, size: 76, ring: "55, 210, 220" },
  { id: "kdrive", r: 0.78, inc: 0.82, node: 1.1, w: 0.15, ph: 5.2, size: 80, ring: "255, 200, 107" },
  { id: "oa", r: 0.92, inc: 0.46, node: 3.4, w: 0.11, ph: 1.2, size: 70, ring: "94, 242, 180" },
] as const;

function Orbits({ t }: { t: Copy }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const planets = useRef<(HTMLAnchorElement | null)[]>([]);

  useEffect(() => {
    const el = box.current, cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, raf = 0, visible = true;
    let speed = 1, targetSpeed = 1, px = 0, py = 0, tpx = 0, tpy = 0, last = performance.now();
    const angles: number[] = BODIES.map((b) => b.ph);

    const resize = () => {
      W = el.getBoundingClientRect().width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = cv.height = Math.round(W * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Point on orbit i at angle th, through the orbit's own tilt, then the camera (yaw, pitch).
    const place = (i: number, th: number, yaw: number, pitch: number) => {
      const b = BODIES[i];
      const R = b.r * W * 0.46;
      let x = R * Math.cos(th), y = R * Math.sin(th), z = 0;
      const ci = Math.cos(b.inc), si = Math.sin(b.inc);
      [y, z] = [y * ci - z * si, y * si + z * ci];
      const cn = Math.cos(b.node), sn = Math.sin(b.node);
      [x, y] = [x * cn - y * sn, x * sn + y * cn];
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      [x, y] = [x * cy - y * sy, x * sy + y * cy];
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      [y, z] = [y * cp - z * sp, y * sp + z * cp];
      const F = W * 1.6;
      const s = F / (F - z);
      return { x: W / 2 + x * s, y: W / 2 + y * s, z: z / (W * 0.46), s };
    };

    const draw = (dt: number) => {
      speed += (targetSpeed - speed) * 0.08;
      px += (tpx - px) * 0.06; py += (tpy - py) * 0.06;
      const sc = clamp01(window.scrollY / (window.innerHeight * 0.9));
      const yaw = -0.55 + px * 0.3 + Math.sin(performance.now() / 11000) * 0.12;
      const pitch = lerp(1.1, 0.62, sc) + py * 0.1;

      ctx.clearRect(0, 0, W, W);
      BODIES.forEach((b, i) => {
        angles[i] += b.w * dt * speed;
        // Ring, split into the near half (bright) and far half (faint).
        const near = new Path2D(), far = new Path2D();
        const N = 96;
        for (let k = 0; k < N; k++) {
          const p1 = place(i, (k / N) * Math.PI * 2, yaw, pitch);
          const p2 = place(i, ((k + 1) / N) * Math.PI * 2, yaw, pitch);
          const path = p1.z + p2.z > 0 ? near : far;
          path.moveTo(p1.x, p1.y); path.lineTo(p2.x, p2.y);
        }
        ctx.lineCap = "round";
        ctx.strokeStyle = `rgba(${b.ring}, 0.13)`; ctx.lineWidth = 1; ctx.stroke(far);
        ctx.strokeStyle = `rgba(${b.ring}, 0.12)`; ctx.lineWidth = 6; ctx.stroke(near);
        ctx.strokeStyle = `rgba(${b.ring}, 0.55)`; ctx.lineWidth = 1.5; ctx.stroke(near);

        const pos = place(i, angles[i], yaw, pitch);
        const node = planets.current[i];
        if (node) {
          const half = b.size / 2;
          node.style.transform = `translate3d(${(pos.x - half).toFixed(1)}px, ${(pos.y - half).toFixed(1)}px, 0) scale(${(pos.s * W / 640).toFixed(3)})`;
          node.style.zIndex = String(Math.round(1000 + pos.z * 400));
          // The bright side faces the core, which sits at the centre of the box.
          const dx = W / 2 - pos.x, dy = W / 2 - pos.y, d = Math.hypot(dx, dy) || 1;
          node.style.setProperty("--lx", `${50 + (dx / d) * 30}%`);
          node.style.setProperty("--ly", `${50 + (dy / d) * 30}%`);
          node.style.setProperty("--dim", String(0.62 + 0.38 * clamp01((pos.z + 1) / 2)));
        }
      });
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) { raf = 0; return; }
      draw(dt);
      raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      tpx = (e.clientX / window.innerWidth - 0.5) * 2;
      tpy = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const slow = () => { targetSpeed = 0.1; };
    const fast = () => { targetSpeed = 1; };

    resize();
    window.addEventListener("resize", resize);
    const nodes = planets.current.filter((n): n is HTMLAnchorElement => !!n);
    nodes.forEach((n) => {
      n.addEventListener("pointerenter", slow); n.addEventListener("pointerleave", fast);
      n.addEventListener("focus", slow); n.addEventListener("blur", fast);
    });

    if (reduce) {
      draw(0);
      window.addEventListener("scroll", () => draw(0), { passive: true });
    } else {
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) window.addEventListener("pointermove", onMove);
      const io = new IntersectionObserver(([en]) => {
        visible = en.isIntersecting;
        if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      });
      io.observe(el);
      raf = requestAnimationFrame(frame);
      return () => {
        io.disconnect();
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onMove);
        cancelAnimationFrame(raf);
        nodes.forEach((n) => {
          n.removeEventListener("pointerenter", slow); n.removeEventListener("pointerleave", fast);
          n.removeEventListener("focus", slow); n.removeEventListener("blur", fast);
        });
      };
    }
    return () => window.removeEventListener("resize", resize);
  }, []);

  return (
    <div className="orbit" ref={box}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="sun" aria-hidden="true" />
      {BODIES.map((b, i) => {
        const project = t.work.projects.find((p) => p.id === b.id)!;
        return (
          <a
            key={b.id}
            ref={(n) => { planets.current[i] = n; }}
            href={`#project-${b.id}`}
            className="planet"
            style={{ width: b.size, height: b.size } as React.CSSProperties}
            aria-label={`${project.name}: ${project.kind}`}
          >
            <img src={IMAGES[b.id].src} alt="" width={160} height={100} decoding="async" />
            <span className="shade" />
            <span className="planetLabel">{project.name}</span>
          </a>
        );
      })}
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
