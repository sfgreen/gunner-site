import type { GetServerSideProps } from 'next';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import qrcode from 'qrcode-generator';
import { AppShell, ArticleHeader, Hero, StoreButton } from '../../components/app';
import { ResearchStyles } from '../../components/app/research';
import { referrerHost, track } from '../../lib/analytics';
import { cleanGapId, parseNote, sourceName, type Block, type Gap, type Inline } from '../../lib/gap';

// stepgunner.com/g/<id>: one saved gap (gunner decision 0095). A student asked ChatGPT
// (later Claude) to "save this to Step Gunner"; the save_gap tool stored the answer and
// gave them this link. The note comes first, as the AI wrote it. Step Gunner comes
// second: how many of our questions test it, and the way to practice them.
// - iPhone: the store button (the app's own /g handling ships in a later build, so
//   "Open Step Gunner" only opens the app, and the page says to search the topic).
// - A laptop: a QR code that opens this same page on the phone.
// - Android: Step Gunner is iPhone and iPad only, said plainly.
// Unlisted: noindex, no-store, and the id is the only key. Anyone with the link can
// open or delete it, and the page says so. No em or en dashes in copy.

type Props = { gap: Gap | null; id: string };

export const getServerSideProps: GetServerSideProps<Props> = async ({ params, res }) => {
  const id = cleanGapId(params?.id);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  let gap: Gap | null = null;
  if (id) {
    try {
      const { loadGap } = await import('../../lib/gapServer');
      gap = await loadGap(id);
    } catch (err) {
      console.error('[gap] load failed', err);
    }
  }
  if (!gap) res.statusCode = 404;
  return { props: { gap, id } };
};

type Device = 'ios' | 'android' | 'desktop';

function Text({ v }: { v: Inline[] }) {
  return (
    <>
      {v.map((s, i) =>
        s.t === 'b' ? <b key={i}>{s.v}</b>
          : s.t === 'i' ? <em key={i}>{s.v}</em>
            : s.t === 'code' ? <code key={i}>{s.v}</code>
              : <Fragment key={i}>{s.v}</Fragment>,
      )}
    </>
  );
}

function Note({ blocks }: { blocks: Block[] }) {
  return (
    <div className="gp-note-body">
      {blocks.map((b, i): ReactNode => {
        switch (b.t) {
          case 'h': return <h3 key={i} className="gp-h"><Text v={b.v} /></h3>;
          case 'p': return <p key={i}><Text v={b.v} /></p>;
          case 'quote': return <blockquote key={i}><Text v={b.v} /></blockquote>;
          case 'code': return <pre key={i}>{b.v}</pre>;
          case 'hr': return <hr key={i} />;
          case 'ul': return <ul key={i}>{b.items.map((it, j) => <li key={j}><Text v={it} /></li>)}</ul>;
          case 'ol': return <ol key={i}>{b.items.map((it, j) => <li key={j}><Text v={it} /></li>)}</ol>;
          case 'table':
            return (
              <div key={i} className="gp-tbl" role="region" aria-label="Table" tabIndex={0}>
                <table>
                  <thead><tr>{b.head.map((c, j) => <th key={j} scope="col"><Text v={c} /></th>)}</tr></thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j}>{r.map((c, k) => (k === 0 ? <th key={k} scope="row"><Text v={c} /></th> : <td key={k}><Text v={c} /></td>))}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          default: return null;
        }
      })}
    </div>
  );
}

