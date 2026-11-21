import assert from 'node:assert/strict';
import test, { before } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fixture, installFixtureGenerators } from '../../fixtures';
import official from '../../fixtures/legacy-2015-autumn-am-official-answers.json';
import { sourceExclusions, sourceScope } from '../../../scripts/source-inventory';
import { bookmarkTemplate, makeBookmark } from '../../../src/core/bookmarks';
import { contentHash } from '../../../src/core/hash';
import { menuSourceGroups, menuSubjectOptions } from '../../../src/core/menu-selection';
import { mixProfile } from '../../../src/core/mix-profile';
import { emptySearch, findSearchDocuments, questionSearchDocuments, searchableQuestions } from '../../../src/core/search';
import { selectQuestions } from '../../../src/core/selection';
import { finishRun, prepareRun, remaining, startRun, updateAnswer, validateRun } from '../../../src/core/session';
import { sourceCollections } from '../../../src/core/source-collections';
import { displayQuestionNumber } from '../../../src/core/source-label';
import { refOf, type Run, type Selection } from '../../../src/core/types';
import { schema, validateBundle } from '../../../src/core/validation';
import { materialPages } from '../../../src/ui/MaterialViewer';
import { SourceFigure } from '../../../src/ui/SourceFigure';

const collection = official.collectionId;
const setId = `set-annual-${collection}`;
const held = official.records.filter(row => Object.hasOwn(sourceExclusions, `${collection}-${row.number}`)).map(row => row.number);
const published = official.records.filter(row => !held.includes(row.number));
const originalId = (n: number) => `question-ipa-${collection}-${n}`;
const config = (kind: 'annual' | 'mix'): Selection => ({ subject: 'A', kind, mode: 'practice', size: 'public',
  bindingMode: kind === 'annual' ? 'original_data' : 'generated_values',
  ...(kind === 'annual' ? { sourceCollectionId: setId } : { mixProfileCollectionId: setId }),
});

before(installFixtureGenerators);

