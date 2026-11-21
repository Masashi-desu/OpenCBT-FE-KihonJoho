import review from './source-evidence/stage3-s3-001-review.json';
import autumn from './source-evidence/stage3-s3-002-review.json';
import type { ImportReview } from './audit-pre-2023-readiness';
import fs from 'node:fs';
import extensions from './source-inventory-extensions.json';
import { sourceExclusions } from './source-inventory';
import type {InventoryExtensions} from './source-inventory-extension-contract';
import {bookletReleaseReviewPath,reviewedBookletImports,type BookletReleaseReview} from './booklet-import-review';

/** Declared reviews never change the80-question obligation. Only the exact
 * source/material/independent/app-reviewed subset can gain readiness checks. */
export function stage3ImportReviews():ImportReview[]{
  const held = (collectionId: string) => Array.from({ length: 80 }, (_, i) => i + 1).filter(number => Object.hasOwn(sourceExclusions, collectionId + '-' + number));
  return [...bookletReviews(review,'S3-001','2016h28h-fe-am',held('2016h28h-fe-am')),
    ...bookletReviews(autumn,'S3-002','2016h28a-fe-am',held('2016h28a-fe-am')),
    ...(extensions as InventoryExtensions).collections.flatMap(collection=>{
      const file=bookletReleaseReviewPath(collection.collectionId);
      if(!fs.existsSync(file))return[]; // Missing review remains unready.
      return reviewedBookletImports(collection,JSON.parse(fs.readFileSync(file,'utf8'))as BookletReleaseReview);
    })];
}
type Review={schema:string;taskId:string;status:string;releaseUnitReady:boolean;wholeScopeReady:boolean;expectedTotal:number;includedNumbers:number[];
  held:{number:number;status:string;bodyPublished:boolean;reason:string}[];questionPaperSHA256:string;
  rootSourceReview:{status:string;evidence:unknown};independent:{status:string;evidence:unknown};normalApp:{status:string;evidence:unknown};
  questions:{number:number;checks:Record<string,string>;testFiles:string[]}[]};
function bookletReviews(review:Review,task:string,collectionId:string,held:number[]):ImportReview[]{
  const included=Array.from({length:80},(_,i)=>i+1).filter(n=>!held.includes(n));
  const pin=(v:Review['normalApp'])=>v.status==='pass' && !!v.evidence &&
    typeof (v.evidence as {path?:unknown}).path==='string' && /^[a-f0-9]{64}$/.test(String((v.evidence as {sha256?:unknown}).sha256));
  const accepted=review.schema==='stage3-booklet-release-review/v1' && review.taskId===task &&
    review.status==='reviewed_source_and_normal_app' && review.releaseUnitReady && review.wholeScopeReady === (held.length === 0) &&
    review.expectedTotal===80 && JSON.stringify(review.includedNumbers)===JSON.stringify(included) &&
    JSON.stringify(review.held.map(h=>h.number))===JSON.stringify(held) &&
    review.held.every(h=>h.status==='material_conditions_unconfirmed'&&!h.bodyPublished&&h.reason.length>10) &&
    [review.rootSourceReview,review.independent,review.normalApp].every(pin) &&
    JSON.stringify(review.questions.map(q=>q.number))===JSON.stringify(included);
  const checks=['transcription','rights','originalSemantics','generatorSemantics','rendering'] as const;
  return review.questions.map(q=>({collectionId,questionNumber:q.number,paperSha256:review.questionPaperSHA256,
    checks:accepted?Object.fromEntries(checks.filter(k=>q.checks[k]==='pass').map(k=>[k,'pass' as const])):{},testFiles:q.testFiles}));
}
