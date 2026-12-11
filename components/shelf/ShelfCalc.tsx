import { useRef, useState } from 'react';
import { track } from '../../lib/analytics';
import {
  Half, MAX_SCORE, MIN_SCORE, SCHOOL_LINES, SOURCE, TableKey, clampScore, pctLabel, scoreFor, shelfPercentile, tableRows,
} from '../../lib/shelf';

// The shelf percentile calculator: drag (or type) a score, see the percentile, and
// both halves of the clerkship year drawn as curves, so the climb to the honors
// lines is visible. Layout B in the Clinical palette (Danny 2026-12-11, picked from
// SHELF_CALC_VARIANTS_MOCK.html in the app repo). Its own white look on purpose:
// it reads like a lab report on any page. GA4: shelf_calc_use once per page view,
// on the first change; count it by pagePath.

export type CalcChoice = { key: TableKey; label: string };

const W = 320, H = 196, L = 30, R = 312, TOP = 10, BOT = 166;
const X = (s: number) => L + ((s - MIN_SCORE) / (MAX_SCORE - MIN_SCORE)) * (R - L);
const Y = (p: number) => TOP + ((100 - p) / 100) * (BOT - TOP);

function curve(key: TableKey, half: Half): string {
  return tableRows(key).slice().reverse().map(([s, a, b], i) => `${i ? 'L' : 'M'}${X(s).toFixed(1)} ${Y(half ? b : a).toFixed(1)}`).join(' ');
}

