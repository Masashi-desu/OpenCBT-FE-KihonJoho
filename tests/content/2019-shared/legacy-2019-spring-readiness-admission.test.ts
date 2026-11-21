import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{fixture}from'../../fixtures';
import ledger from'../../../scripts/source-evidence/stage2-2019-spring-pm-review.json';
import{sourceScope,sourceExclusions,validateSourceInventory}from'../../../scripts/source-inventory';
import springStage3Review from '../../../scripts/source-evidence/stage3-s3-001-review.json';
import autumnStage3Review from '../../../scripts/source-evidence/stage3-s3-002-review.json';
import{publishedSourceScope,assertPublishedSourceScope}from'../../helpers/published-source-scope';
import{auditPre2023Readiness,pre2023Reviews,pre2023Scope,spring2019BookletImportReviews}from'../../../scripts/audit-pre-2023-readiness';
import{pre2009HardPending,pre2009InventoryScope}from'../../../scripts/pre-2023-inventory-admission';
const kinds=['transcription','rights','originalSemantics','generatorSemantics','rendering']as const;
const evidence=()=>JSON.parse(fs.readFileSync('scripts/source-evidence/ipa-pre-2023.json','utf8'));
const withoutSpringBooklet=()=>{const b=fixture();b.questions=b.questions.filter(q=>!q.id.includes('2019h31h-fe-pm-'));b.templates=b.templates.filter(t=>!t.id.includes('2019h31h-fe-pm-'));return b;};
const olderCollections=new Set(['2022-apr-sample-b','2022-dec-sample-a','2022-dec-sample-b','2017h29h-fe-pm','2017h29a-fe-pm','2018h30h-fe-pm','2018h30a-fe-pm']);
// Expectations come from the independent obligations and review ledgers,
// never from the audit result or observed catalog counts. The fixed known
// minimum and every per-booklet semantic contract stay asserted below.
const sourcePrefix=(collection:string)=>({'2022-apr-sample-b':'sample-2022-apr-b','2022-dec-sample-a':'sample-2022-dec-a','2022-dec-sample-b':'sample-2022-dec-b'} as Record<string,string>)[collection]??collection;
const minimumSources=new Set(pre2023Scope.flatMap(collection=>Array.from({length:collection.count},(_,i)=>sourcePrefix(collection.collectionId)+'-'+(i+1))));
function expectedReadinessSummary(reviews:typeof pre2023Reviews,absentCollection?:string){
 const absentPrefix=absentCollection?sourcePrefix(absentCollection)+'-':undefined;
 const published=new Set(publishedSourceScope.eligibleSourceIds.filter(source=>minimumSources.has(source)&&(!absentPrefix||!source.startsWith(absentPrefix))));
 const reviewed=reviews.filter(review=>minimumSources.has(sourcePrefix(review.collectionId)+'-'+review.questionNumber));
 const identities=reviewed.map(review=>review.collectionId+':'+review.questionNumber);assert.equal(new Set(identities).size,identities.length,'no duplicate review projection');
 return{collections:pre2023Scope.length,requestedUnits:minimumSources.size,missingOriginals:minimumSources.size-published.size,
  originalSemanticsReviewed:reviewed.filter(review=>review.checks.originalSemantics==='pass').length,
  ready:reviewed.filter(review=>published.has(sourcePrefix(review.collectionId)+'-'+review.questionNumber)&&kinds.every(kind=>review.checks[kind]==='pass')).length};
}
const amCollections=[
 ['2017h29h-fe-am',[55,66]],['2017h29a-fe-am',[55]],['2018h30h-fe-am',[39,47,62]],
 ['2018h30a-fe-am',[39,65]],['2019h31h-fe-am',[41,51,67]],['2019r01a-fe-am',[55,57]],
]as const;
test('current inventory retains S205 and all 480 AM source positions, including explicit supplements and remaining holds',()=>{
 assert.equal(new Set(sourceScope).size,publishedSourceScope.declaredCount);
 assert.deepEqual(sourceScope.filter(s=>/^2019(?:h31h|r01a)-fe-pm-/.test(s)),[
  ...Array.from({length:13},(_,i)=>`2019h31h-fe-pm-${i+1}`),...Array.from({length:13},(_,i)=>`2019r01a-fe-pm-${i+1}`)]);
 assert.deepEqual(sourceScope.filter(s=>amCollections.some(([id])=>s.startsWith(id+'-'))).sort(),
  amCollections.flatMap(([id])=>Array.from({length:80},(_,i)=>`${id}-${i+1}`)).sort());
 assert.deepEqual(sourceExclusions['2025-b-6'],{reason:'JIS Q 27001:2023に依存する第三者部分の再配布・改変条件を未確認',sourceId:'source-ipa-2025-b-qs',checkedOn:'2026-10-07'});
 const heldFrom=(prefix:string,rows:readonly {number:number}[])=>rows.map(row=>prefix+'-'+row.number);
 const stage3Held=[...heldFrom('2016h28h-fe-am',springStage3Review.held),...heldFrom('2016h28a-fe-am',autumnStage3Review.held)];
 assert.deepEqual(sourceScope.filter(s=>s.startsWith('2016h28a-fe-am-')),Array.from({length:80},(_,i)=>'2016h28a-fe-am-'+(i+1)));
 assert.deepEqual(sourceScope.filter(s=>s.startsWith('2016h28h-fe-am-')),Array.from({length:80},(_,i)=>'2016h28h-fe-am-'+(i+1)));
 const historicalHolds=amCollections.flatMap(([id,numbers])=>numbers.map(n=>`${id}-${n}`));
 assert.equal(historicalHolds.length,13);
 const reviewed=new Set(pre2023Reviews.filter(row=>row.testFiles.length>0 && kinds.every(kind=>row.checks[kind]==='pass'))
   .map(row=>row.collectionId+'-'+row.questionNumber));
 const held=historicalHolds.filter(source=>!reviewed.has(source));
 assert.deepEqual(publishedSourceScope.retainedExclusionIds.slice().sort(),['2025-b-6',...held,...stage3Held].sort());
 for(const id of held){assert(sourceExclusions[id].reason.length>0);assert.match(sourceExclusions[id].checkedOn,/^\d{4}-\d{2}-\d{2}$/);}
 const actual=fixture();assertPublishedSourceScope(actual);assert.deepEqual(validateSourceInventory(actual),{declared:publishedSourceScope.declaredCount,included:publishedSourceScope.originalCount,excluded:publishedSourceScope.excludedCount});
 // This missing-booklet negative is an explicit control on today's catalog,
 // not a reconstruction or admission claim for a historical release.
 assert.throws(()=>validateSourceInventory(withoutSpringBooklet()),/SOURCE_INVENTORY/);
});
test('S205 ledger keeps13individual78field77group rows and binds any eventual pass to root source/App records',()=>{assert.equal(ledger.collectionId,'2019h31h-fe-pm');if(ledger.reviewAdmission.status==='pending'){assert.equal(ledger.candidateContentSHA256,null);assert.equal(ledger.normalApp.status,'pending');assert.equal(ledger.normalApp.evidence,null);assert.equal(ledger.rootSourceReview.evidence,null);}else{assert.match(ledger.candidateContentSHA256??'',/^[0-9a-f]{64}$/);assert.equal(ledger.status,'reviewed_source_and_normal_app');assert.equal(ledger.normalApp.status,'pass');assert.equal(ledger.rootSourceReview.status,'pass');assert.equal(ledger.normalApp.candidateContentSHA256,ledger.candidateContentSHA256);assert.equal(ledger.rootSourceReview.candidateContentSHA256,ledger.candidateContentSHA256);}assert.equal(ledger.distributionAdmission,false);assert.deepEqual(ledger.answerFieldCounts,[5,5,6,5,5,8,7,6,7,6,6,6,6]);assert.equal(ledger.questions.reduce((n,q)=>n+q.operationFields,0),78);assert.equal(ledger.questions.reduce((n,q)=>n+q.answerGroups,0),77);assert.deepEqual(ledger.questions.filter(q=>q.unorderedGroups.length).map(q=>[q.number,q.unorderedGroups]),[[7,[['c','d']]]]);assert.equal(ledger.questions.reduce((n,q)=>n+q.noCorrectAnswerFields,0),0);for(const q of ledger.questions){assert(q.originalId.endsWith('-'+q.number));assert(q.baseId.endsWith('-'+q.number));assert(q.generatorId.endsWith('-'+q.number));assert(q.testFiles.length);if(ledger.reviewAdmission.status==='pending')assert(kinds.every(k=>q.checks[k]==='pending'));else assert(kinds.every(k=>q.checks[k]==='pass'));}});
test('all four accepted older booklets retain their138reviews while the extra13 S205 rows expose no pass checks',()=>{const added=pre2023Reviews.filter(r=>r.collectionId==='2019h31h-fe-pm'),older=pre2023Reviews.filter(r=>olderCollections.has(r.collectionId));assert.equal(added.length,13);assert.deepEqual(added,spring2019BookletImportReviews());const candidate=structuredClone(ledger);candidate.status='pending_final_root_review_candidate_and_normal_app';candidate.reviewAdmission.status='pending';assert(spring2019BookletImportReviews(candidate).every(r=>Object.keys(r.checks).length===0));assert.equal(older.length,138);assert(older.every(r=>kinds.every(k=>r.checks[k]==='pass')));for(const id of['2017h29h-fe-pm','2017h29a-fe-pm','2018h30h-fe-pm','2018h30a-fe-pm'])assert.equal(older.filter(r=>r.collectionId===id).length,13);});
test('candidate metadata alone cannot clear normal App/source review; every missing/stale binding holds all13checks pending',()=>{const metadataOnly=structuredClone(ledger)as unknown as NonNullable<Parameters<typeof spring2019BookletImportReviews>[0]>;metadataOnly.status='reviewed_source_and_normal_app';metadataOnly.reviewAdmission.status='reviewed';metadataOnly.candidateContentSHA256='a'.repeat(64);metadataOnly.rootSourceReview={status:'pass',candidateContentSHA256:'a'.repeat(64),evidence:{path:'metadata-predicate-only/not-an-actual-source-review.json',sha256:'b'.repeat(64)}};metadataOnly.normalApp={status:'pass',candidateContentSHA256:'a'.repeat(64),evidence:{path:'metadata-predicate-only/not-an-actual-App-run.json',sha256:'c'.repeat(64)}};for(const kind of kinds){metadataOnly.checks[kind]='pass';for(const q of metadataOnly.questions)q.checks[kind]='pass';}assert(spring2019BookletImportReviews(metadataOnly).every(r=>kinds.every(k=>r.checks[k]==='pass')));const mutations:((x:NonNullable<typeof metadataOnly>)=>void)[]=[x=>{x.status='pending';},x=>{x.reviewAdmission.status='pending';},x=>{x.candidateContentSHA256=null;},x=>{x.candidateContentSHA256='excluded186-is-not-a-root-candidate';},x=>{x.rootSourceReview.status='pending';},x=>{x.normalApp.status='pending';},x=>{x.rootSourceReview.candidateContentSHA256='d'.repeat(64);},x=>{x.normalApp.candidateContentSHA256='d'.repeat(64);},x=>{x.normalApp.evidence=null;},x=>{x.rootSourceReview.evidence=null;},...kinds.map(k=>(x:NonNullable<typeof metadataOnly>)=>{x.checks[k]='pending';})];for(const mutate of mutations){const bad=structuredClone(metadataOnly);mutate(bad);assert(spring2019BookletImportReviews(bad).every(r=>Object.keys(r.checks).length===0));}for(const k of kinds){const missing=structuredClone(metadataOnly);delete missing.questions[12].checks[k];const rows=spring2019BookletImportReviews(missing);assert.equal(rows[12].checks[k],undefined);assert(rows.slice(0,12).every(r=>kinds.every(k=>r.checks[k]==='pass')));}});
function assertArchivedObligations(report: ReturnType<typeof auditPre2023Readiness>, reviews: typeof pre2023Reviews) {
  assert.equal(pre2009InventoryScope.length, 20);
  const scoped = new Set(pre2009InventoryScope.map(collection => collection.collectionId));
  const archivedReviews = reviews.filter(review => scoped.has(review.collectionId));
  assert.equal(report.scopeDiscovery.acceptedInventoryUnits, 930);
  assert.equal(report.scopeDiscovery.pendingMaterialUnits, 930 - archivedReviews.filter(review => review.checks.rights === 'pass').length);
  for (const collection of report.collections.filter(collection => scoped.has(collection.id))) {
    const approved = archivedReviews.filter(review => review.collectionId === collection.id &&
      kinds.every(kind => review.checks[kind] === 'pass'));
    assert.equal(collection.ready, approved.length);
    for (const question of collection.questions) {
      if (approved.some(review => review.questionNumber === question.number)) {
        assert.deepEqual(question.pending, []);
      } else if (!archivedReviews.some(review => review.collectionId === collection.id && review.questionNumber === question.number)) {
        assert(pre2009HardPending.every(check => question.pending.includes(check)));
      }
    }
  }
}

