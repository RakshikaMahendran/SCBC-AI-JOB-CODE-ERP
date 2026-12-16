import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { COLLECTIONS } from '../firebase/collections.js';

export function formatReferenceNumber(
  prefix = 'VTR',
  year = new Date().getFullYear(),
  sequence = 1,
  padding = 4,
  includeYear = true
) {
  const cleanPrefix = String(prefix || 'VTR').trim().toUpperCase();
  const seqStr = String(sequence).padStart(padding, '0');
  return includeYear ? `${cleanPrefix}-${year}-${seqStr}` : `${cleanPrefix}-${seqStr}`;
}

/**
 * Generates a collision-free sequential VTR reference number using a Firestore
 * transaction on referenceCounters/{prefix_year}.
 */
export async function generateNextReferenceNumber(
  db,
  { prefix = 'VTR', year = new Date().getFullYear(), padding = 4, includeYear = true } = {}
) {
  const cleanPrefix = String(prefix || 'VTR').trim().toUpperCase();
  const counterId = includeYear ? `${cleanPrefix}_${year}` : `${cleanPrefix}_GLOBAL`;
  const counterRef = doc(db, COLLECTIONS.REFERENCE_COUNTERS, counterId);

  const nextSeq = await runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const current = snap.exists() ? Number(snap.data().lastSequence || 0) : 0;
    const next = current + 1;
    tx.set(
      counterRef,
      {
        prefix: cleanPrefix,
        year: includeYear ? year : null,
        lastSequence: next,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return next;
  });

  return formatReferenceNumber(cleanPrefix, year, nextSeq, padding, includeYear);
}
