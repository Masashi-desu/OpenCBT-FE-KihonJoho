import assert from 'node:assert/strict';
import test, { before } from 'node:test';
import { fixture, installFixtureGenerators } from '../../fixtures';
import official from '../../fixtures/legacy-2006-spring-am-official-answers.json';
import review from '../../../scripts/source-evidence/legacy-2006-spring-am-source-review.json';
import { sourceExclusions, sourceScope } from '../../../scripts/source-inventory';
import { bookmarkTemplate, makeBookmark } from '../../../src/core/bookmarks';
import { bindQuestion } from '../../../src/core/generation';
import { validateSourceFormat } from '../../../src/core/generation-formats';
import { contentHash } from '../../../src/core/hash';
import { menuSourceGroups, menuSubjectOptions } from '../../../src/core/menu-selection';
import { mixProfile } from '../../../src/core/mix-profile';
import { emptySearch, findSearchDocuments, questionSearchDocuments, searchableQuestions } from '../../../src/core/search';
import { selectQuestions } from '../../../src/core/selection';
import { finishRun, prepareRun, remaining, startRun, updateAnswer, validateRun } from '../../../src/core/session';
import { sourceCollections } from '../../../src/core/source-collections';
import { displayQuestionNumber } from '../../../src/core/source-label';
import { schema, validateFormula } from '../../../src/core/validation';
import { refOf, type Run, type Selection } from '../../../src/core/types';
import { materialPages } from '../../../src/ui/MaterialViewer';

const collection = official.collectionId;
const setId = `set-annual-${collection}`;
const held = official.records.filter(row => Object.hasOwn(sourceExclusions, row.source)).map(row => row.number);
const supplements = [32, 52];
const areaFor = (row: typeof official.records[number]) => supplements.includes(row.number) ? 'technology' : row.officialArea;
const published = official.records.filter(row => !held.includes(row.number));
const originalId = (n: number) => `question-ipa-${collection}-${n}`;
const config = (kind: 'annual' | 'mix'): Selection => ({ subject: 'A', kind, mode: 'practice', size: 'public',
  bindingMode: kind === 'annual' ? 'original_data' : 'generated_values',
  ...(kind === 'annual' ? { sourceCollectionId: setId } : { mixProfileCollectionId: setId }),
});

before(installFixtureGenerators);

test('S3-043 preserves all official obligations and admits only the reviewed source, base and generator pairs', async () => {
  const bundle = fixture();
  const annual = sourceCollections(bundle, 'A').find(item => item.id === setId);
  assert(annual);
  assert.equal(official.records.length, 80);
  assert.deepEqual(held, []);
  assert.equal(published.length + held.length, official.officialQuestionCount);
  assert.deepEqual(sourceScope.filter(id => id.startsWith(`${collection}-`)), official.records.map(row => `${collection}-${row.number}`));
  assert.deepEqual(annual.questionRefs.map(ref => ref.questionId), published.map(row => originalId(row.number)));
  const questions = new Map(bundle.questions.map(question => [question.id, question]));
  const mix = bundle.sets.find(set => set.id === 'set-mix-a');
  assert(mix);
  for (const row of published) {
    const original = questions.get(originalId(row.number));
    assert(original);
    assert.equal(original.learning.area, areaFor(row));
    assert.equal(original.correctAnswer.choiceId, original.choices['アイウエ'.indexOf(row.officialKey)].id);
    assert.equal(original.origin.sourceRefs.find(ref => ref.locator.questionNumber)?.locator.page, row.physicalPage);
    const { base, template } = bookmarkTemplate(bundle, refOf(original));
    assert.equal(await contentHash(base), template.originalContentSha256);
    assert.deepEqual(mix.generationBindings.filter(binding => binding.questionRef.questionId === base.id),
      [{ questionRef: refOf(base), templateRef: { id: template.id, revision: template.revision } }]);
    assert.equal(base.choiceShuffleAllowed, false);
    if (row.number === 8) {
      assert(original.origin.isModified && original.origin.changes.some(change => change.kind === 'diagram' && !change.affectsAnswer));
      assert.equal(original.prompt.blocks[0].type, 'image');
      assert.deepEqual(original.prompt.blocks.slice(1), ['00010100　00100011','00110010　01000001','01000001　00110010','01000010　00110010']
        .map((text, index) => ({ type: 'paragraph', text: 'アイウエ'[index] + '　' + text })));
      assert.deepEqual(original.choices.map(choice => choice.content.blocks), [...'アイウエ'].map(text => [{ type: 'paragraph', text }]));
      for (const question of [original, base]) {
        assert.equal(question.contexts.length, 1);
        const [context] = question.contexts;
        assert.match(context.title, /独立編集/);
        assert.equal(context.content.blocks[0].type, 'table');
        assert(context.content.attribution.rightsRefs.some(id => bundle.rights.find(right => right.id === id)?.licenseId === 'Unicode-3.0'));
      }
    }
    const fields = template.parameterDomain.fields;
    assert(fields);
    assert.equal(fields.length, 1);
    const [condition] = fields;
    assert.deepEqual([condition.minimum, condition.maximum], [0, 3]);
    for (let value = condition.minimum; value <= condition.maximum; value++) {
      const generated = bindQuestion(base, template, [value], 's3-041-format-check', '2026-11-15T00:00:00Z');
      assert.doesNotThrow(() => validateSourceFormat(generated, template), `問${row.number} 条件${value}`);
      assert.doesNotThrow(() => schema('question', generated), `問${row.number} 条件${value} の配布形式`);
      if (row.number === 8) assert(generated.contexts[0].content.attribution.rightsRefs.includes('rights-unicode-2006-spring-am-8'));
      for (const block of [...generated.prompt.blocks, ...generated.choices.flatMap(choice => choice.content.blocks)]) {
        if (block.type === 'formula' && block.format === 'latex')
          assert.doesNotThrow(() => validateFormula(block.text), `問${row.number} 条件${value} の数式`);
      }
    }
  }
  for (const n of held) {
    const source = `${collection}-${n}`;
    assert(Object.hasOwn(sourceExclusions, source));
    assert(!questions.has(originalId(n)) && !questions.has(`question-template-source-${source}`));
    assert(!bundle.templates.some(template => template.id === `template-source-${source}`));
    assert(!bundle.assets.some(asset => asset.id === `asset-ipa-${source}`));
  }
});

