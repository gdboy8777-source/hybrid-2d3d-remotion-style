import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import type {CamState, CastSpec, OrbSpec, TitleSpec} from '../types';
import {C, VH, W} from '../theme';
import {project} from '../three/camera';
import {orbPos} from '../three/Character3D';
import {clamp, easeOutBack} from '../lib/math';
import {BN, HAND, MONT} from './fonts';

const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
export const clock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}`;
};
/** counter text measured from the source: cream fill (#ece6d4), thick ink outline painted *behind* the fill, Montserrat Black */
const stroke = (fs: number): CSSProperties => ({color: '#ece6d4', WebkitTextStroke: `${Math.max(2, fs * 0.2)}px ${C.ink}`, paintOrder: 'stroke fill', textShadow: `0 ${fs * 0.06}px ${fs * 0.2}px rgba(0,0,0,0.45)`});
/** "3 YEARS · 2 MONTHS · 11 DAYS": numbers big, unit words small (as in the source) */
const Ymd = ({v, fs}: {v: [number, number, number]; fs: number}) => {
  const U = ['YEARS', 'MONTHS', 'DAYS'];
  return <>{v.map((n, i) => <span key={i}><span style={{fontSize: fs * 1.3}}>{n}</span><span style={{fontSize: fs * 0.82}}> {U[i]}</span>{i < 2 && <span style={{fontSize: fs * 0.82}}> · </span>}</span>)}</>;
};

/** 2D labels pinned to 3D orbs through the same pure camera function the WebGL camera uses */
export const OrbLabels = ({cast, cam, f, u}: {cast: CastSpec[]; cam: CamState; f: number; u: number}) => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    {cast.filter((c) => c.orb).map((c, i) => {
      const o = c.orb as OrbSpec;
      const p3 = orbPos(c, u, f);
      const s = project(cam, p3);
      if (s.z > 1) return null;
      const d = Math.hypot(cam.p[0] - p3[0], cam.p[1] - p3[1], cam.p[2] - p3[2]);
      const pxm = (VH / 2) / (Math.tan((cam.fov * Math.PI) / 360) * d);
      const fs = clamp(0.1 * pxm * (o.size ?? 1), 14, 62);
      let l1: ReactNode = o.label ?? '', l2 = '';
      if (o.live) l1 = clock(o.live.from + o.live.dir * (f / 30));
      if (o.ymd) {
        l1 = <Ymd v={o.ymd} fs={fs} />;
        l2 = o.hms ?? '';
      }
      if (!l1) return null;
      return (
        <div key={i} style={{position: 'absolute', left: clamp(s.x, 330, W - 330), top: s.y + fs * 0.9 + 0.09 * pxm, transform: 'translateX(-50%)', textAlign: 'center', fontFamily: MONT, fontWeight: 900, fontSize: fs, letterSpacing: fs * 0.03, whiteSpace: 'nowrap', ...stroke(fs)}}>
          <div>{l1}</div>
          {l2 && <div style={{fontSize: fs * 0.62, fontWeight: 800, WebkitTextStroke: `${Math.max(1.5, fs * 0.12)}px ${C.ink}`}}>{l2}</div>}
        </div>
      );
    })}
  </AbsoluteFill>
);

/** kinetic title: words pop in, highlight words go crush-gold */
export const Title = ({t, f}: {t: TitleSpec; f: number}) => {
  const words = t.words.split(' ');
  const at = t.at ?? 6;
  const out = interpolate(f, [at + words.length * 4 + 70, at + words.length * 4 + 84], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', top: `${(t.y ?? 0) * 100}%`, opacity: out}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 22, maxWidth: 1500, fontFamily: MONT, fontWeight: 900, fontSize: t.size ?? 96, letterSpacing: 2, textTransform: 'uppercase'}}>
        {words.map((w, i) => {
          const k = clamp((f - at - i * 4) / 12);
          const sc = k <= 0 ? 0 : easeOutBack(k);
          const hi = t.hi?.includes(i);
          return <span key={i} style={{display: 'inline-block', transform: `scale(${sc}) translateY(${(1 - k) * 30}px)`, opacity: k, color: hi ? C.gold : '#fff', textShadow: `0 6px 24px rgba(0,0,0,0.55), 0 0 40px ${hi ? 'rgba(255,200,58,0.55)' : 'rgba(0,0,0,0)'}, 3px 3px 0 ${C.ink}, -3px -3px 0 ${C.ink}, 3px -3px 0 ${C.ink}, -3px 3px 0 ${C.ink}`}}>{w}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

export const SourceTag = ({text, f}: {text: string; f: number}) => (
  <div style={{position: 'absolute', left: 38, bottom: 34, fontFamily: MONT, fontWeight: 600, fontSize: 21, color: 'rgba(255,255,255,0.78)', opacity: clamp((f - 20) / 10), textShadow: '0 2px 8px #000'}}>{text}</div>
);

export const Caption = ({text, f}: {text: string; f: number}) => (
  <div style={{position: 'absolute', left: 0, right: 0, bottom: 92, display: 'flex', justifyContent: 'center', opacity: clamp(f / 6)}}>
    <div style={{fontFamily: `${BN}, ${MONT}`, fontWeight: 700, fontSize: 46, color: '#fff', padding: '8px 26px', borderRadius: 14, background: 'rgba(14,12,30,0.55)', textShadow: '0 2px 6px #000', maxWidth: 1500, textAlign: 'center', lineHeight: 1.25}}>{text}</div>
  </div>
);

/** 2D hand-drawn notebook insert, tilted in CSS-3D over the blurred 3D plate */
export const Notebook = ({f}: {f: number}) => {
  const rows: [string, string][] = [['chair swap', '15 days'], ['guitar case', '2 months'], ['new hoodie', '11 s'], ['lab seat', '4 s'], ['same bench', '9 s'], ['shared pen', '1 min']];
  const k = clamp(f / 14);
  return (
    <AbsoluteFill style={{background: 'rgba(10,10,30,0.55)', backdropFilter: 'blur(14px)', perspective: 1600, alignItems: 'center', justifyContent: 'center', opacity: k}}>
      <div style={{width: 1180, height: 700, background: 'linear-gradient(100deg,#f6efd8,#efe5c4)', borderRadius: 10, transform: `rotateX(${24 - k * 6}deg) rotateZ(-3deg) translateY(${(1 - k) * 80}px)`, boxShadow: '0 60px 90px rgba(0,0,0,0.55), inset 0 0 80px rgba(120,90,40,0.18)', padding: '52px 70px', fontFamily: HAND, fontSize: 52, color: '#2b2a3f', position: 'relative'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #8a7a58', paddingBottom: 10, fontSize: 40, letterSpacing: 4, opacity: 0.8}}><span>WHAT WE CHANGED</span><span>SECONDS</span></div>
        {rows.map(([a, b], i) => {
          const r = clamp((f - 16 - i * 7) / 10);
          return <div key={i} style={{display: 'flex', justifyContent: 'space-between', height: 78, alignItems: 'center', borderBottom: '2px solid rgba(90,100,150,0.35)', opacity: r, transform: `translateX(${(1 - r) * -30}px)`}}><span>{a}</span><span>{b}</span></div>;
        })}
        <div style={{position: 'absolute', left: '50%', top: 0, bottom: 0, width: 4, background: 'rgba(140,60,60,0.35)'}} />
      </div>
    </AbsoluteFill>
  );
};

export const Fade = ({children, f, dur, n}: {children: ReactNode; f: number; dur: number; n: number}) => {
  const o = n > 0 ? Math.min(clamp(f / n), clamp((dur - f) / n)) : 1;
  return <AbsoluteFill style={{opacity: o, background: '#000'}}><AbsoluteFill style={{opacity: 1}}>{children}</AbsoluteFill></AbsoluteFill>;
};
export {W};
