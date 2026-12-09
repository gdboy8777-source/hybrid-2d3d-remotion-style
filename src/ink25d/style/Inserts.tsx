import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_DISPLAY, FONT_HAND} from './fonts';

/**
 * v7 pure-2D inserts, built from the reference (the film's "flat card" mode: 2D props with a slow camera, same ink + palette as the 3D shots).
 *  - PhoneInsert  [seen 4:00, 4:20]  two white mittens (mustard sleeves) hold a phone over a warm desk; headline card; red stamp SLAMS in.
 *  - BooksInsert  [seen 10:16]       a shelf of identical spines (STRANGERS), one cream spine glows (FRIENDS); slow dolly to it.
 * Both are deterministic functions of the frame (no Math.random).
 */
const INK = '#1c1727';

const Mitten: React.FC<{flip?: boolean; x: number; y: number; rot: number}> = ({flip, x, y, rot}) => (
  <svg width="300" height="360" viewBox="0 0 300 360" style={{position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg) scaleX(${flip ? -1 : 1})`, transformOrigin: '50% 100%', filter: 'drop-shadow(10px 16px 10px rgba(0,0,0,0.4))'}}>
    <path d="M60 360 L90 190 L230 190 L260 360 Z" fill="#e3a020" stroke={INK} strokeWidth="10" strokeLinejoin="round" />
    <path d="M70 70 Q70 -8 150 6 Q236 14 232 100 L228 210 Q150 250 84 214 Z" fill="#f4f1fb" stroke={INK} strokeWidth="10" strokeLinejoin="round" />
    <path d="M70 120 Q12 112 24 176 Q38 214 86 196" fill="#f4f1fb" stroke={INK} strokeWidth="10" strokeLinejoin="round" />
    <path d="M150 120 Q156 150 150 176" stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" />
  </svg>
);

const Vignette: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(8,6,24,0.55) 100%)'}} />
);

export const PhoneInsert: React.FC<{headline: string; sub?: string; stamp?: string; tag?: string; dur: number}> = ({headline, sub, stamp, tag, dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const u = Math.min(1, t / dur);
  const rise = spring({frame: f, fps, config: {damping: 16, stiffness: 90}});
  const slam = stamp ? spring({frame: f - Math.round(fps * Math.max(0.9, dur * 0.5)), fps, config: {damping: 9, stiffness: 220, mass: 0.7}}) : 0;
  const shake = stamp && slam > 0.05 && slam < 0.98 ? Math.sin(f * 2.3) * (1 - slam) * 7 : 0;
  const zoom = 1 + u * 0.16 + (slam > 0.5 ? 0.02 : 0);
  const sway = Math.sin(t * 1.7) * 0.5;
  return (
    <AbsoluteFill style={{background: 'linear-gradient(160deg,#a06b50,#7a4f40 70%)', overflow: 'hidden'}}>
      {/* desk props: green notebook corner + scattered paper cards (source 4:00) */}
      <div style={{position: 'absolute', left: -120, top: -80, width: 560, height: 420, background: '#5f8a76', border: `8px solid ${INK}`, borderRadius: 18, transform: 'rotate(-14deg)', boxShadow: '0 20px 30px rgba(0,0,0,0.3)'}} />
      {[[1180, 90, 8], [1420, 300, -12], [1330, 620, 6], [380, 700, -9], [520, 420, 14]].map(([x, y, r], i) => (
        <div key={i} style={{position: 'absolute', left: x, top: y, width: 170, height: 78, background: '#d9d3d6', border: `5px solid ${INK}`, borderRadius: 6, transform: `rotate(${r}deg)`, boxShadow: '0 10px 14px rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', gap: 9, padding: 14}}>
          <i style={{height: 7, background: '#9a93a8', width: '80%'}} /><i style={{height: 7, background: '#b9b3c6', width: '55%'}} />
        </div>
      ))}
      <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom}) translate(${shake}px, ${(1 - rise) * 380 + sway}px)`, transformOrigin: '50% 60%'}}>
        <div style={{position: 'absolute', left: 700, top: 70, width: 520, height: 960, background: '#15131f', border: `10px solid ${INK}`, borderRadius: 56, boxShadow: '0 40px 70px rgba(0,0,0,0.55)', transform: 'rotate(2deg)'}}>
          <div style={{position: 'absolute', inset: 16, background: '#dcd8e8', borderRadius: 40, overflow: 'hidden'}}>
            <div style={{height: 210, margin: '70px 28px 0', background: 'linear-gradient(180deg,#9aa3c4,#7e87ab)', borderRadius: 10, border: `5px solid ${INK}`, position: 'relative'}}>
              <div style={{position: 'absolute', left: 60, right: 60, top: 70, height: 70, background: '#202a33', borderRadius: 40, transform: 'rotate(-4deg)'}} />
            </div>
            <div style={{fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 54, lineHeight: 1.05, textAlign: 'center', color: '#1d1d3a', margin: '30px 20px 0', textTransform: 'uppercase'}}>{headline}</div>
            {[78, 92, 64, 84].map((w, i) => <div key={i} style={{height: 12, width: `${w}%`, margin: '16px auto 0', background: '#b8b6cc', borderRadius: 6}} />)}
            {sub ? <div style={{fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 24, textAlign: 'center', color: '#5f5d7c', marginTop: 22}}>{sub}</div> : null}
            {stamp ? (
              <div style={{position: 'absolute', left: 36, right: 36, top: 600, textAlign: 'center', fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 40, letterSpacing: '0.06em', color: '#c9333f', border: '8px solid #c9333f', borderRadius: 10, padding: '14px 6px', textTransform: 'uppercase', background: 'rgba(255,255,255,0.55)', opacity: Math.min(1, slam * 1.6), transform: `rotate(-9deg) scale(${interpolate(slam, [0, 1], [2.6, 1])})`}}>{stamp}</div>
            ) : null}
          </div>
        </div>
        <Mitten x={600} y={760} rot={-8} />
        <Mitten x={1010} y={780} rot={8} flip />
      </div>
      {tag ? <div style={{position: 'absolute', left: 60, bottom: 46, fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 22, color: 'rgba(240,236,250,0.75)'}}>{tag}</div> : null}
      <Vignette />
    </AbsoluteFill>
  );
};

