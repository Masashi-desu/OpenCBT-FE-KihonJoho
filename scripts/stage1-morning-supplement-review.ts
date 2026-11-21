import fs from 'node:fs';
import { inventoryCollectionIdentity } from './source-inventory-extension-contract';
import { sourceExclusions } from './source-inventory';
import type { ImportReview } from './audit-pre-2023-readiness';

type Stage1BookletReview = { id: string; questionPaperSHA256: string; heldNumbers: readonly number[] };
type Supplement = {
  collectionId: string;
  questionPaperSHA256: string;
  questions: { number: number; checks: ImportReview['checks']; testFiles: string[] }[];
  evidence: { source: Proof; independent: Proof; app: Proof };
};
type Proof = { path: string; sha256: string };

const checks = ['transcription', 'rights', 'originalSemantics', 'generatorSemantics', 'rendering'] as const;
const verified = (item: Proof | undefined) => item && typeof item.path === 'string' && item.path.length > 0 && /^[a-f0-9]{64}$/.test(item.sha256);

/** Retain the initial stage1 review. A later supplement may only add actual
 * historically held questions confirmed by their own source and usage checks. */
export function stage1MorningSupplementReviews(booklets: readonly Stage1BookletReview[]): ImportReview[] {
  return booklets.flatMap(booklet => {
    const numbers = booklet.heldNumbers.filter(number => !Object.hasOwn(sourceExclusions, booklet.id + '-' + number));
    if (!numbers.length) return [];
    const { scope } = inventoryCollectionIdentity(booklet.id);
    const file = 'scripts/source-evidence/legacy-' + scope + '-supplement-review.json';
    if (!fs.existsSync(file)) return [];
    const review = JSON.parse(fs.readFileSync(file, 'utf8')) as Supplement;
    if (review.collectionId !== booklet.id || review.questionPaperSHA256 !== booklet.questionPaperSHA256 ||
        !/^([a-f0-9]{64})$/.test(review.questionPaperSHA256) ||
        ![review.evidence?.source, review.evidence?.independent, review.evidence?.app].every(verified) ||
        JSON.stringify(review.questions.map(row => row.number)) !== JSON.stringify(numbers)) return [];
    return review.questions.map(row => ({
      collectionId: booklet.id,
      questionNumber: row.number,
      paperSha256: review.questionPaperSHA256,
      checks: Object.fromEntries(checks.filter(check => row.checks[check] === 'pass').map(check => [check, 'pass' as const])),
      testFiles: row.testFiles.filter(file => /^tests\/[a-zA-Z0-9_./-]+\.test\.ts$/.test(file) && !file.split('/').includes('..')),
    }));
  });
}
