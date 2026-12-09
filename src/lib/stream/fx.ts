import canvasConfetti from "canvas-confetti";

export const FX = [["none","Ninguno"],["confetti","Serpentinas"],["fireworks","Fuegos artificiales"],["coins","Lluvia de gemas"],["rain","Lluvia"],["burst","Explosión"],["shake","Temblor"],["flash","Destello"]] as const;
export const SOUND_LABELS = [["none","Ninguno"],["fanfare","Fanfarria"],["coin","Moneda"],["pop","Pop"],["horn","Cuerno"],["laser","Láser"],["tada","Tadá"]] as const;
export const SOUNDS = ["none","fanfare","coin","pop","horn","laser","tada"] as const;

type Note = [number, number, number, OscillatorType?];
const S: Record<string, Note[]> = {
  fanfare: [[523,0,.15],[659,.15,.15],[784,.3,.15],[1047,.45,.5]],
  coin: [[988,0,.08],[1319,.08,.35]],
  pop: [[400,0,.08],[800,.05,.1]],
  horn: [[196,0,.6,"sawtooth"],[247,0,.6,"sawtooth"]],
  laser: [[1500,0,.08,"sawtooth"],[900,.08,.08,"sawtooth"],[400,.16,.15,"sawtooth"]],
  tada: [[392,0,.1],[523,.1,.1],[659,.2,.1],[784,.3,.6]],
};

let ac: AudioContext | undefined;
export function playSound(name: string, volume = 60) {
  if (!name || name === "none" || typeof window === "undefined") return;
  const v = Math.max(0, Math.min(100, volume)) / 100;
  try {
    if (/^(https?:|data:|\/)/.test(name)) { const a = new Audio(name); a.volume = v; void a.play(); return; }
    ac = ac ?? new AudioContext();
    const t = ac.currentTime;
    for (const [f, start, dur, type] of S[name] ?? []) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type ?? "square"; o.frequency.value = f;
      g.gain.setValueAtTime(v * .25, t + start); g.gain.exponentialRampToValueAtTime(.001, t + start + dur);
      o.connect(g).connect(ac.destination); o.start(t + start); o.stop(t + start + dur);
    }
  } catch { /* el navegador puede bloquear audio hasta que haya interacción */ }
}

type ConfettiOptions = {
  count: number;
  spread: number;
  angle?: number;
  startVelocity: number;
  gravity: number;
  position: { x: number; y: number };
  colors: string[];
  shapes: string[];
  scalar: number;
  zIndex: number;
};
type FireworksOptions = {
  background: string;
  colors: string[];
  sounds: boolean;
  rate: { min: number; max: number };
  speed: { min: number; max: number };
  minHeight: { min: number; max: number };
};
type FireworksInstance = { stop: () => void; pause?: () => void; play?: () => void };
type TsparticlesWindow = Window & {
  confetti?: (options: ConfettiOptions) => Promise<unknown>;
  fireworks?: (options: FireworksOptions) => Promise<FireworksInstance | undefined>;
};

const CDN_VERSION = "4.6.0";
const bundleLoads: Partial<Record<"confetti" | "fireworks", Promise<boolean>>> = {};

function loadTsparticlesBundle(kind: "confetti" | "fireworks"): Promise<boolean> {
  const w = window as TsparticlesWindow;
  if (typeof w[kind] === "function") return Promise.resolve(true);
  if (bundleLoads[kind]) return bundleLoads[kind]!;

  bundleLoads[kind] = new Promise<boolean>((resolve) => {
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://cdn.jsdelivr.net/npm/@tsparticles/${kind}@${CDN_VERSION}/tsparticles.${kind}.bundle.min.js`;
    script.onload = () => resolve(typeof (window as TsparticlesWindow)[kind] === "function");
    script.onerror = () => {
      delete bundleLoads[kind];
      script.remove();
      resolve(false);
    };
    document.head.append(script);
  });
  return bundleLoads[kind]!;
}

const COLORS = ["#ff8a00", "#ffb703", "#8b5cf6", "#ec4899", "#ffffff"];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)] as T;

function legacyConfettiBurst(x: number, y: number) {
  const base = { gravity: .9, scalar: 1.5, ticks: 260, spread: 75, startVelocity: 42, particleCount: 95, colors: COLORS, zIndex: 80 };
  void canvasConfetti({ ...base, angle: 65, origin: { x, y } });
  void canvasConfetti({ ...base, angle: 115, origin: { x, y } });
}

