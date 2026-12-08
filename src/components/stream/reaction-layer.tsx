import { useEffect, useRef, type CSSProperties } from 'react';
import { Diamond, Flame, Heart, PartyPopper, Rocket, Star, TrainFront, Users, Zap } from 'lucide-react';
import type { StreamReaction } from '@/lib/stream/model';
export function ReactionLayer({ reaction, animate }: { reaction: StreamReaction | null; animate: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!reaction || !animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    let reset: (() => void) | undefined;
    void import('canvas-confetti').then(({ default: confetti }) => {
      if (cancelled || !root.current) return;
      const rect = root.current.getBoundingClientRect();
      const origin = { x: (rect.left + 12) / window.innerWidth, y: (rect.top + rect.height * .55) / window.innerHeight };
      const styles = getComputedStyle(root.current);
      // canvas-confetti expects hex colors; resolve semantic OKLCH tokens through the browser's color engine.
      const swatch = document.createElement('canvas');
      swatch.width = 1; swatch.height = 1;
      const colorContext = swatch.getContext('2d', { willReadFrequently: true });
      if (!colorContext) return;
      const colors = ['--primary', '--gold', '--mod', '--violet', '--foreground'].map(token => {
        colorContext.clearRect(0, 0, 1, 1);
        colorContext.fillStyle = styles.getPropertyValue(token).trim();
        colorContext.fillRect(0, 0, 1, 1);
        return '#' + Array.from(colorContext.getImageData(0, 0, 1, 1).data).slice(0, 3).map(value => value.toString(16).padStart(2, '0')).join('');
      });
      const canvas = document.createElement('canvas');
      canvas.className = 'reaction-canvas'; document.body.appendChild(canvas);
      const fire = confetti.create(canvas, { resize: true, useWorker: true });
      reset = () => { fire.reset(); canvas.remove(); };
      const bits = reaction.kind === 'bits';
      void fire({ particleCount: bits ? 75 : 120, angle: 55, spread: 85, startVelocity: 40, gravity: .7, ticks: 190, scalar: bits ? 1.7 : .9, origin, colors, shapes: bits ? ['square'] : ['square', 'circle'], disableForReducedMotion: true });
      void fire({ particleCount: 55, angle: 130, spread: 65, startVelocity: 30, gravity: .65, ticks: 170, origin: { x: (rect.right - 12) / window.innerWidth, y: origin.y }, colors, disableForReducedMotion: true });
    });
    return () => { cancelled = true; reset?.(); };
  }, [reaction, animate]);
  const Icon = reaction?.kind === 'bits' ? Diamond : reaction?.kind === 'raid' ? Rocket : reaction?.kind === 'sub' ? Star : reaction?.kind === 'follow' ? Heart : PartyPopper;
  return <div ref={root} className={`reaction-layer ${animate ? '' : 'no-motion'}`} aria-live="polite">
    {reaction && <div key={reaction.id} className={`reaction-scene reaction-${reaction.kind}`}>
      {reaction.kind === 'hype' ? <div className="hype-train">
        <div className="train-announcement"><Flame size={15}/><strong>TREN DEL HYPE</strong><span>NIVEL {reaction.level}</span>{reaction.test && <small>PRUEBA</small>}</div>
        <div className="train-track"><div className="locomotive"><TrainFront size={34}/><span>YC</span><i/><i/></div>{[0,1,2].map(i => <div className="train-wagon" key={i} style={{ '--wagon-index': i } as CSSProperties}><div className="wagon-cargo">{i === 0 ? <Diamond/> : i === 1 ? <Star/> : <Flame/>}</div><i/><i/></div>)}</div>
        <div className="hype-meter"><i style={{ width: `${reaction.progress}%` }}/></div>
      </div> : <>
        <div className="reaction-emblem"><Icon size={38}/></div>
        {reaction.kind === 'gg' && <PartyPopper className="confetti-horn" size={48}/>}
        {reaction.kind === 'bits' && <div className="bits-shower">{Array.from({length: 12}, (_,i) => <Diamond key={i} style={{ '--particle-index': i } as CSSProperties}/>)}</div>}
        {reaction.kind === 'raid' && <div className="raid-fleet">{[0,1,2,3,4].map(i => <Rocket key={i} style={{ '--particle-index': i } as CSSProperties}/>)}</div>}
        <div className="reaction-copy"><span>{reaction.test ? 'PRUEBA · ' : ''}{reaction.kind === 'gg' ? '¡BIEN JUGADO!' : reaction.kind === 'bits' ? `${reaction.amount.toLocaleString('es')} BITS` : reaction.kind === 'raid' ? `RAID · ${reaction.amount.toLocaleString('es')} PERSONAS` : reaction.kind === 'sub' ? reaction.amount > 0 ? `${reaction.amount} SUSCRIPCIONES REGALADAS` : 'NUEVA SUSCRIPCIÓN' : 'NUEVO SEGUIDOR'}</span><strong>{reaction.kind === 'gg' ? 'GG!' : reaction.name}</strong><small>{reaction.kind === 'raid' ? <><Users size={12}/> ¡Bienvenida, tripulación!</> : reaction.kind === 'gg' ? reaction.name : <><Zap size={12}/> Calabaza Crew</>}</small></div>
      </>}
    </div>}
  </div>;
}