test('S205 pending ledger preserves the known scope, archived source obligations and unknown boundaries', () => {
  const candidate = structuredClone(ledger);
  candidate.status = 'pending_final_root_review_candidate_and_normal_app';
  candidate.reviewAdmission.status = 'pending';
  const pendingReviews = [
    ...pre2023Reviews.filter(review => review.collectionId !== '2019h31h-fe-pm'),
    ...spring2019BookletImportReviews(candidate),
  ];
  const report = auditPre2023Readiness(withoutSpringBooklet(), evidence(), pendingReviews);
  assert.equal(report.status, 'not_ready');
  assert.deepEqual(report.summary, expectedReadinessSummary(pendingReviews, '2019h31h-fe-pm'));
  assert.equal(pre2023Scope.length, 67);
  assert.equal(pre2023Scope.reduce((sum, collection) => sum + collection.count, 0), 3062);
  assert.equal(report.scopeDiscovery.unknownBoundaryUnits, null);
  assertArchivedObligations(report, pendingReviews);
  const collection = report.collections.find(item => item.id === '2019h31h-fe-pm')!;
  assert.equal(collection.questions.length, 13);
  assert.equal(collection.ready, 0);
  for (const question of collection.questions)
    assert(['missing_original', ...kinds].every(check => question.pending.includes(check)));
});

test('actual S205 readiness remains gated by the eventual root ledger; the known67/3062 minimum never becomes globally ready', () => {
  const report = auditPre2023Readiness(fixture(), evidence());
  const collection = report.collections.find(item => item.id === '2019h31h-fe-pm')!;
  assert.equal(report.status, 'not_ready');
  assert.equal(report.summary.collections, 67);
  assert.equal(report.summary.requestedUnits, 3062);
  assert.deepEqual(report.summary, expectedReadinessSummary(pre2023Reviews));
  const recorded = spring2019BookletImportReviews().every(review => kinds.every(kind => review.checks[kind] === 'pass'));
  assert.equal(collection.ready, recorded ? 13 : 0);
  if (!recorded) for (const question of collection.questions)
    assert(kinds.every(kind => question.pending.includes(kind)));
  assert.equal(report.scopeDiscovery.unknownBoundaryUnits, null);
  assertArchivedObligations(report, pre2023Reviews);
});