// v7 [measured on source 10:19]: spines are PASTEL (dusty violet / maroon / teal), ~230 px wide @1920, taller than the frame, lit from above; v7-first-pass had 21 thin dark spines (wrong scale + palette)
const SPINES = ['#6a679c', '#94607c', '#437f78', '#7a6a9e', '#52827f', '#865f8f'];

export const BooksInsert: React.FC<{word: string; special: string; cite?: string; dur: number}> = ({word, special, cite, dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const u = Math.min(1, t / dur);
  const N = 11, MID = 5, W = 236;
  const pulse = 0.75 + 0.25 * Math.sin(t * 3.1);
  const dolly = interpolate(u, [0, 1], [-120, 0]);
  const zoom = 1 + u * 0.1;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #4b4a86 0%, #1d1c44 60%, #12112c 100%)', overflow: 'hidden'}}>
      {/* god-light behind the special spine */}
      <div style={{position: 'absolute', left: '50%', top: '50%', width: 900, height: 1100, transform: 'translate(-50%,-50%)', background: `radial-gradient(ellipse, rgba(255,236,190,${0.5 * pulse}) 0%, rgba(255,210,140,0) 65%)`}} />
      <div style={{position: 'absolute', left: '50%', top: 0, bottom: 0, width: (N - 1) * W + 110, transform: `translateX(calc(-50% + ${dolly}px)) scale(${zoom})`, display: 'flex', alignItems: 'center', gap: 6}}>
        {Array.from({length: N}, (_, i) => {
          const d = Math.abs(i - MID);
          const sp = i === MID;
          const h = 1180 + ((i * 53) % 60);
          return (
            <div key={i} style={{width: sp ? 110 : W, height: h, flex: 'none', background: sp ? 'linear-gradient(90deg,#f6efd9,#fff8e4 40%,#e6dcc0)' : `linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0) 26%, rgba(0,0,0,0.25)), linear-gradient(90deg, rgba(0,0,0,0.2), rgba(255,255,255,0.08) 20%, rgba(0,0,0,0.18)), ${SPINES[i % SPINES.length]}`, border: 'none', borderRadius: 4, position: 'relative', filter: d > 3 ? `blur(${Math.min(4, (d - 3) * 1.2)}px) brightness(${1 - Math.min(0.4, d * 0.06)})` : undefined, transform: sp ? `scale(${1.0 + 0.01 * pulse})` : undefined, boxShadow: sp ? `0 0 90px rgba(255,226,160,${pulse}), 0 0 30px rgba(255,255,255,0.7)` : '0 14px 22px rgba(0,0,0,0.4)'}}>
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', writingMode: 'vertical-rl', fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: sp ? 58 : 118, letterSpacing: '0.1em', opacity: sp ? 1 : 0.88, color: sp ? '#2b2a5c' : '#eef0fa', textTransform: 'uppercase'}}>
                {sp ? special : word}
              </div>
              <div style={{position: 'absolute', left: 14, right: 14, top: 26, height: 10, background: sp ? '#c8b98a' : 'rgba(255,255,255,0.28)', borderRadius: 4}} />
              <div style={{position: 'absolute', left: 14, right: 14, bottom: 26, height: 10, background: sp ? '#c8b98a' : 'rgba(255,255,255,0.28)', borderRadius: 4}} />
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 150, background: 'linear-gradient(180deg, rgba(8,6,24,0), #0b0a1e)'}} />
      {cite ? <div style={{position: 'absolute', left: 60, bottom: 46, fontFamily: FONT_HAND, fontWeight: 700, fontSize: 34, color: 'rgba(240,236,250,0.75)'}}>{cite}</div> : null}
      <Vignette />
    </AbsoluteFill>
  );
};