test('S3-043 uses its year and period, the admitted count and the official 150-minute limit in both modes', () => {
  const bundle = fixture();
  const group = menuSourceGroups(bundle).find(item => item.collections.some(collection => collection.id === setId));
  assert(group);
  assert.equal(group.title, '旧制度 · 2006年度 春期');
  assert.equal(group.period, '春期');
  const afternoonAvailable = group.collections.some(set => set.subject === 'B');
  assert.deepEqual(menuSubjectOptions(group).map(option => [option.title, option.available]),
    [['旧制度・午前', true], ['旧制度・午後', afternoonAvailable]]);
  const configured = bundle.exams.find(exam => exam.id === `exam-${collection}-practice`);
  assert.equal(configured?.practiceScope, 'public_subset');
  const profile = mixProfile(bundle, config('mix'));
  assert.deepEqual(profile.quota, Object.fromEntries(['technology', 'management', 'strategy'].map(area =>
    [area, published.filter(row => areaFor(row) === area).length])));
  for (const kind of ['annual', 'mix'] as const) {
    const selected = selectQuestions(bundle, config(kind), items => items);
    assert.equal(selected.questions.length, published.length);
    assert.equal(selected.exam.questionCount, published.length);
    assert.equal(selected.exam.timeLimitSeconds, official.officialTimeLimitSeconds);
    assert.equal(selected.exam.practiceScope, 'public_subset');
  }
});

test('S3-043 keeps search, bookmark identity and original numbering across publication gaps', () => {
  const bundle = fixture();
  const originals = searchableQuestions(bundle).filter(question => question.id.startsWith(`question-ipa-${collection}-`));
  assert.deepEqual(originals.map(question => question.id).sort(), published.map(row => originalId(row.number)).sort());
  const matched = findSearchDocuments(questionSearchDocuments(bundle), { ...emptySearch, query: '著作権法', year: 2006 });
  assert(matched.some(result => result.question.id === originalId(80)));
  for (const row of published) {
    const original = originals.find(item => item.id === originalId(row.number));
    assert(original);
    assert.equal(displayQuestionNumber(original, 0), String(row.number));
    const { base } = bookmarkTemplate(bundle, refOf(original));
    assert.deepEqual(makeBookmark(bundle, refOf(base), 0), makeBookmark(bundle, refOf(original), 0));
  }
});

