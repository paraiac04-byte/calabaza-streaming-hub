import { FX, SOUNDS, SOUND_LABELS, playSound, runEffect } from "@/lib/stream/fx";
import { useState, type ReactNode, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import {
  LayoutDashboard,
  MessageSquare,
  Trophy,
  Users,
  Palette,
  Settings2,
  Radio,
  ArrowUpRight,
  ExternalLink,
  Copy,
  ChevronRight,
  ChevronDown,
  Bell,
  Save,
  RotateCcw,
  Pause,
  Play,
  Monitor,
  Shield,
  HelpCircle,
  Flame,
  Target,
  Sparkles,
  Eye,
  Check,
  Unplug,
  Pin,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import emblem from "@/assets/stream-emblem.asset.json";
import { defaults, normalizeSettings, type Settings, type ReactionKind } from "@/lib/stream/model";
import { useSettings } from "@/lib/stream/use-settings";
import { useTwitchEvents } from "@/lib/stream/use-events";
import { Overlay } from "./overlay";
type Tab =
  | "Panel general"
  | "Chat en directo"
  | "Donantes"
  | "Comunidad"
  | "Apariencia"
  | "Integraciones"
  | "Configuración";
const navigation = [
  { name: "Panel general" as Tab, icon: LayoutDashboard },
  { name: "Chat en directo" as Tab, icon: MessageSquare },
  { name: "Donantes" as Tab, icon: Trophy },
  { name: "Comunidad" as Tab, icon: Users },
  { name: "Apariencia" as Tab, icon: Palette },
  { name: "Integraciones" as Tab, icon: Unplug },
  { name: "Configuración" as Tab, icon: Settings2 },
];
function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <Button
      className={`toggle ${checked ? "on" : ""}`}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
    >
      <i />
    </Button>
  );
}
function Section({
  title,
  icon,
  children,
  tag,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  tag?: string;
}) {
  const [expanded, setExpanded] = useState(
    title === "Módulos del overlay" || title === "Tu canal" || title === "Formato de OBS",
  );
  return (
    <section className={`settings-section ${expanded ? "is-expanded" : ""}`}>
      <button
        type="button"
        className="settings-title"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="settings-title-main">
          {icon}
          <span>{title}</span>
        </span>
        <span className="settings-title-meta">
          {tag && <small>{tag}</small>}
          <ChevronDown className="settings-chevron" size={16} />
        </span>
      </button>
      {expanded && <div className="settings-content">{children}</div>}
    </section>
  );
}
function SoundPicker({ value, onChange, volume }: { value: string; onChange: (v: string) => void; volume: number }) {
  const preset = (SOUNDS as readonly string[]).includes(value) ? value : "custom";
  return <div className="sound-picker">
    <select value={preset} onChange={e => onChange(e.target.value === "custom" ? "https://" : e.target.value)}>{SOUND_LABELS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}<option value="custom">Propio (URL o archivo)…</option></select>
    {preset === "custom" && <>
      <input placeholder="https://…/sonido.mp3" value={value.startsWith("data:") ? "(archivo subido)" : value} onChange={e => onChange(e.target.value)}/>
      <input type="file" accept="audio/*" onChange={e => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 400000) { alert("Máximo 400 KB: usa un clip corto."); return; } const r = new FileReader(); r.onload = () => onChange(String(r.result)); r.readAsDataURL(f); }}/>
    </>}
    <Button variant="ghost" size="sm" onClick={() => playSound(value, volume)}>▶</Button>
  </div>;
}
export function Dashboard() {
  const {
    settings: s,
    setSettings,
    overlayId,
    userId,
    profile,
    setProfile,
    error,
    loading,
    save,
  } = useSettings();
  const alerts = useTwitchEvents(userId, overlayId);
  const [tab, setTab] = useState<Tab>("Panel general");
  const [previewLayout, setPreviewLayout] = useState<"vertical" | "horizontal">("vertical");
  const [previewBrand, setPreviewBrand] = useState(false);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  function testReaction(kind: ReactionKind) {
    void alerts.publish({ id: crypto.randomUUID(), kind, name: "Calabaza Crew", amount: kind === "bits" ? 500 : kind === "raid" ? 128 : kind === "sub" ? 5 : 0, level: 3, progress: 72, test: true });
  }
  const dirty = useRef(false);
  useEffect(() => {
    if (!dirty.current || loading || !overlayId) return;
    const timer = setTimeout(() => { dirty.current = false; void persist(); }, 1500);
    return () => clearTimeout(timer);
  }, [s]);
  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((prev) =>
      normalizeSettings({
        ...prev,
        [key]: value,
        ...(key === "goalCurrent" || key === "goalTarget" ? { goalManual: true } : {}),
      }),
    );
    dirty.current = true;
    setNotice("");
  }
  async function persist() {
    setSaving(true);
    try {
      await save();
      setNotice("Configuración guardada. Tu overlay se ha actualizado.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  }
  function overlayUrl(resourceId = overlayId, layout: "vertical" | "horizontal" = previewLayout, showBrand = previewBrand) {
    const url = new URL("/overlay", window.location.origin);
    if (resourceId) url.searchParams.set("id", resourceId);
    else url.searchParams.set("demo", JSON.stringify(s));
    url.searchParams.set("layout", layout);
    url.searchParams.set("brand", showBrand ? "1" : "0");
    return url.toString();
  }
  async function copy(layout: "vertical" | "horizontal" = previewLayout, showBrand = previewBrand) {
    if (!userId) {
      setNotice("Inicia sesión en este panel para generar tu recurso privado de OBS. No tendrás que iniciar sesión dentro de OBS.");
      return;
    }
    try {
      const resourceId = overlayId || await save();
      const resourceUrl = overlayUrl(resourceId, layout, showBrand);
      await navigator.clipboard.writeText(resourceUrl);
      setCopied(true);
      setNotice("Recurso de OBS copiado. Esta URL es pública para el navegador de OBS y no solicita iniciar sesión.");
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "No se pudo generar el recurso de OBS.");
    }
  }
  const show = (...tabs: Tab[]) => tab === "Panel general" || tabs.includes(tab);
  const modules = [
    {
      key: "chat" as const,
      name: "Chat en directo",
      detail: "El protagonista de tu directo",
      icon: MessageSquare,
    },
    {
      key: "donors" as const,
      name: "Destacados del mes",
      detail: "Bits, subs, chat y emotes en rotación",
      icon: Trophy,
    },
    {
      key: "question" as const,
      name: "Pregunta del directo",
      detail: "Dale conversación a la comunidad",
      icon: Sparkles,
    },
    {
      key: "goal" as const,
      name: "Meta de comunidad",
      detail: "Un objetivo que conseguir juntos",
      icon: Target,
    },
    {
      key: "community" as const,
      name: "Insignia de comunidad",
      detail: "Tu crew, siempre presente",
      icon: Users,
    },
  ];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <img src={emblem.url} alt="Calabaza Live" />
          <div>
            <strong>
              CALABAZA<span>LIVE</span>
            </strong>
            <small>STREAMER CONTROL</small>
          </div>
        </Link>
        <div className="nav-label">TU ESPACIO</div>
        <nav>
          {navigation.map((n, i) => (
            <Button
              key={n.name}
              variant="ghost"
              className={`nav-item ${tab === n.name ? "active" : ""}`}
              onClick={() => setTab(n.name)}
              title={n.name}
            >
              <n.icon size={17} />
              <span>{n.name}</span>
              {i === 5 && <span className="nav-count">2</span>}
            </Button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="obs-status">
            <Monitor size={20} />
            <div>
              Preparado para OBS<small>Browser Source · Vertical</small>
            </div>
          </div>
          <div className="sidebar-profile">
            <div className="avatar">YC</div>
            <div>
              <strong>{s.channel}</strong>
              <small>{userId ? "Espacio privado" : "Vista de demostración"}</small>
            </div>
            {userId && (
              <Button
                variant="ghost"
                size="icon"
                title="Cerrar sesión"
                onClick={() => supabase.auth.signOut()}
              >
                <LogOut />
              </Button>
            )}
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            Tu espacio <ChevronRight size={12} />
            <strong>{tab}</strong>
          </div>
          <div className="topbar-right">
            <span className="status-pill">
              <i className="demo-dot" />{" "}
              {s.twitch ? "TWITCH ACTIVADO" : "MODO DEMO"}
            </span>
            <Button
              variant="ghost"
              size="icon"
              title="Estado de integraciones"
              onClick={() => setTab("Integraciones")}
            >
              <Bell />
            </Button>
            <div className="avatar">YC</div>
          </div>
        </header>
        <main className="main-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">TU DIRECTO. TU COMUNIDAD.</div>
              <h1>{tab === "Panel general" ? "yosoyelcalabaza · En directo" : tab}</h1>
              <p className="page-subtitle">
                {tab === "Panel general"
                  ? "Un chat con vida. Una comunidad que se siente en casa."
                  : "Personaliza cada detalle de tu espacio en directo."}
              </p>
            </div>
            <div className="heading-actions">
              <Button onClick={() => window.open(overlayUrl(), "_blank", "noopener,noreferrer")}>
                <ExternalLink />
                Abrir overlay
              </Button>
            </div>
          </div>
          <div className="obs-setup-strip">
            <div className="obs-setup-icon"><Monitor size={21} /></div>
            <div className="obs-setup-copy">
              <strong>Tu recurso de navegador para OBS</strong>
              <span>Genera una URL pública y pégala en Fuentes → Navegador. OBS no necesitará iniciar sesión.</span>
            </div>
            <div className="obs-setup-actions">
              <span className={overlayId ? "obs-ready" : "obs-pending"}>{overlayId ? "RECURSO LISTO" : "PENDIENTE DE GENERAR"}</span>
              <Button onClick={copy} disabled={saving || loading}>
                {copied ? <Check /> : <Copy />}
                {copied ? "Copiado" : "Copiar recurso OBS"}
              </Button>
            </div>
          </div>
          {(notice || error) && (
            <div className="notice" role="status">
              {notice || error}
              {!userId && notice.includes("sesión") && (
                <>
                  {" "}
                  <Link to="/auth" className="text-primary">
                    Continuar al acceso privado →
                  </Link>
                </>
              )}
            </div>
          )}
          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-icon">
                <MessageSquare size={19} />
              </div>
              <div>
                <label>CHAT DE TWITCH</label>
                <strong>
                  {s.twitch ? "Lectura en vivo" : "Modo demo"}
                  <small>{s.twitch ? s.channel : "Sin conectar"}</small>
                </strong>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">
                <Trophy size={19} />
              </div>
              <div>
                <label>DESTACADOS</label>
                <strong>
                  Mes actual
                  <small>{userId ? "Recuento en vivo" : "Datos demo"}</small>
                </strong>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">
                <Users size={19} />
              </div>
              <div>
                <label>MÓDULOS ACTIVOS</label>
                <strong>
                  {modules.filter((m) => s[m.key]).length} <small>de 5 disponibles</small>
                </strong>
              </div>
            </div>
          </div>
          <div className="dashboard-grid">
            <section>
              <div className="section-heading">
                <h2>
                  <Eye size={16} />
                  Vista previa del overlay
                </h2>
                <span className="status-pill">
                  <i className="live-dot" /> {paused ? "ROTACIÓN PAUSADA" : "VISTA PREVIA"}
                </span>
              </div>
              <div className="preview-stage">
                <Overlay
                  settings={s}
                  layout={previewLayout}
                  showBrand={previewBrand}
                  preview
                  paused={paused}
                  overlayId={overlayId}
                  incomingEvents={alerts.events}
                  onPin={(m) => update("pinned", `${m.name}: ${m.text}`)}
                />
              </div>
              <div className="preview-tools">
                <span>
                  {previewLayout === "vertical" ? "380 × 760 px" : "680 × 430 px"} <span> · {previewBrand ? "Con banner" : "Sin banner"}</span>
                </span>
                <div>
                  <Button
                    variant="ghost"
                    size="icon"
                    title={paused ? "Reanudar rotación" : "Pausar rotación"}
                    onClick={() => setPaused((v) => !v)}
                  >
                    {paused ? <Play /> : <Pause />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Abrir vista limpia"
                    onClick={() => window.open(overlayUrl(), "_blank", "noopener,noreferrer")}
                  >
                    <ArrowUpRight />
                  </Button>
                </div>
              </div>
              <div className="reaction-tests" aria-label="Pruebas de alertas">
                {([['gg','Confeti GG'],['bits','Bits'],['hype','Tren del hype'],['raid','Raid'],['sub','Suscripción'],['follow','Seguidor']] as const).map(([kind,label]) => <Button key={kind} variant="outline" size="sm" title={`Probar ${label}`} onClick={() => testReaction(kind)}>{kind === 'gg' ? <Sparkles/> : kind === 'hype' ? <Flame/> : kind === 'bits' ? <Trophy/> : kind === 'raid' ? <Users/> : kind === 'sub' ? <Target/> : <Bell/>}{label}</Button>)}
              </div>
              <p className="preview-caption">
                <Shield size={12} />
                Los controles nunca aparecen en el overlay.
              </p>
            </section>
            <section className="settings-column">
              <div className="section-heading">
                <h2>
                  <Settings2 size={16} />
                  {tab === "Panel general" ? "Ajustes del directo" : tab}
                </h2>
                {userId ? (
                  <small>Solo tú puedes editar</small>
                ) : (
                  <Link to="/auth" className="text-primary text-xs">
                    Acceso privado <ChevronRight className="inline" size={11} />
                  </Link>
                )}
              </div>
              {show("Configuración", "Integraciones") && (
                <Section title="Tu canal" icon={<Radio />}>
                  <div className="field">
                    <label htmlFor="channel">Nombre de usuario de Twitch</label>
                    <div className="channel-input">
                      <span>@</span>
                      <input
                        id="channel"
                        value={s.channel}
                        onChange={(e) => update("channel", e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="toggle-row">
                    <div>
                      <span>Conectar chat de Twitch</span>
                      <small>Lectura pública · No envía mensajes</small>
                    </div>
                    <Toggle
                      checked={s.twitch}
                      label="Conectar chat de Twitch"
                      onChange={() => update("twitch", !s.twitch)}
                    />
                  </div>
                </Section>
              )}
              {show("Comunidad") && (
                <Section title="Pregunta del directo" icon={<Sparkles />}>
                  <div className="toggle-row"><span>Mostrar pregunta</span><Toggle checked={s.question} label="Mostrar pregunta" onChange={() => update("question", !s.question)}/></div>
                  <div className="field">
                    <label htmlFor="question">¿De qué hablamos hoy?</label>
                    <textarea
                      id="question"
                      value={s.questionText}
                      maxLength={200}
                      onChange={(e) => update("questionText", e.target.value)}
                    />
                  </div>
                </Section>
              )}
              {show("Comunidad") && (
                <Section title="Meta de comunidad" icon={<Target />} tag="ACTUALIZACIÓN MANUAL">
                  <div className="toggle-row"><span>Mostrar meta</span><Toggle checked={s.goal} label="Mostrar meta" onChange={() => update("goal", !s.goal)}/></div>
                  <div className="field">
                    <label htmlFor="goal-title">Nombre del objetivo</label>
                    <input
                      id="goal-title"
                      value={s.goalText}
                      onChange={(e) => update("goalText", e.target.value)}
                    />
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="current">Progreso actual</label>
                      <input
                        id="current"
                        type="number"
                        min="0"
                        value={s.goalCurrent}
                        onChange={(e) => update("goalCurrent", Number(e.target.value))}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="target">Objetivo</label>
                      <input
                        id="target"
                        type="number"
                        min="1"
                        value={s.goalTarget}
                        onChange={(e) => update("goalTarget", Number(e.target.value))}
                      />
                    </div>
                  </div>
                </Section>
              )}
              {show("Donantes") && (
                <Section title="Rotativa de destacados" icon={<Trophy />}>
                  <div className="range-label">
                    <label htmlFor="rotation">Duración de cada tarjeta</label>
                    <b>{s.rotation} segundos</b>
                  </div>
                  <input
                    id="rotation"
                    type="range"
                    min="3"
                    max="30"
                    value={s.rotation}
                    onChange={(e) => update("rotation", Number(e.target.value))}
                  />
                  <div className="toggle-row">
                    <div>
                      <span>Mostrar cifras</span>
                    </div>
                    <Toggle
                      checked={s.showAmounts}
                      label="Mostrar cifras"
                      onChange={() => update("showAmounts", !s.showAmounts)}
                    />
                  </div>
                  {tab === "Donantes" && (
                    <>
                      <p className="field-help">
                        Seis tarjetas del mes en curso: bits, subs regaladas, último sub, últimos bits,
                        chateador (sin bots conocidos) y emote más usado. Se cuentan mientras este panel está abierto.
                      </p>
                      <Button
                        variant="outline"
                        className="mt-3"
                        onClick={() => update("donorPaused", !s.donorPaused)}
                      >
                        {s.donorPaused ? <Play /> : <Pause />}
                        {s.donorPaused ? "Reanudar" : "Pausar rotación en OBS"}
                      </Button>
                    </>
                  )}
                </Section>
              )}
              {tab === "Panel general" && (
                <Section title="Módulos del overlay" icon={<LayoutDashboard />}>
                  {modules.map((m) => (
                    <div key={m.key} className="module-row">
                      <div className="module-icon">
                        <m.icon />
                      </div>
                      <div>
                        {m.name}
                        <small>{m.detail}</small>
                      </div>
                      <Toggle
                        label={m.name}
                        checked={s[m.key]}
                        onChange={() => update(m.key, !s[m.key])}
                      />
                    </div>
                  ))}
                </Section>
              )}
              {show("Integraciones", "Comunidad") && <Section title="Alertas y reacciones" icon={<Bell/>}>
                <div className="toggle-row"><span>Reacciones del overlay</span><Toggle checked={s.reactions} label="Reacciones del overlay" onChange={() => update("reactions", !s.reactions)}/></div>
                <div className="alert-connection"><span className="status-pill"><i className={alerts.status === 'Alertas en vivo' ? 'live-dot' : 'demo-dot'}/>{alerts.status}</span><Button variant="outline" size="sm" disabled={alerts.busy || !userId} onClick={() => void alerts.connect()}><Radio/>{alerts.busy ? 'Autorizando…' : alerts.authorized ? 'Volver a autorizar Twitch' : 'Autorizar Twitch'}</Button></div>
                {alerts.authorized && <Button variant="ghost" size="sm" onClick={alerts.toggleRunning}>{alerts.running ? <Pause/> : <Play/>}{alerts.running ? 'Detener alertas' : 'Activar alertas'}</Button>}
                {alerts.error && <p className="alert-error" role="alert">{alerts.error}</p>}
                <p className="field-help">Mantén este panel abierto para recibir bits, suscripciones, seguidores, raids y trenes del hype en OBS. Las pruebas llevan la etiqueta PRUEBA. Donaciones externas sin conectar.</p>
              </Section>}
              {show("Integraciones", "Comunidad") && <Section title="Apariencia avanzada" icon={<Bell/>}>
                <div className="field"><label>Tamaño de fuente ({s.fontSize}px)</label><input type="range" min="9" max="28" value={s.fontSize} onChange={e => update("fontSize", Number(e.target.value))}/></div>
                <div className="field"><label>Marcos</label><select value={s.frameMode} onChange={e => update("frameMode", e.target.value as Settings["frameMode"])}><option value="default">Predeterminado</option><option value="color">Color a elegir</option><option value="none">Transparente</option></select>{s.frameMode === "color" && <input type="color" value={s.frameColor} onChange={e => update("frameColor", e.target.value)}/>}</div>
                <div className="toggle-row"><span>Paneles rotativos (destacados, meta, pregunta, anuncios)</span><Toggle checked={s.rotatePanels} label="Paneles rotativos" onChange={() => update("rotatePanels", !s.rotatePanels)}/></div>
                <div className="toggle-row"><span>Luz LED en mensajes</span><Toggle checked={s.ledOn} label="Luz LED" onChange={() => update("ledOn", !s.ledOn)}/></div>
                {([["ledSub", "Sub"], ["ledVip", "VIP"], ["ledMod", "Mod"], ["ledStreamer", "Streamer"]] as const).map(([k, n]) => <div className="field" key={k}><label>Color LED {n}</label><input type="color" value={s[k]} onChange={e => update(k, e.target.value)}/></div>)}
              </Section>}
              {show("Integraciones", "Comunidad") && <Section title="Sonidos, efectos y emotes" icon={<Bell/>}>
                <div className="toggle-row"><span>Sonidos y efectos</span><Toggle checked={s.sounds} label="Sonidos y efectos" onChange={() => update("sounds", !s.sounds)}/></div>
                <div className="field"><label>Volumen ({s.soundVolume}%)</label><input type="range" min="0" max="100" value={s.soundVolume} onChange={e => update("soundVolume", Number(e.target.value))}/></div>
                <div className="field"><label>Pausa entre emotes (s)</label><input type="number" min="0" max="60" value={s.emoteCooldown} onChange={e => update("emoteCooldown", Number(e.target.value))}/></div>
                {(["gg","bits","sub","follow","raid","hype"] as const).map(k => <div className="field" key={k}><label>{k}</label>
                  <select value={s.reactionFx[k]?.fx} onChange={e => update("reactionFx", { ...s.reactionFx, [k]: { ...s.reactionFx[k]!, fx: e.target.value } })}>{FX.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
                  <SoundPicker volume={s.soundVolume} value={s.reactionFx[k]?.sound ?? "none"} onChange={v => update("reactionFx", { ...s.reactionFx, [k]: { ...s.reactionFx[k]!, sound: v } })}/>
                  <Button variant="ghost" size="sm" onClick={() => { playSound(s.reactionFx[k]!.sound, s.soundVolume); runEffect(s.reactionFx[k]!.fx); }}>Probar</Button></div>)}
                <div className="toggle-row"><span>Anuncios rotativos</span><Toggle checked={s.announceOn} label="Anuncios rotativos" onChange={() => update("announceOn", !s.announceOn)}/></div>
                <div className="field"><label htmlFor="announcements">Un anuncio por línea (usa el tiempo de rotación)</label><textarea id="announcements" rows={4} value={s.announcements} onChange={e => update("announcements", e.target.value)}/></div>
                <p className="field-help">10 emotes: escribe el nombre exacto (ej. Kappa). Al aparecer en el chat lanza su efecto y sonido. El sonido puede ser un preset o la URL de un MP3.</p>
                                {s.emoteSlots.map((slot, i) => { const set = (p: Partial<typeof slot>) => update("emoteSlots", s.emoteSlots.map((x, j) => j === i ? { ...x, ...p } : x)); return <div className="field" key={i}>
                  <input placeholder={`Emote ${i + 1}`} value={slot.name} onChange={e => set({ name: e.target.value.trim() })}/>
                  <select value={slot.fx} onChange={e => set({ fx: e.target.value })}>{FX.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
                  <SoundPicker volume={s.soundVolume} value={slot.sound} onChange={v => set({ sound: v })}/>
                  <Button variant="ghost" size="sm" onClick={() => { playSound(slot.sound, s.soundVolume); runEffect(slot.fx); }}>Probar</Button></div>; })}
              </Section>}
              {tab === "Chat en directo" && (
                <>
                  <Section title="Presentación del chat" icon={<MessageSquare />}>
                    <div className="field">
                      <label htmlFor="message-count">Mensajes visibles</label>
                      <input
                        id="message-count"
                        type="number"
                        min="1"
                        max="30"
                        value={s.maxMessages}
                        onChange={(e) => update("maxMessages", Number(e.target.value))}
                      />
                    </div>
                    <div className="segments">
                      {(["normal", "compact"] as const).map((d) => (
                        <Button
                          variant="ghost"
                          key={d}
                          className={s.density === d ? "selected" : ""}
                          onClick={() => update("density", d)}
                        >
                          {d === "normal" ? "Cómodo" : "Compacto"}
                        </Button>
                      ))}
                    </div>
                    <div className="toggle-row">
                      <span className="text-xs">Ocultar comandos (!)</span>
                      <Toggle
                        label="Ocultar comandos"
                        checked={s.hideCommands}
                        onChange={() => update("hideCommands", !s.hideCommands)}
                      />
                    </div>
                  </Section>
                  <Section title="Usuarios destacados" icon={<Flame />}>
                    <div className="field">
                      <label htmlFor="featured">Nombres separados por comas</label>
                      <input
                        id="featured"
                        value={s.featured}
                        onChange={(e) => update("featured", e.target.value)}
                      />
                    </div>
                  </Section>
                  <Section title="Mensaje fijado" icon={<Pin />}>
                    <textarea
                      aria-label="Mensaje fijado"
                      value={s.pinned}
                      onChange={(e) => update("pinned", e.target.value)}
                    />
                    <Button variant="outline" className="mt-3" onClick={() => update("pinned", "")}>
                      <RotateCcw />
                      Quitar mensaje fijado
                    </Button>
                  </Section>
                </>
              )}
              {tab === "Comunidad" && (
                <>
                  <Section title="Módulos de participación" icon={<Users />}>
                    {modules
                      .filter((m) => ["question", "goal", "community"].includes(m.key))
                      .map((m) => (
                        <div key={m.key} className="toggle-row">
                          <span className="text-xs">{m.name}</span>
                          <Toggle
                            label={m.name}
                            checked={s[m.key]}
                            onChange={() => update(m.key, !s[m.key])}
                          />
                        </div>
                      ))}
                    <div className="field">
                      <label htmlFor="badge">Insignia del evento</label>
                      <input
                        id="badge"
                        value={s.badge}
                        onChange={(e) => update("badge", e.target.value)}
                      />
                    </div>
                  </Section>
                  <Section title="Bienvenidas y recordatorios" icon={<Bell />}>
                    <div className="toggle-row">
                      <span className="text-xs">Dar la bienvenida</span>
                      <Toggle
                        label="Dar la bienvenida"
                        checked={s.welcome}
                        onChange={() => update("welcome", !s.welcome)}
                      />
                    </div>
                    <input
                      aria-label="Texto de bienvenida"
                      value={s.welcomeText}
                      onChange={(e) => update("welcomeText", e.target.value)}
                    />
                    <div className="toggle-row">
                      <span className="text-xs">Recordatorio de participación</span>
                      <Toggle
                        label="Recordatorio de participación"
                        checked={s.reminders}
                        onChange={() => update("reminders", !s.reminders)}
                      />
                    </div>
                    <input
                      aria-label="Texto de recordatorio"
                      value={s.reminderText}
                      onChange={(e) => update("reminderText", e.target.value)}
                    />
                    <div className="field-row mt-3">
                      <div className="field">
                        <label>Frecuencia (minutos)</label>
                        <input
                          aria-label="Frecuencia del recordatorio"
                          type="number"
                          min="1"
                          value={s.reminderMinutes}
                          onChange={(e) =>
                            update("reminderMinutes", Math.max(1, Number(e.target.value)))
                          }
                        />
                      </div>
                      <div className="field">
                        <label>Duración bienvenida (s)</label>
                        <input
                          aria-label="Duración bienvenida"
                          type="number"
                          min="5"
                          value={s.alertSeconds}
                          onChange={(e) =>
                            update("alertSeconds", Math.max(5, Number(e.target.value)))
                          }
                        />
                      </div>
                    </div>
                    <p className="field-help">
                      Solo aparece en el overlay. Nunca publica en Twitch.
                    </p>
                  </Section>
                </>
              )}
              {tab === "Apariencia" && (
                <>
                  <Section title="Formato de OBS" icon={<Monitor />}>
                    <div className="field">
                      <label>Distribución del chat</label>
                      <div className="layout-choice">
                        <Button type="button" variant={previewLayout === "vertical" ? "default" : "outline"} onClick={() => setPreviewLayout("vertical")}>
                          Vertical · móvil
                        </Button>
                        <Button type="button" variant={previewLayout === "horizontal" ? "default" : "outline"} onClick={() => setPreviewLayout("horizontal")}>
                          Horizontal · pantalla
                        </Button>
                      </div>
                      <p className="field-help">Vertical: chat grande arriba y módulos secundarios debajo. Horizontal: chat amplio a la derecha.</p>
                    </div>
                    <div className="toggle-row">
                      <span>Mostrar banner con el nombre del canal</span>
                      <Toggle checked={previewBrand} label="Mostrar banner superior" onChange={() => setPreviewBrand((v) => !v)} />
                    </div>
                    <div className="layout-copy-actions">
                      <Button type="button" variant="outline" onClick={() => copy("vertical", previewBrand)}>
                        <Copy /> Copiar versión vertical
                      </Button>
                      <Button type="button" variant="outline" onClick={() => copy("horizontal", previewBrand)}>
                        <Copy /> Copiar versión horizontal
                      </Button>
                    </div>
                    <div className="range-label">
                      <label htmlFor="opacity">Opacidad del fondo</label>
                      <b>{s.opacity}%</b>
                    </div>
                    <input
                      id="opacity"
                      type="range"
                      min="0"
                      max="100"
                      value={s.opacity}
                      onChange={(e) => update("opacity", Number(e.target.value))}
                    />
                  </Section>
                  <Section title="Identidad visual" icon={<Palette />}>
                    <div className="swatches">
                      {(["red", "crimson"] as const).map((c) => (
                        <Button
                          key={c}
                          title={c === "red" ? "Rojo intenso" : "Rojo carmesí"}
                          aria-label={c === "red" ? "Rojo intenso" : "Rojo carmesí"}
                          className={`swatch ${c} ${s.color === c ? "selected" : ""}`}
                          onClick={() => update("color", c)}
                        />
                      ))}
                    </div>
                    <div className="toggle-row">
                      <span className="text-xs">Animaciones y efectos neón</span>
                      <Toggle
                        label="Animaciones y efectos neón"
                        checked={s.animations}
                        onChange={() => update("animations", !s.animations)}
                      />
                    </div>
                  </Section>
                </>
              )}
              {tab === "Integraciones" && (
                <>
                  <div className="connection-box">
                    <h3>Twitch · Chat público</h3>
                    <p>
                      Activa la lectura con el nombre de tu canal. Los mensajes e insignias
                      provienen del chat público; no hacen falta claves para leerlo. La conexión se
                      confirma en el propio overlay.
                    </p>
                    <span className="status-pill">
                      {s.twitch ? "Conexión solicitada" : "Desconectado"}
                    </span>
                  </div>
                  <div className="connection-box">
                    <h3>Donaciones externas</h3>
                    <p>
                      Sin fuente conectada de StreamElements o Streamlabs. El ranking sigue siendo demo;
                      los bits, suscripciones, seguidores, raids y trenes del hype usan la autorización de Twitch de arriba.
                    </p>
                    <span className="status-pill">
                      <i className="demo-dot" />
                      Pendiente de conectar
                    </span>
                  </div>
                  <div className="connection-box">
                    <h3>Datos protegidos</h3>
                    <p>
                      El acceso privado guarda tus ajustes en Lovable Cloud. El overlay solo lee su
                      presentación, no tu perfil ni tus credenciales.
                    </p>
                    <Button variant="outline" asChild>
                      <Link to="/auth">
                        <Shield />
                        Acceso del streamer
                      </Link>
                    </Button>
                  </div>
                </>
              )}
              {tab === "Configuración" && (
                <Section title="Perfil del streamer" icon={<Shield />}>
                  <div className="field">
                    <label htmlFor="display-name">Nombre visible</label>
                    <input
                      id="display-name"
                      value={profile}
                      onChange={(e) => setProfile(e.target.value)}
                    />
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (window.confirm("¿Restaurar los ajustes predeterminados?")) {
                        setSettings(defaults);
                        setNotice("Valores restaurados. Guarda para aplicarlos al overlay.");
                      }
                    }}
                  >
                    <RotateCcw />
                    Restaurar valores
                  </Button>
                </Section>
              )}
              <div className="save-footer">
                <span>
                  {loading
                    ? "Cargando ajustes…"
                    : userId
                      ? "Cambios listos para guardar"
                      : "Demo · Cambios sin guardar"}
                </span>
                <Button size="sm" disabled={saving || loading} onClick={persist}>
                  <Save />
                  {saving ? "Guardando…" : "Guardar cambios"}
                </Button>
              </div>
            </section>
          </div>
          <footer className="fine-footer">
            <span>
              CALABAZA LIVE <span> / </span> Hecho para tu comunidad.
            </span>
            <Button variant="link" size="sm" onClick={() => setTab("Integraciones")}>
              <HelpCircle />
              Integraciones y conexión
            </Button>
          </footer>
        </main>
      </div>
    </div>
  );
}