function playPremiumConfetti(x: number, y: number) {
  void loadTsparticlesBundle("confetti").then((loaded) => {
    const api = (window as TsparticlesWindow).confetti;
    if (!loaded || !api) { legacyConfettiBurst(x, y); return; }
    const options: ConfettiOptions = {
      count: 115,
      spread: 78,
      startVelocity: 48,
      gravity: .85,
      position: { x: x * 100, y: y * 100 },
      colors: COLORS,
      shapes: ["square", "star", "circle"],
      scalar: 1.25,
      zIndex: 80,
    };
    return api(options).catch(() => legacyConfettiBurst(x, y));
  }).catch(() => legacyConfettiBurst(x, y));
}

function playPremiumFireworks() {
  void loadTsparticlesBundle("fireworks").then(async (loaded) => {
    const api = (window as TsparticlesWindow).fireworks;
    if (!loaded || !api) throw new Error("tsParticles fireworks bundle unavailable");
    const instance = await api({
      background: "transparent",
      colors: COLORS,
      sounds: false,
      rate: { min: 2, max: 4 },
      speed: { min: 12, max: 26 },
      minHeight: { min: 10, max: 30 },
    });
    if (instance) window.setTimeout(() => instance.stop(), 4800);
    else throw new Error("tsParticles fireworks instance unavailable");
  }).catch(() => {
    for (let i = 0; i < 6; i++) {
      window.setTimeout(() => {
        void canvasConfetti({
          particleCount: 75,
          spread: 360,
          startVelocity: 30,
          gravity: .65,
          ticks: 110,
          colors: COLORS,
          zIndex: 80,
          origin: { x: .15 + Math.random() * .7, y: .12 + Math.random() * .38 },
        });
      }, i * 350);
    }
  });
}

function particles(kind: "rain" | "burst", img?: string) {
  const n = kind === "rain" ? 40 : 28, W = innerWidth, H = innerHeight;
  for (let i = 0; i < n; i++) {
    const el = document.createElement(img ? "img" : "span");
    if (img) { (el as HTMLImageElement).src = img; el.style.width = "44px"; } else { el.textContent = pick(["🎉","⭐","💜","🔥","✨"]); el.style.fontSize = "36px"; }
    Object.assign(el.style, { position: "fixed", zIndex: "60", pointerEvents: "none", left: "0", top: "0" });
    const a = Math.random() * 6.28, d = 150 + Math.random() * 450;
    const from = kind === "rain" ? [Math.random() * W, -60] : [W / 2, H / 2];
    const to = kind === "rain" ? [from[0]! + (Math.random() - .5) * 120, H + 60] : [from[0]! + Math.cos(a) * d, from[1]! + Math.sin(a) * d];
    document.body.append(el);
    el.animate([{ transform: `translate(${from[0]}px,${from[1]}px) rotate(0)`, opacity: 1 }, { transform: `translate(${to[0]}px,${to[1]}px) rotate(${Math.random() * 540}deg)`, opacity: kind === "burst" ? 0 : 1 }], { duration: 1800 + Math.random() * 1500, delay: Math.random() * (kind === "rain" ? 1200 : 150), easing: "cubic-bezier(.3,.6,.6,1)", fill: "both" }).onfinish = () => el.remove();
  }
}

export function runEffect(name: string, o: { from?: DOMRect | undefined; img?: string | undefined } = {}) {
  if (!name || name === "none" || typeof window === "undefined") return;
  const r = o.from;
  const y = r ? Math.min(.95, (r.top + r.height * .8) / innerHeight) : .9;
  const x = r ? (r.left + r.width / 2) / innerWidth : .5;
  if (name === "confetti") playPremiumConfetti(x, y);
  if (name === "coins") {
    const shapes = ["🪙","💎","💰"].map(text => canvasConfetti.shapeFromText({ text, scalar: 3 }));
    void canvasConfetti({ particleCount: 60, spread: 120, startVelocity: 35, gravity: 1.1, scalar: 3, shapes, origin: { x, y: r ? r.top / innerHeight : .2 }, zIndex: 80 });
  }
  if (name === "fireworks") playPremiumFireworks();
  if (name === "rain" || name === "burst") particles(name, o.img);
  if (name === "shake") document.body.animate([{ transform: "translate(0)" },{ transform: "translate(-14px,8px)" },{ transform: "translate(12px,-10px)" },{ transform: "translate(0)" }], { duration: 450, iterations: 2 });
  if (name === "flash") { const f = document.createElement("div"); Object.assign(f.style, { position: "fixed", inset: "0", background: "#fff", zIndex: "70", pointerEvents: "none" }); document.body.append(f); f.animate([{ opacity: .8 }, { opacity: 0 }], 600).onfinish = () => f.remove(); }
}
export const emoteUrl = (id: string) => `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(id)}/default/dark/3.0`;
