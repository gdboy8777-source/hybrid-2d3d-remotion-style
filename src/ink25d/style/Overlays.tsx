import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_BN, FONT_DISPLAY, FONT_HAND, FONT_HAND_BN} from './fonts';
import {n2} from './util';
import {num} from '../channel';

const DISPLAY_BN = `${FONT_DISPLAY}, ${FONT_BN}`;

const GOLD = '#ffc83a';

/** Kinetic title: words pop in one by one, highlighted words go gold. */
export const Title: React.FC<{words: string[]; hi?: number[]; start?: number; top?: string; size?: number}> = ({words, hi = [], start = 0, top = '38%', size = 74}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{alignItems: 'center', top, height: 'auto', pointerEvents: 'none'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', gap: size * 0.28, justifyContent: 'center', maxWidth: '78%', fontFamily: DISPLAY_BN, fontWeight: 800, fontSize: size, textTransform: 'uppercase', letterSpacing: words.some((w) => /[\u0980-\u09FF]/.test(w)) ? 0 : '0.03em'}}>
        {words.map((w, i) => {
          const s = spring({frame: f - start - i * 5, fps, config: {damping: 13, stiffness: 160}});
          const hl = hi.includes(i);
          return (
            <span
              key={i}
              style={{
                display: 'inline-block', transform: `translateY(${(1 - s) * 40}px) scale(${0.7 + 0.3 * s})`, opacity: s,
                color: hl ? GOLD : '#fff', WebkitTextStroke: `${size * 0.05}px rgba(20,16,36,0.9)`, paintOrder: 'stroke fill',
                textShadow: hl ? '0 0 30px rgba(255,190,50,0.65)' : '0 6px 24px rgba(0,0,0,0.5)',
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Lower-left citation tag (research-source style). */
export const SourceTag: React.FC<{text: string; start?: number}> = ({text, start = 8}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [start, start + 10], [0, 0.85], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: '4.2%', bottom: '9.5%', fontFamily: DISPLAY_BN, fontWeight: 600, fontSize: 19, color: '#fff', opacity: o, letterSpacing: '0.04em', textShadow: '0 2px 8px #000'}}>{text}</div>
  );
};

/** Big "3 YEARS · 2 MONTHS · 11 DAYS" stamp with a running clock. */
export const AgeStamp: React.FC<{y: number; m: number; d: number; left?: string; top?: string; start?: number; size?: number; lang?: 'bn' | 'en' | 'it'; numerals?: 'bn' | 'latin'}> = ({y, m, d, left = '50%', top = '30%', start = 6, size = 50, lang = 'en', numerals = 'latin'}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - start, fps, config: {damping: 14}});
  const sec = 55500 + Math.floor(f / fps);
  const clock = `${String(Math.floor(sec / 3600) % 24).padStart(2, '0')}:${String(Math.floor(sec / 60) % 60).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  const U = lang === 'bn' ? {years: 'বছর', months: 'মাস', days: 'দিন'} : lang === 'it' ? {years: 'anni', months: 'mesi', days: 'giorni'} : {years: 'years', months: 'months', days: 'days'};
  // Italian singulars: 1 ANNO / 1 MESE / 1 GIORNO (the reference never shows 1, but our script can)
  const IT1: Record<string, string> = {anni: 'anno', mesi: 'mese', giorni: 'giorno'};
  const unit = (n: number, u0: string) => {
    const u = lang === 'it' && n === 1 ? IT1[u0] : u0;
    return (
    <>
      <span style={{fontSize: size}}>{num(n, {numerals})}</span> <span style={{fontSize: size * 0.7, fontVariant: 'small-caps'}}>{u}</span>
    </>
  );};
  return (
    <div style={{position: 'absolute', left, top, transform: `translate(-50%,0) scale(${0.85 + 0.15 * s})`, opacity: s, textAlign: 'center', fontFamily: DISPLAY_BN, fontWeight: 800, color: '#fff', WebkitTextStroke: `${size * 0.07}px rgba(20,16,36,0.85)`, paintOrder: 'stroke fill', textShadow: '0 0 28px rgba(255,200,80,0.45)'}}>
      <div>{unit(y, U.years)} · {unit(m, U.months)} · {unit(d, U.days)}</div>
      <div style={{fontSize: size * 0.55, opacity: 0.85, letterSpacing: '0.08em'}}>{num(clock, {numerals})}</div>
    </div>
  );
};

/** Burned-in captions (Bangla-ready). */
export const Caption: React.FC<{text: string; start?: number}> = ({text, start = 0}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [start, start + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: '8.5%', textAlign: 'center', opacity: o}}>
      <span style={{fontFamily: FONT_BN, fontWeight: 700, fontSize: 44, color: '#fff', background: 'rgba(12,10,26,0.55)', padding: '6px 22px', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.35)'}}>{text}</span>
    </div>
  );
};

/** Same vignette + grain + letterbox the 3D post pass applies, for pure-2D shots. */
export const FilmOverlay: React.FC<{bar?: number}> = ({bar = 0.065}) => {
  const f = useCurrentFrame();
  const gx = Math.floor(n2('gx', f * 3.1, 1) * 200);
  const gy = Math.floor(n2('gy', f * 2.3, 2) * 200);
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(8,6,24,0.7) 100%)', pointerEvents: 'none'}} />
      <AbsoluteFill style={{opacity: 0.09, mixBlendMode: 'overlay', backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>\")", backgroundPosition: `${gx}px ${gy}px`}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: `${bar * 100}%`, background: '#000'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: `${bar * 100}%`, background: '#000'}} />
    </>
  );
};

/**
 * Pure-2D insert shot (notebook / paper) with a CSS-3D camera tilt: shows the 2D side of the mix
 * living in the same colour world as the 3D shots.
 */
export const NotebookInsert: React.FC<{lines: string[]; dur: number}> = ({lines, dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const u = Math.min(1, t / dur);
  const rotX = 38 - u * 12;
  const rotZ = -6 + u * 4;
  const scale = 1 + u * 0.12;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #4a4388, #1d1b46 75%)', perspective: 1400}}>
      <div style={{position: 'absolute', left: '50%', top: '50%', width: 1200, height: 760, transform: `translate(-50%,-50%) rotateX(${rotX}deg) rotateZ(${rotZ}deg) scale(${scale})`, transformStyle: 'preserve-3d'}}>
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(120deg,#e3c99c,#c2a47a)', borderRadius: 10, boxShadow: '0 60px 80px rgba(0,0,0,0.55), 0 0 0 6px #1c1727', backgroundImage: 'repeating-linear-gradient(transparent 0 66px, rgba(80,90,160,0.25) 66px 68px), linear-gradient(120deg,#e3c99c,#c2a47a)'}}>
          <div style={{position: 'absolute', left: 90, top: 0, bottom: 0, width: 4, background: 'rgba(220,80,80,0.5)'}} />
          {lines.map((l, i) => {
            const reveal = Math.max(0, Math.min(1, (t - i * 0.55) / 0.55));
            return (
              <div key={i} style={{position: 'absolute', left: 130, top: 40 + i * 134, fontFamily: `${FONT_HAND}, ${FONT_HAND_BN}`, fontWeight: 700, fontSize: 84, color: '#2a2a58', clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)`, whiteSpace: 'nowrap'}}>{l}</div>
            );
          })}
          {/* v6: the writing hand (source 10:25-10:40, 2:55): ink mitten + pen + mustard sleeve follows the line being written, with a small hand tremor */}
          {(() => {
            const cur = Math.min(lines.length - 1, Math.floor(t / 0.55));
            const rv = Math.max(0, Math.min(1, (t - cur * 0.55) / 0.55));
            const x = 130 + rv * Math.min(640, lines[cur].length * 52) + 40 + Math.sin(t * 38) * 3;
            const y = 40 + cur * 134 + 70 + Math.cos(t * 31) * 2;
            return (
              <svg width="460" height="360" viewBox="0 0 460 360" style={{position: 'absolute', left: x, top: y, filter: 'drop-shadow(14px 22px 12px rgba(0,0,0,0.35))'}}>
                <path d="M300 170 L460 330 L460 360 L330 360 L250 230 Z" fill="#e3a020" stroke="#1c1727" strokeWidth="10" strokeLinejoin="round" />
                <path d="M30 6 L190 150" stroke="#1c1727" strokeWidth="26" strokeLinecap="round" />
                <path d="M30 6 L190 150" stroke="#3563c9" strokeWidth="14" strokeLinecap="round" />
                <ellipse cx="236" cy="190" rx="78" ry="64" transform="rotate(40 236 190)" fill="#f4f1fb" stroke="#1c1727" strokeWidth="10" />
                <ellipse cx="196" cy="150" rx="30" ry="22" transform="rotate(40 196 150)" fill="#f4f1fb" stroke="#1c1727" strokeWidth="9" />
                <path d="M270 160 Q288 176 280 198" stroke="#1c1727" strokeWidth="6" fill="none" strokeLinecap="round" />
              </svg>
            );
          })()}
        </div>
      </div>
      <FilmOverlay />
    </AbsoluteFill>
  );
};
