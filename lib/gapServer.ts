import type { DocumentData } from 'firebase-admin/firestore';
import { proDb, toMs } from './proServer';
import type { Gap, GapTopic } from './gap';

// savedGaps/<id> (gunner decision 0095), server side: read for the /g/<id> page and
// deleted by /api/gap/delete. Server-only in Firestore (no client rule matches), so
// the admin SDK here is the only reader. The note is written by the app repo's
// save_gap tool; this file only reads what it wrote.

const CT = 'America/Chicago';

function when(ms: number, withTime: boolean): string {
  const d = new Date(ms);
  const day = d.toLocaleDateString('en-US', { timeZone: CT, month: 'short', day: 'numeric', year: 'numeric' });
  if (!withTime) return day;
  const time = d.toLocaleTimeString('en-US', { timeZone: CT, hour: 'numeric', minute: '2-digit' });
  return `${day}, ${time} CT`;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

export function toGap(id: string, d: DocumentData, now = Date.now()): Gap | null {
  const expires = toMs(d.expiresAt);
  if (expires && expires < now) return null; // TTL deletion lags; an expired note is gone
  const note = str(d.note, 20000);
  if (!note) return null;
  const topics: GapTopic[] = Array.isArray(d.topics)
    ? d.topics
        .filter((t: unknown) => t && typeof t === 'object')
        .map((t: { topic?: unknown; questions?: unknown }) => ({
          topic: str(t.topic, 120),
          questions: Number.isFinite(Number(t.questions)) ? Math.max(0, Math.floor(Number(t.questions))) : 0,
        }))
        .filter((t: GapTopic) => t.topic)
    : [];
  const source = d.source === 'chatgpt' || d.source === 'claude' ? d.source : 'other';
  const created = toMs(d.createdAt);
  return {
    id,
    title: str(d.title, 160) || 'Saved note',
    subject: str(d.subject, 60),
    question: str(d.question, 2000),
    note,
    noteCut: d.noteCut === true,
    source,
    topics,
    questions: Number.isFinite(Number(d.questions)) ? Math.max(0, Math.floor(Number(d.questions))) : 0,
    created: created ? when(created, true) : '',
    expires: expires ? when(expires, false) : '',
  };
}

export async function loadGap(id: string): Promise<Gap | null> {
  const snap = await proDb().collection('savedGaps').doc(id).get();
  return snap.exists ? toGap(id, snap.data() || {}) : null;
}

/** True when a note was there to delete. */
export async function deleteGap(id: string): Promise<boolean> {
  const ref = proDb().collection('savedGaps').doc(id);
  const snap = await ref.get();
  if (!snap.exists) return false;
  await ref.delete();
  return true;
}