export default function ShelfCalc({ choices, name, initial }: {
  choices: CalcChoice[];
  /** The shelf named in the result sentence when there is one choice (or a fixed name). */
  name?: string;
  /** Starting score; defaults to the shelf's median early in the year. */
  initial?: number;
}) {
  const start = initial ?? scoreFor(choices[0].key, 0, 50);
  const [key, setKey] = useState<TableKey>(choices[0].key);
  const [score, setScore] = useState(start);
  const [text, setText] = useState(String(start));
  const [half, setHalf] = useState<Half>(0);
  const used = useRef(false);
  const use = () => {
    if (used.current) return;
    used.current = true;
    track('shelf_calc_use', { table: key });
  };

  const s = clampScore(score);
  const p = shelfPercentile(key, s, half);
  const other = shelfPercentile(key, s, half ? 0 : 1);
  const label = choices.find((c) => c.key === key)?.label || '';
  const shelfName = name ? (choices.length > 1 && name === 'Family Medicine' ? `Family Medicine (${label})` : name) : label;
  const when = half ? '4 to 6' : '1 to 3';

  const setFromSlider = (v: number) => { use(); setScore(v); setText(String(v)); };
  const setFromText = (raw: string) => {
    use();
    const t = raw.replace(/\D/g, '').slice(0, 3);
    setText(t);
    if (t.length >= 2) setScore(Math.min(MAX_SCORE, +t));
  };

  return (
    <div className="mk isl">
      <section className="sc" aria-label="Shelf percentile calculator">
        {choices.length > 1 && (
          <div className="sc-pills" role="group" aria-label="Which shelf">
            {choices.map((c) => (
              <button key={c.key} type="button" className={c.key === key ? 'on' : ''} aria-pressed={c.key === key} onClick={() => { use(); setKey(c.key); }}>{c.label}</button>
            ))}
          </div>
        )}
        <div className="sc-seg" role="group" aria-label="When you took it">
          <button type="button" className={half === 0 ? 'on' : ''} aria-pressed={half === 0} onClick={() => { use(); setHalf(0); }}>Clerkship 1 to 3</button>
          <button type="button" className={half === 1 ? 'on' : ''} aria-pressed={half === 1} onClick={() => { use(); setHalf(1); }}>Clerkship 4 to 6</button>
        </div>

        <div className="sc-body">
        <div className="sc-nums">
          <label className="sc-n">
            <span className="sc-lb">Your score</span>
            <input className="sc-in" inputMode="numeric" autoComplete="off" value={text} onChange={(e) => setFromText(e.target.value)} onBlur={() => setText(score <= MIN_SCORE ? '54' : String(s))} aria-describedby="sc-help" />
          </label>
          <div className="sc-n sc-r" aria-live="polite">
            <span className="sc-lb">Percentile</span>
            <span className="sc-big">{p <= 0 ? <>&lt;1<small>st</small></> : <>{p}<small>{pctLabel(p).replace(/\d+/, '')}</small></>}</span>
          </div>
        </div>

        <div className="sc-viz">
        <svg className="sc-chart" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          {[0, 25, 50, 75, 100].map((g) => (
            <g key={g}><line x1={L} x2={R} y1={Y(g)} y2={Y(g)} className="sc-grid" /><text className="sc-ax" x={L - 6} y={Y(g) + 3} textAnchor="end">{g}</text></g>
          ))}
          {[54, 65, 75, 85, 100].map((v) => <text key={v} className="sc-ax" x={X(v)} y={H - 6} textAnchor="middle">{v}</text>)}
          {[75, 80].map((g) => <line key={g} x1={L} x2={R} y1={Y(g)} y2={Y(g)} className="sc-hon" />)}
          <text className="sc-ax sc-honl" x={L + 4} y={Y(80) - 5} textAnchor="start">honors lines, 75th and 80th</text>
          <path d={curve(key, half ? 0 : 1)} className="sc-other" />
          <path d={curve(key, half)} className="sc-line" />
          <line x1={X(s)} x2={X(s)} y1={Y(p)} y2={BOT} className="sc-drop" />
          <circle cx={X(s)} cy={Y(p)} r="7" className="sc-dot" />
        </svg>
        <input className="sc-rng" type="range" min={MIN_SCORE} max={MAX_SCORE} step={1} value={s} onChange={(e) => setFromSlider(+e.target.value)} aria-label="Your score" />
        <div className="sc-leg"><span className={half === 0 ? 'on' : ''}>Clerkship 1 to 3</span><span className={`late${half === 1 ? ' on' : ''}`}>Clerkship 4 to 6</span></div>
        </div>
        <div className="sc-text">

        <p className="sc-say">
          {score <= MIN_SCORE ? <>A score of <b>54 or below</b></> : <>{s >= 80 && s <= 89 ? 'An' : 'A'} <b>{s}</b></>} on {shelfName} in clerkship {when} is {p <= 0 ? <>under the <b>1st percentile</b></> : <>the <b>{pctLabel(p)} percentile</b></>}.{' '}
          {half ? 'Earlier' : 'Later'} in the year the same score is {other <= 0 ? 'under the 1st' : `the ${pctLabel(other)}`}.
        </p>
        <ul className="sc-need">
          {SCHOOL_LINES.map((l) => (
            <li key={l.id}>Honors at {l.name} ({l.honors}th percentile)<b>{scoreFor(key, half, l.honors)}</b></li>
          ))}
          <li>Pass at Texas Tech (10th percentile)<b>{scoreFor(key, half, 10)}</b></li>
        </ul>
        </div>
        </div>
        <p className="sc-src" id="sc-help">
          Your score is the equated percent correct on your NBME report. Percentile is the share of first-time takers who scored at or below it.
          Source: <a href={SOURCE.url} rel="noopener">{SOURCE.short}</a>. Clerkships 1 to 3 use quarter 1 norms, 4 to 6 use quarter 3.
        </p>
      </section>
      <style jsx global>{`
        .mk .sc { --c-ink: #0b0f19; --c-ink2: #3f4656; --c-ink3: #6b7385; --c-line: #e3e6ec; --c-soft: #f4f6f9; --c-acc: #0f62fe; --c-acc2: #4589ff; --c-hi: #c2410c;
          background: #fff; color: var(--c-ink); border-radius: 20px; padding: 18px; display: grid; gap: 14px; box-shadow: 0 0 0 1px var(--c-line), 0 1px 2px rgba(11, 15, 25, .06); max-width: 820px; }
        .mk .sc-pills { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
        .mk .sc-pills button { flex: none; min-height: 38px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--c-line); background: #fff; color: var(--c-ink2); font: 600 14px/1 var(--f-sans, inherit); cursor: pointer; }
        .mk .sc-pills button.on { background: var(--c-acc); border-color: var(--c-acc); color: #fff; }
        .mk .sc-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 12px; background: var(--c-soft); box-shadow: inset 0 0 0 1px var(--c-line); }
        .mk .sc-seg button { min-height: 42px; border: 0; border-radius: 9px; background: transparent; color: var(--c-ink2); font: 600 14px/1 var(--f-sans, inherit); cursor: pointer; }
        .mk .sc-seg button.on { background: var(--c-acc); color: #fff; }
        .mk .sc-nums { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; }
        .mk .sc-n { display: grid; gap: 6px; min-width: 0; }
        .mk .sc-r { text-align: right; }
        .mk .sc-lb { font: 600 11px/1 var(--f-mono, ui-monospace, monospace); letter-spacing: .14em; text-transform: uppercase; color: var(--c-ink3); }
        .mk .sc-in { width: 3.2ch; min-width: 96px; font: 800 48px/1 var(--f-sans, inherit); letter-spacing: -.04em; color: var(--c-ink); border: 0; border-bottom: 2px solid var(--c-line); background: transparent; padding: 0 0 2px; border-radius: 0; }
        .mk .sc-in:focus { outline: none; border-bottom-color: var(--c-acc); }
        .mk .sc-big { font: 800 48px/1 var(--f-sans, inherit); letter-spacing: -.04em; color: var(--c-ink); }
        .mk .sc-big small { font-size: 20px; letter-spacing: 0; color: var(--c-ink2); margin-left: 1px; }
        .mk .sc-chart { width: 100%; height: auto; display: block; }
        .mk .sc-grid { stroke: var(--c-line); }
        .mk .sc-ax { font: 500 9px var(--f-mono, ui-monospace, monospace); fill: var(--c-ink3); }
        .mk .sc-honl { fill: var(--c-hi); }
        .mk .sc-hon { stroke: var(--c-hi); stroke-dasharray: 4 4; stroke-width: 1.2; }
        .mk .sc-other { fill: none; stroke: #9aa3b5; stroke-width: 2; stroke-dasharray: 5 4; }
        .mk .sc-line { fill: none; stroke: var(--c-acc); stroke-width: 3; }
        .mk .sc-drop { stroke: var(--c-acc); stroke-dasharray: 2 3; }
        .mk .sc-dot { fill: var(--c-ink); stroke: var(--c-acc); stroke-width: 3; }
        .mk .sc-rng { width: 100%; height: 32px; accent-color: var(--c-acc); margin: -4px 0 0; }
        .mk .sc-leg { display: flex; gap: 16px; font-size: 13px; color: var(--c-ink3); }
        .mk .sc-leg span::before { content: ''; display: inline-block; width: 16px; height: 3px; border-radius: 2px; background: var(--c-acc); vertical-align: middle; margin-right: 6px; }
        .mk .sc-leg span.late::before { background: #9aa3b5; }
        .mk .sc-leg span.on { color: var(--c-ink); font-weight: 600; }
        .mk .sc-say { margin: 0; font-size: 15.5px; line-height: 1.55; color: var(--c-ink2); }
        .mk .sc-say b { color: var(--c-ink); }
        .mk .sc-need { list-style: none; margin: 0; padding: 0; }
        .mk .sc-need li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid var(--c-line); font-size: 14.5px; color: var(--c-ink2); }
        .mk .sc-need b { color: var(--c-ink); font-variant-numeric: tabular-nums; }
        .mk .sc-src { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--c-ink3); }
        .mk .sc-src a { color: var(--c-ink2); text-decoration: underline; text-underline-offset: .2em; }
        .mk .sc-body { display: grid; gap: 14px; grid-template-areas: 'nums' 'viz' 'text'; }
        .mk .sc-nums { grid-area: nums; } .mk .sc-viz { grid-area: viz; display: grid; gap: 6px; min-width: 0; } .mk .sc-text { grid-area: text; display: grid; gap: 12px; min-width: 0; }
        @media (min-width: 760px) {
          .mk .sc { padding: 26px 28px; } .mk .sc-in, .mk .sc-big { font-size: 56px; }
          .mk .sc-body { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); grid-template-areas: 'nums viz' 'text viz'; column-gap: 32px; align-items: start; }
        }
      `}</style>
    </div>
  );
}