test('S3-005 preserves all official obligations and admits only the reviewed source, base and generator pairs', async () => {
  const bundle = fixture();
  const annual = sourceCollections(bundle, 'A').find(item => item.id === setId);
  assert(annual);
  assert.equal(official.records.length, 80);
  assert.deepEqual(held, []);
  assert.equal(annual.questionRefs.length, 80);
  assert.deepEqual(sourceScope.filter(id => id.startsWith(`${collection}-`)), official.records.map(row => `${collection}-${row.number}`));
  assert.deepEqual(annual.questionRefs.map(ref => ref.questionId), published.map(row => originalId(row.number)));
  const questions = new Map(bundle.questions.map(question => [question.id, question]));
  const mix = bundle.sets.find(set => set.id === 'set-mix-a');
  assert(mix);
  assert.deepEqual(annual.questionRefs
    .map(ref => questions.get(ref.questionId)!)
    .filter(question => question.origin.kind === 'official_adaptation')
    .map(question => question.id), [originalId(40), originalId(55)]);
  for (const row of published) {
    const original = questions.get(originalId(row.number));
    assert(original);
    assert.equal(original.learning.area, row.officialArea);
    assert.equal(original.correctAnswer.choiceId, original.choices['アイウエ'.indexOf(row.officialKey)].id);
    assert.equal(original.origin.sourceRefs.find(ref => ref.locator.questionNumber)?.locator.page, row.physicalPage);
    const { base, template } = bookmarkTemplate(bundle, refOf(original));
    assert.equal(await contentHash(base), template.originalContentSha256);
    assert.deepEqual(mix.generationBindings.filter(binding => binding.questionRef.questionId === base.id),
      [{ questionRef: refOf(base), templateRef: { id: template.id, revision: template.revision } }]);
    assert.equal(base.choiceShuffleAllowed, false);
    if (row.number === 50) {
      const licensed = [original.prompt.attribution, base.prompt.attribution, template.attribution];
      for (const attribution of licensed) {
        assert(attribution.sourceRefs.some(ref => ref.locator.page === 28 && ref.locator.section?.includes('4.4.2.2')));
        const rights = attribution.rightsRefs.map(id => bundle.rights.find(right => right.id === id)?.licenseId);
        assert(rights.includes('LicenseRef-IPA-Past-Exam'));
        assert(rights.includes('CC-BY-SA-2.1-JP'));
      }
      assert.deepEqual(original.correctAnswer.attribution.rightsRefs, [`rights-ipa-${collection}-50`]);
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

test('S3-005 uses its year and period, the admitted count and the official 150-minute limit in both modes', () => {
  const bundle = fixture();
  const group = menuSourceGroups(bundle).find(item => item.collections.some(collection => collection.id === setId));
  assert(group);
  assert.equal(group.title, '旧制度 · 2015年度 秋期');
  const afternoonAvailable = sourceScope.some(id => id.startsWith('2015h27a-fe-pm-') && !Object.hasOwn(sourceExclusions, id));
  assert.deepEqual(menuSubjectOptions(group).map(option => [option.title, option.available]),
    [['旧制度・午前', true], ['旧制度・午後', afternoonAvailable]]);
  const annual = group.collections.find(collection => collection.id === setId);
  assert(annual);
  const practice = bundle.exams.find(exam => exam.mode === 'practice' &&
    annual.examConfigRefs.some(ref => ref.id === exam.id && ref.revision === exam.revision));
  assert(practice);
  assert.equal(practice.questionCount, 80);
  assert.equal(practice.timeLimitSeconds, 9000);
  assert.equal(practice.practiceScope, 'public_subset');
  const profile = mixProfile(bundle, config('mix'));
  assert.deepEqual(profile.quota, Object.fromEntries(['technology', 'management', 'strategy'].map(area =>
    [area, published.filter(row => row.officialArea === area).length])));
  for (const kind of ['annual', 'mix'] as const) {
    const selected = selectQuestions(bundle, config(kind), items => items);
    assert.equal(selected.questions.length, published.length);
    assert.equal(selected.exam.questionCount, published.length);
    assert.equal(selected.exam.timeLimitSeconds, official.officialTimeLimitSeconds);
    assert.equal(selected.exam.practiceScope, 'public_subset');
  }
});

test('S3-005 keeps search, bookmark identity and original numbering across publication gaps', () => {
  const bundle = fixture();
  const originals = searchableQuestions(bundle).filter(question => question.id.startsWith(`question-ipa-${collection}-`));
  assert.deepEqual(originals.map(question => question.id).sort(), published.map(row => originalId(row.number)).sort());
  const matched = findSearchDocuments(questionSearchDocuments(bundle), { ...emptySearch, query: 'NANDゲート', year: 2015 });
  assert(matched.some(result => result.question.id === originalId(23)));
  for (const row of published) {
    const original = originals.find(item => item.id === originalId(row.number));
    assert(original);
    assert.equal(displayQuestionNumber(original, 0), String(row.number));
    const { base } = bookmarkTemplate(bundle, refOf(original));
    assert.deepEqual(makeBookmark(bundle, refOf(base), 0), makeBookmark(bundle, refOf(original), 0));
  }
});

test('S3-005 original and mix practice preserve timing, answered choices and actual grading denominator on resume', async () => {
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

test('S3-005 places its own two common pages after the question, with 2015 versions and nine accessible logic symbols', () => {
  const bundle = fixture();
  const original = bundle.questions.find(question => question.id === originalId(23));
  assert(original);
  const { base } = bookmarkTemplate(bundle, refOf(original));
  for (const question of [original, base]) {
    const pages = materialPages(question);
    assert.deepEqual(pages[0].content.blocks, question.prompt.blocks);
    assert.equal(pages.filter(page => page.commonReference).length, 2);
  }
  const pages = materialPages(base).filter(page => page.commonReference);
  const standards = pages[0].content.blocks.find(block => block.type === 'table');
  assert(standards?.type === 'table');
  assert.deepEqual(standards.rows.slice(0, 2), [['JIS Q 9001', 'JIS Q 9001:2008'], ['JIS Q 14001', 'JIS Q 14001:2004']]);
  const diagram = pages[1].content.blocks[0];
  assert(diagram.type === 'diagram' && diagram.scene.kind === 'source_figure');
  const html = renderToStaticMarkup(createElement(SourceFigure, { scene: diagram.scene, caption: diagram.caption }));
  assert(html.includes('data-common-reference="2015h27a-fe-am-p3"'));
  assert.equal([...html.matchAll(/data-common-gate=/g)].length, 9);
  assert(html.includes('論理状態の反転又は否定'));
});

test('2015秋午前問40の固定改変版を原問番号で検索・保存でき、生成基準に出典を継承する', async () => {
  const bundle = fixture(), original = bundle.questions.find(question => question.id === originalId(40))!;
  assert.equal(original.origin.kind, 'official_adaptation');
  assert.equal(original.origin.isModified, true);
  assert.deepEqual(original.origin.derivedFrom, []);
  assert.equal(original.origin.changes[0].affectsAnswer, false);
  assert.equal(original.correctAnswer.attribution.origin, 'official');
  assert.deepEqual(original.assetRefs, []);
  assert.deepEqual(original.choices.map(choice => choice.content.attribution.origin), Array(4).fill('adapted'));
  const { base, template } = bookmarkTemplate(bundle, refOf(original));
  assert.deepEqual(base.origin.derivedFrom, [refOf(original)]);
  assert.deepEqual(base.prompt.attribution, original.prompt.attribution);
  assert.equal(materialPages(original).filter(page => page.commonReference).length, 2);
  const found = findSearchDocuments(questionSearchDocuments(bundle), { ...emptySearch, query: 'ISMS適合性評価制度', year: 2015 });
  assert(found.some(result => result.question.id === original.id));

  const unmodified = structuredClone(original);
  unmodified.origin.isModified = false;
  assert.throws(() => schema('question', unmodified), { code: 'SCHEMA' });
  const primary = original.origin.sourceRefs[0], promptPrimary = original.prompt.attribution.sourceRefs[0];
  primary.locator.page = 19;
  await assert.rejects(validateBundle(bundle), { code: 'SOURCE_INHERITANCE' });
  primary.locator.page = 18;
  original.origin.sourceRefs.push({ ...primary, locator: { ...primary.locator, questionNumber: '41' } });
  await assert.rejects(validateBundle(bundle), { code: 'SOURCE_INHERITANCE' });
  original.origin.sourceRefs.pop();
  primary.locator.questionNumber = promptPrimary.locator.questionNumber = '41';
  await assert.rejects(validateBundle(bundle), { code: 'SOURCE_INHERITANCE' });

  primary.locator.questionNumber = promptPrimary.locator.questionNumber = '40';
  for (const ref of [primary, promptPrimary, base.origin.sourceRefs[0], base.prompt.attribution.sourceRefs[0]])
    delete ref.locator.page;
  template.originalContentSha256 = await contentHash(base);
  await assert.rejects(validateBundle(bundle), {
    code: 'SOURCE_INHERITANCE', message: /年度別の改変版では公式冊子の同じ原問番号・ページ/,
  });
});

test('2015秋午前問55は公式出典と正答を保持した固定改変版を原問番号で利用できる', () => {
  const bundle = fixture();
  const original = bundle.questions.find(question => question.id === originalId(55));
  assert(original);
  assert.equal(original.origin.kind, 'official_adaptation');
  assert.equal(original.origin.isModified, true);
  assert.equal(original.origin.modificationBasis, 'official_source');
  assert.deepEqual(original.origin.derivedFrom, []);
  assert.equal(original.origin.changes[0].affectsAnswer, false);
  assert.equal(original.choiceShuffleAllowed, false);
  assert.deepEqual(original.assetRefs, []);
  assert.equal(displayQuestionNumber(original, 0), '55');

  const [paper] = original.origin.sourceRefs;
  const [answer] = original.correctAnswer.attribution.sourceRefs;
  assert.deepEqual([paper.sourceId, paper.locator.page, paper.locator.questionNumber],
    [`source-ipa-${collection}-qs`, 24, '55']);
  assert.equal(original.correctAnswer.attribution.origin, 'official');
  assert.deepEqual([answer.sourceId, answer.locator.page, answer.locator.questionNumber],
    [`source-ipa-${collection}-ans`, 1, '55']);
  assert.equal(bundle.sources.find(source => source.id === paper.sourceId)?.sha256, official.questionPaperSHA256);
  assert.equal(bundle.sources.find(source => source.id === answer.sourceId)?.sha256, official.answerPaperSHA256);
  const row = official.records.find(item => item.number === 55);
  assert(row && row.officialKey === 'イ');
  const correctIndex = original.choices.findIndex(choice => choice.id === original.correctAnswer.choiceId);
  assert.equal('アイウエ'[correctIndex], row.officialKey);

  const { base, template } = bookmarkTemplate(bundle, refOf(original));
  assert.deepEqual(base.origin.derivedFrom, [refOf(original)]);
  assert.deepEqual(base.origin.sourceRefs, original.origin.sourceRefs);
  assert.deepEqual(template.referenceParameters.values, [1]);
  assert.equal(base.choices.findIndex(choice => choice.id === base.correctAnswer.choiceId), correctIndex);
  assert.equal(materialPages(original).filter(page => page.commonReference).length, 2);
});
