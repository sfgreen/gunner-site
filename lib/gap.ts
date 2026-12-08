// Saved gaps: stepgunner.com/g/<id> (gunner decision 0095). A student asks an AI to
// "save this to Step Gunner"; the AI's save_gap tool stores the note in
// savedGaps/<id> and hands back this page's link. Shared by the page and the delete
// route; the Firestore half is lib/gapServer.ts.

// The id: 10 characters from the Companion alphabet (functions/uworld.py CODE_ALPHABET),
// about 49 bits. The id is the whole capability, so a malformed one is never looked up.
const ID = /^[23456789ABCDEFGHJKMNPQRSTVWXYZ]{10}$/;

export function cleanGapId(raw: unknown): string {
  const id = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  return ID.test(id) ? id : '';
}

export type GapTopic = { topic: string; questions: number };

export type Gap = {
  id: string;
  title: string;
  subject: string;
  question: string;
  note: string;
  noteCut: boolean;
  source: 'chatgpt' | 'claude' | 'other';
  topics: GapTopic[];
  questions: number;
  created: string; // "Dec 7, 2026, 6:40 AM CT"
  expires: string; // "Dec 7, 2027"
};

export function sourceName(source: Gap['source']): string {
  return source === 'chatgpt' ? 'ChatGPT' : source === 'claude' ? 'Claude' : 'an AI';
}

// ── The note: the AI's markdown, read into plain blocks ──────────────────────
// The page renders these as React text, never as HTML, so nothing in a note can run
// or style the page. Links stay plain text: a note is the AI's answer, not a place
// to send people.

export type Inline = { t: 'text' | 'b' | 'i' | 'code'; v: string };
export type Block =
  | { t: 'h'; v: Inline[] }
  | { t: 'p'; v: Inline[] }
  | { t: 'quote'; v: Inline[] }
  | { t: 'ul' | 'ol'; items: Inline[][] }
  | { t: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { t: 'code'; v: string }
  | { t: 'hr' };

export function parseInline(raw: string): Inline[] {
  // [text](url) -> "text (url)"; ![alt](url) -> "alt".
  const s = raw
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1 ($2)');
  const out: Inline[] = [];
  const re = /(\*\*|__)(.+?)\1|`([^`]+)`|(?<![\w*])\*(?!\s)([^*]+?)\*(?!\w)|(?<!\w)_(?!\s)([^_]+?)_(?!\w)/g;
  let at = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > at) out.push({ t: 'text', v: s.slice(at, m.index) });
    if (m[2] !== undefined) out.push({ t: 'b', v: m[2] });
    else if (m[3] !== undefined) out.push({ t: 'code', v: m[3] });
    else out.push({ t: 'i', v: (m[4] ?? m[5]) as string });
    at = m.index + m[0].length;
  }
  if (at < s.length) out.push({ t: 'text', v: s.slice(at) });
  return out;
}

const cells = (line: string) =>
  line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => parseInline(c.trim()));
const isRule = (line: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);

export function parseNote(md: string): Block[] {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) out.push({ t: 'p', v: parseInline(para.join(' ')) });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) { flush(); continue; }

    if (trimmed.startsWith('```')) {
      flush();
      const body: string[] = [];
      for (i++; i < lines.length && !lines[i].trim().startsWith('```'); i++) body.push(lines[i]);
      out.push({ t: 'code', v: body.join('\n') });
      continue;
    }
    if (/^#{1,6}\s+/.test(trimmed)) { flush(); out.push({ t: 'h', v: parseInline(trimmed.replace(/^#{1,6}\s+/, '')) }); continue; }
    if (/^(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)[\s*_-]*$/.test(trimmed)) { flush(); out.push({ t: 'hr' }); continue; }
    if (trimmed.startsWith('|') && i + 1 < lines.length && isRule(lines[i + 1])) {
      flush();
      const head = cells(trimmed);
      const rows: Inline[][][] = [];
      for (i += 2; i < lines.length && lines[i].trim().startsWith('|'); i++) rows.push(cells(lines[i]));
      i--;
      out.push({ t: 'table', head, rows });
      continue;
    }
    if (/^>\s?/.test(trimmed)) { flush(); out.push({ t: 'quote', v: parseInline(trimmed.replace(/^>\s?/, '')) }); continue; }
    const bullet = /^[-*+]\s+(.*)$/.exec(trimmed);
    const num = /^\d+[.)]\s+(.*)$/.exec(trimmed);
    if (bullet || num) {
      flush();
      const kind = bullet ? 'ul' : 'ol';
      const items: Inline[][] = [];
      for (; i < lines.length; i++) {
        const t = lines[i].trim();
        const m = kind === 'ul' ? /^[-*+]\s+(.*)$/.exec(t) : /^\d+[.)]\s+(.*)$/.exec(t);
        if (m) items.push(parseInline(m[1]));
        else if (t && items.length && /^\s{2,}/.test(lines[i])) items[items.length - 1].push({ t: 'text', v: ` ${t}` });
        else break;
      }
      i--;
      out.push({ t: kind, items });
      continue;
    }
    para.push(trimmed);
  }
  flush();
  return out;
}
