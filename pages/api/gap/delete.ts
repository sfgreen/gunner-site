import type { NextApiRequest, NextApiResponse } from 'next';
import { cleanGapId } from '../../../lib/gap';
import { deleteGap } from '../../../lib/gapServer';
import { ProError } from '../../../lib/proServer';

// POST {id}: delete a saved gap (gunner decision 0095). The link is the capability:
// the page says anyone with it can open or delete the note, so there is no account
// to check. A missing note answers ok, so a second tap never shows an error.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST only' });
  }
  const id = cleanGapId((req.body || {}).id);
  if (!id) return res.status(400).json({ error: 'bad_id' });
  try {
    const existed = await deleteGap(id);
    console.log(`[gap] delete id=${id.slice(0, 3)}... existed=${existed}`);
    return res.status(200).json({ ok: true });
  } catch (err) {
    if (err instanceof ProError) return res.status(err.status).json({ error: err.code });
    console.error('[gap] delete failed', err);
    return res.status(500).json({ error: 'failed' });
  }
}