function Gone() {
  return (
    <div className="mk isl">
      <div className="gp-col">
        <section className="sheet">
          <div className="sheet-bd gp-stack">
            <h2 className="lbl">Not here</h2>
            <p className="gp-lead">This note was deleted, expired, or the link is incomplete.</p>
            <p className="gp-fine">Saved notes last one year. Ask the AI to save it to Step Gunner again for a new link.</p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function SavedGap({ gap, id }: Props) {
  const [device, setDevice] = useState<Device>('ios');
  const [confirm, setConfirm] = useState(false);
  const [state, setState] = useState<'idle' | 'deleting' | 'deleted' | 'failed'>('idle');
  const blocks = useMemo(() => (gap ? parseNote(gap.note) : []), [gap]);
  const from = gap ? sourceName(gap.source) : '';
  const hits = gap ? gap.topics.filter((t) => t.questions > 0) : [];

  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setDevice(ios ? 'ios' : /Android/i.test(ua) ? 'android' : 'desktop');
  }, []);

  useEffect(() => {
    track('gap_page_view', {
      found: gap ? 1 : 0, source: gap?.source || '', questions: gap?.questions || 0, ref: referrerHost(),
    });
  }, [gap]);

  const qrSvg = useMemo(() => {
    if (!gap) return '';
    const qr = qrcode(0, 'M');
    qr.addData(`https://stepgunner.com/g/${gap.id}`);
    qr.make();
    return qr.createSvgTag({ cellSize: 5, margin: 3, scalable: true });
  }, [gap]);

  const remove = async () => {
    setState('deleting');
    try {
      const r = await fetch('/api/gap/delete', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setState('deleted');
      track('gap_delete', { source: gap?.source || '' });
    } catch (err) {
      setState('failed');
    }
  };

  const campaign = `gap_${gap?.source || 'other'}`;
  const title = gap && state !== 'deleted' ? gap.title : 'Saved note';

  return (
    <>
      <AppShell
        campaign={campaign}
        pageType="tool"
        section={null}
        seo={{ title, description: 'A study note saved to Step Gunner.', path: `/g/${id || ''}`, noindex: true }}
      >
        <ResearchStyles />
        <Hero>
          {!gap || state === 'deleted' ? (
            <>
              <ArticleHeader category="site" eyebrow="Saved note" title={state === 'deleted' ? 'Deleted' : 'Saved note'} byline={false} />
              {state === 'deleted' ? (
                <div className="mk isl"><div className="gp-col"><p className="gp-lead">This note is gone for everyone with the link.</p></div></div>
              ) : <Gone />}
            </>
          ) : (
            <>
              <ArticleHeader
                category="site"
                eyebrow={`Saved from ${from}${gap.subject ? ` · ${gap.subject}` : ''}`}
                title={gap.title}
                byline={false}
                meta={gap.created ? [<>{gap.created}</>] : undefined}
              />
              <div className="mk isl">
                <div className="gp-col">
                  {gap.question ? (
                    <section className="sheet gp-asked" aria-labelledby="gp-asked-k">
                      <div className="sheet-bd">
                        <h2 className="lbl" id="gp-asked-k">You asked</h2>
                        <p className="gp-q">{gap.question}</p>
                      </div>
                    </section>
                  ) : null}

                  <section className="sheet gp-note" aria-labelledby="gp-note-k">
                    <div className="sheet-bd">
                      <h2 className="lbl" id="gp-note-k">{from === 'an AI' ? 'The answer' : `${from}'s answer`}</h2>
                      <Note blocks={blocks} />
                      {gap.noteCut ? <p className="gp-fine">This answer was long, so the end was cut at 20,000 characters.</p> : null}
                    </div>
                  </section>

                  <section className="sheet gp-qs" aria-labelledby="gp-qs-k">
                    <div className="sheet-bd gp-stack">
                      <h2 className="lbl" id="gp-qs-k">Test yourself</h2>
                      {gap.questions > 0 ? (
                        <>
                          <p className="gp-lead"><span className="num">{gap.questions}</span> Step Gunner {gap.questions === 1 ? 'question tests' : 'questions test'} this</p>
                          <ul className="gp-chips">
                            {hits.map((t) => <li key={t.topic}>{t.topic} <b className="num">{t.questions}</b></li>)}
                          </ul>
                        </>
                      ) : (
                        <p className="gp-lead">Step Gunner has no questions tagged to this yet.</p>
                      )}

                      {device === 'desktop' ? (
                        <div className="gp-qr-row">
                          <div className="gp-qr" role="img" aria-label="QR code that opens this note on your phone" dangerouslySetInnerHTML={{ __html: qrSvg }} />
                          <p className="gp-fine">Point your iPhone camera here to open this note on your phone. Step Gunner is an iPhone and iPad app for Step 2 CK.</p>
                        </div>
                      ) : device === 'android' ? (
                        <p className="gp-fine">Step Gunner is on iPhone and iPad. Keep this link: it opens on any device.</p>
                      ) : (
                        <>
                          <StoreButton loc="top" lg block params={{ gap_questions: gap.questions }}>
                            {gap.questions > 0 ? 'Practice these in Step Gunner' : 'Get Step Gunner'}
                          </StoreButton>
                          <p className="gp-fine">
                            {hits.length ? <>In the app, search <b>{hits[0].topic}</b> to find them. </> : null}
                            Already have it?{' '}
                            <a href={`stepgunner://g/${gap.id}`} onClick={() => track('gap_open_app', { source: gap.source })}>Open Step Gunner</a>
                          </p>
                        </>
                      )}
                    </div>
                  </section>

                  <div className="gp-foot">
                    <p className="gp-fine">
                      Saved when you asked {from} to. This is {from === 'an AI' ? 'the AI' : from}&apos;s answer, not checked by Step Gunner, so confirm it against your resources.
                      Anyone with this link can open or delete it. {gap.expires ? <>Kept until {gap.expires}.</> : null}
                    </p>
                    {state === 'failed' ? <p className="gp-fine gp-err">That did not go through. Try again.</p> : null}
                    {confirm ? (
                      <div className="gp-confirm" role="group" aria-label="Delete this note">
                        <span>Delete it for everyone with the link? This cannot be undone.</span>
                        <button type="button" className="btn btn-q" onClick={remove} disabled={state === 'deleting'}>
                          {state === 'deleting' ? 'Deleting' : 'Delete'}
                        </button>
                        <button type="button" className="btn btn-q" onClick={() => setConfirm(false)}>Keep it</button>
                      </div>
                    ) : (
                      <button type="button" className="gp-del" onClick={() => setConfirm(true)}>Delete this note</button>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </Hero>
      </AppShell>
      <style jsx global>{`
        .mk .gp-col { max-width: 720px; margin-top: 24px; padding-bottom: 64px; display: grid; gap: 16px; }
        .mk .gp-stack { display: grid; gap: 12px; justify-items: start; }
        .mk .gp-lead { font-size: 19px; font-weight: 700; color: var(--ink); line-height: 1.35; }
        .mk .gp-lead .num { font-family: var(--f-mono); }
        .mk .gp-q { font-size: 16px; color: var(--ink); line-height: 1.5; }
        .mk .gp-note-body { display: grid; gap: 12px; font-size: 16px; line-height: 1.6; color: var(--ink); min-width: 0; }
        .mk .gp-note-body p, .mk .gp-note-body li { overflow-wrap: anywhere; }
        .mk .gp-note-body ul, .mk .gp-note-body ol { padding-left: 22px; display: grid; gap: 4px; }
        .mk .gp-note-body ul { list-style: disc; }
        .mk .gp-note-body ol { list-style: decimal; }
        .mk .gp-note-body li::marker { color: var(--ink-2); }
        .mk .gp-note-body .gp-h { font-size: 18px; font-weight: 700; margin-top: 4px; }
        .mk .gp-note-body blockquote { border-left: 3px solid var(--line); padding-left: 12px; color: var(--ink-2); }
        .mk .gp-note-body code { font-family: var(--f-mono); font-size: 14px; }
        .mk .gp-note-body pre { font-family: var(--f-mono); font-size: 13px; white-space: pre-wrap; overflow-wrap: anywhere; }
        .mk .gp-note-body hr { border: 0; border-top: 1px solid var(--line); }
        .mk .gp-tbl { overflow-x: auto; max-width: 100%; }
        .mk .gp-tbl table { border-collapse: collapse; font-size: 15px; min-width: 520px; }
        .mk .gp-tbl th, .mk .gp-tbl td { border: 1px solid var(--line); padding: 8px 10px; text-align: left; vertical-align: top; }
        .mk .gp-tbl thead th { color: var(--ink-2); font-weight: 600; }
        .mk .gp-tbl tbody th { font-weight: 600; color: var(--ink-2); }
        .mk .gp-chips { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
        .mk .gp-chips li { font-size: 15px; border: 1px solid var(--line); border-radius: 999px; padding: 4px 12px; color: var(--ink); }
        .mk .gp-chips b { font-family: var(--f-mono); margin-left: 4px; }
        .mk .gp-qr-row { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
        .mk .gp-qr { width: 160px; height: 160px; background: #fff; border-radius: 12px; padding: 6px; flex: none; }
        .mk .gp-qr svg { width: 100%; height: 100%; display: block; }
        .mk .gp-fine { font-size: 15px; color: var(--ink-2); line-height: 1.5; max-width: 60ch; }
        .mk .gp-fine a { color: var(--act); font-weight: 700; }
        .mk .gp-err { color: var(--bad); }
        .mk .gp-foot { display: grid; gap: 12px; justify-items: start; margin-top: 8px; }
        .mk .gp-del { background: none; border: 0; padding: 0; font: inherit; font-size: 15px; color: var(--ink-2); text-decoration: underline; cursor: pointer; }
        .mk .gp-confirm { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; font-size: 15px; color: var(--ink); }
        @media (min-width: 760px) { .mk .gp-col { padding-bottom: 88px; } }
      `}</style>
    </>
  );
}
