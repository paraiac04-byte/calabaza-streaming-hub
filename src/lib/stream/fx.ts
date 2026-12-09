import confetti from "canvas-confetti";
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
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)] as T;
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
  const r = o.from, y = r ? Math.min(.95, (r.top + r.height * .8) / innerHeight) : .9;
  const l = { x: r ? r.left / innerWidth : .1, y }, rt = { x: r ? r.right / innerWidth : .9, y };
  if (name === "confetti") { const c = { gravity: .9, scalar: 1.5, ticks: 280, spread: 70, startVelocity: 40, particleCount: 110 }; void confetti({ ...c, angle: 65, origin: l }); void confetti({ ...c, angle: 115, origin: rt }); }
  if (name === "coins") { const shapes = ["🪙","💎","💰"].map(text => confetti.shapeFromText({ text, scalar: 3 })); void confetti({ particleCount: 60, spread: 120, startVelocity: 35, gravity: 1.1, scalar: 3, shapes, origin: { x: ((r?.left ?? 0) + (r?.width ?? innerWidth) / 2) / innerWidth, y: r ? r.top / innerHeight : .2 } }); }
  if (name === "fireworks") for (let i = 0; i < 6; i++) setTimeout(() => void confetti({ particleCount: 80, spread: 360, startVelocity: 28, gravity: .6, ticks: 90, origin: { x: .15 + Math.random() * .7, y: .1 + Math.random() * .4 } }), i * 350);
  if (name === "rain" || name === "burst") particles(name, o.img);
  if (name === "shake") document.body.animate([{ transform: "translate(0)" },{ transform: "translate(-14px,8px)" },{ transform: "translate(12px,-10px)" },{ transform: "translate(0)" }], { duration: 450, iterations: 2 });
  if (name === "flash") { const f = document.createElement("div"); Object.assign(f.style, { position: "fixed", inset: "0", background: "#fff", zIndex: "70", pointerEvents: "none" }); document.body.append(f); f.animate([{ opacity: .8 }, { opacity: 0 }], 600).onfinish = () => f.remove(); }
}
export const emoteUrl = (id: string) => `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(id)}/default/dark/3.0`;