test('S3-043 original and mix practice preserve timing, answered choices and actual grading denominator on resume', async () => {
  const bundle = fixture();
  for (const kind of ['annual', 'mix'] as const) {
    const selection = config(kind);
    let run = startRun(await prepareRun(bundle, selection, {}, 100000), 101000);
    assert.equal(run.issued.length, published.length);
    assert.equal(run.instances.length, kind === 'mix' ? published.length : 0);
    assert.equal(remaining(run, 101000), official.officialTimeLimitSeconds);
    run = updateAnswer(run, run.issued[0].correctAnswer.choiceId, 102000);
    const saved = JSON.parse(JSON.stringify(run)) as Run;
    await validateRun(saved);
    assert.equal(saved.session.entries[0].selectedChoiceId, run.issued[0].correctAnswer.choiceId);
    const completed = finishRun(saved, 'completed', 103000);
    await validateRun(completed);
    assert.equal(completed.result?.total, published.length);
    assert.equal(completed.result?.correct, 1);
    assert.equal(completed.result?.unanswered, published.length - 1);
  }
});

test('S3-043 skips the verified blank pages and keeps held originals out of every bundle', () => {
  const bundle = fixture();
  assert.deepEqual(review.commonPages, []);
  assert(!bundle.assets.some(asset => asset.id.startsWith(`asset-ipa-${collection}-common-`)));
  for (const row of published) {
    const original = bundle.questions.find(question => question.id === originalId(row.number));
    assert(original);
    const { base, template } = bookmarkTemplate(bundle, refOf(original));
    assert(!materialPages(original).some(page => page.commonReference));
    assert(!materialPages(base).some(page => page.commonReference));
    assert(![...original.origin.sourceRefs, ...template.attribution.sourceRefs]
      .some(ref => [2, 39, 40].includes(ref.locator.page ?? 0)));
  }
});

test('S3-043 links both official papers through WARP and uses the original publisher terms', () => {
  const bundle = fixture();
  const prefix = `source-ipa-${collection}-`;
  const originalPublisher = '独立行政法人情報処理推進機構（IPA）';
  for (const [suffix, hash] of [['qs', official.questionPaperSHA256], ['ans', official.answerPaperSHA256]] as const) {
    const paper = bundle.sources.find(row => row.id === prefix + suffix);
    assert(paper);
    assert.equal(paper.publisher, originalPublisher);
    assert.equal(paper.sha256, hash);
    assert.equal(new URL(paper.url).hostname, 'warp.ndl.go.jp');
    assert(paper.title.includes('WARP保存版'));
    assert.match(paper.title, /^平成18年度 春期 基本情報技術者試験 午前 /);
    assert(typeof paper.dateNote === 'string' && paper.dateNote.includes('平成18年度春期'));
  }
  const archivePolicy = bundle.sources.find(row => row.id === prefix + 'warp-help');
  assert.equal(archivePolicy?.publisher, '国立国会図書館');
  assert.equal(archivePolicy?.url, 'https://warp.ndl.go.jp/info/help#section5-4');
  const rights = bundle.rights.find(row => row.id === `rights-ipa-${collection}`);
  assert.deepEqual(rights?.holders, [originalPublisher]);
  assert(rights?.evidence.some(ref => ref.sourceId === prefix + 'faq'));
  assert(rights?.evidence.some(ref => ref.sourceId === prefix + 'warp-help'));
});

test('S3-043 attributes each original and adaptation to the correct booklet and retains the IPA terms', () => {
  const bundle = fixture();
  const rightId = `rights-ipa-${collection}`;
  const rights = bundle.rights.find(row => row.id === rightId);
  assert(rights);
  assert.equal(rights.licenseId, 'LicenseRef-IPA-Past-Exam');
  assert.equal(rights.modificationNoticeRequired, true);
  assert(Object.values(rights.uses).every(value => value === 'allowed'));
  for (const row of published) {
    const original = bundle.questions.find(question => question.id === originalId(row.number));
    assert(original);
    assert.equal(original.origin.isModified, row.number === 8 || supplements.includes(row.number));
    const { base, template } = bookmarkTemplate(bundle, refOf(original));
    assert(base.origin.isModified);
    assert.equal(original.prompt.attribution.sourceRefs[0].sourceId, `source-ipa-${collection}-qs`);
    assert.equal(original.correctAnswer.attribution.sourceRefs[0].sourceId, `source-ipa-${collection}-ans`);
    const questionRight = supplements.includes(row.number) ? rightId + '-' + row.number + '-adapted' : rightId;
    assert(original.prompt.attribution.rightsRefs.includes(questionRight));
    assert(base.prompt.attribution.rightsRefs.includes(questionRight));
    assert(template.attribution.rightsRefs.includes(questionRight));
    assert.deepEqual(original.explanation.attribution.rightsRefs, ['rights-original']);
    assert.deepEqual(base.explanation.attribution.rightsRefs, ['rights-original']);
  }
});
