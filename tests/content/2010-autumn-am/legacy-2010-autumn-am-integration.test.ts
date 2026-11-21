import assert from 'node:assert/strict';
import test, { before } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fixture, installFixtureGenerators } from '../../fixtures';
import official from '../../fixtures/legacy-2010-autumn-am-official-answers.json';
import review from '../../../scripts/source-evidence/legacy-2010-autumn-am-source-review.json';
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
import { materialPages } from '../../../src/ui/MaterialViewer';
import { SourceFigure } from '../../../src/ui/SourceFigure';

const collection = official.collectionId;
const setId = `set-annual-${collection}`;
const held = official.records.filter(row => Object.hasOwn(sourceExclusions, row.source)).map(row => row.number);
const published = official.records.filter(row => !held.includes(row.number));
const originalId = (n: number) => `question-ipa-${collection}-${n}`;
const config = (kind: 'annual' | 'mix'): Selection => ({ subject: 'A', kind, mode: 'practice', size: 'public',
  bindingMode: kind === 'annual' ? 'original_data' : 'generated_values',
  ...(kind === 'annual' ? { sourceCollectionId: setId } : { mixProfileCollectionId: setId }),
});

before(installFixtureGenerators);

test('S3-025 preserves all official obligations and admits only the reviewed source, base and generator pairs', async () => {
  const bundle = fixture();
  const annual = sourceCollections(bundle, 'A').find(item => item.id === setId);
  assert(annual);
  assert.equal(official.records.length, 80);
  assert.deepEqual(held, []);
  assert.equal(annual.questionRefs.length, 80);
  assert.equal(published.length + held.length, official.officialQuestionCount);
  assert.deepEqual(sourceScope.filter(id => id.startsWith(`${collection}-`)), official.records.map(row => `${collection}-${row.number}`));
  assert.deepEqual(annual.questionRefs.map(ref => ref.questionId), published.map(row => originalId(row.number)));
  const questions = new Map(bundle.questions.map(question => [question.id, question]));
  const mix = bundle.sets.find(set => set.id === 'set-mix-a');
  assert(mix);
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
  }
  for (const n of held) {
    const source = `${collection}-${n}`;
    assert(Object.hasOwn(sourceExclusions, source));
    assert(!questions.has(originalId(n)) && !questions.has(`question-template-source-${source}`));
    assert(!bundle.templates.some(template => template.id === `template-source-${source}`));
    assert(!bundle.assets.some(asset => asset.id === `asset-ipa-${source}`));
  }
});

test('S3-025 uses its year and period, the admitted count and the official 150-minute limit in both modes', () => {
  const bundle = fixture();
  const group = menuSourceGroups(bundle).find(item => item.collections.some(collection => collection.id === setId));
  assert(group);
  assert.equal(group.title, '旧制度 · 2010年度 秋期');
  assert.equal(group.period, '秋期');
  assert(!group.collections.some(collection => collection.id === 'set-annual-2010h22h-fe-am'));
  const afternoonAvailable = sourceScope.some(id => id.startsWith('2010h22a-fe-pm-') && !Object.hasOwn(sourceExclusions, id));
  assert.deepEqual(menuSubjectOptions(group).map(option => [option.title, option.available]),
    [['旧制度・午前', true], ['旧制度・午後', afternoonAvailable]]);
  const annual = group.collections.find(collection => collection.id === setId);
  assert(annual);
  const exams = annual.examConfigRefs.map(ref =>
    bundle.exams.find(exam => exam.id === ref.id && exam.revision === ref.revision));
  assert.deepEqual(exams.map(exam => [exam?.mode, exam?.questionCount]), [['study', 80], ['practice', 80]]);
  assert.equal(exams[1]?.timeLimitSeconds, 9000);
  assert.equal(exams[1]?.practiceScope, 'public_subset');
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

test('S3-025 keeps search, bookmark identity and original numbering across publication gaps', () => {
  const bundle = fixture();
  const originals = searchableQuestions(bundle).filter(question => question.id.startsWith(`question-ipa-${collection}-`));
  assert.deepEqual(originals.map(question => question.id).sort(), published.map(row => originalId(row.number)).sort());
  const matched = findSearchDocuments(questionSearchDocuments(bundle), { ...emptySearch, query: 'アローダイアグラム', year: 2010 });
  assert(matched.some(result => result.question.id === originalId(52)));
  for (const row of published) {
    const original = originals.find(item => item.id === originalId(row.number));
    assert(original);
    assert.equal(displayQuestionNumber(original, 0), String(row.number));
    const { base } = bookmarkTemplate(bundle, refOf(original));
    assert.deepEqual(makeBookmark(bundle, refOf(base), 0), makeBookmark(bundle, refOf(original), 0));
  }
});

test('S3-025 original and mix practice preserve timing, answered choices and actual grading denominator on resume', async () => {
  const bundle = fixture();
  for (const kind of ['annual', 'mix'] as const) {
    const selection = config(kind);
    let run = startRun(await prepareRun(bundle, selection, {}, 100000), 101000);
    assert.equal(run.issued.length, published.length);
    assert.equal(run.instances.length, kind === 'mix' ? published.length : 0);
    assert.equal(remaining(run, 101000), official.officialTimeLimitSeconds);
    const answeredIndex = kind === 'annual'
      ? run.issued.findIndex(question => question.id === originalId(27)) : 0;
    assert(answeredIndex >= 0);
    run.session.currentIndex = answeredIndex;
    const correctChoice = run.issued[answeredIndex].correctAnswer.choiceId;
    assert(correctChoice);
    run = updateAnswer(run, correctChoice, 102000);
    const saved = JSON.parse(JSON.stringify(run)) as Run;
    await validateRun(saved);
    assert.equal(saved.session.currentIndex, answeredIndex);
    assert.equal(saved.session.entries[answeredIndex].selectedChoiceId, correctChoice);
    const completed = finishRun(saved, 'completed', 103000);
    await validateRun(completed);
    assert.equal(completed.result?.total, 80);
    assert.equal(completed.result?.correct, 1);
    assert.equal(completed.result?.unanswered, 79);
  }
});

test('S3-025 follows each prompt with exactly one source-owned logic notation page', () => {
  const bundle = fixture();
  const original = bundle.questions.find(question => question.id === originalId(24));
  assert(original);
  const { base, template } = bookmarkTemplate(bundle, refOf(original));
  for (const question of [original, base]) {
    const pages = materialPages(question);
    assert.deepEqual(pages[0].content.blocks, question.prompt.blocks);
    const common = pages.filter(page => page.commonReference);
    assert.equal(common.length, 1);
    const appended = question.origin.sourceRefs.filter(ref => !ref.locator.questionNumber);
    assert.deepEqual(appended.map(ref => [ref.sourceId, ref.locator.page]), [[`source-ipa-${collection}-qs`, 2]]);
  }
  assert.deepEqual(template.attribution.sourceRefs.filter(ref => !ref.locator.questionNumber).map(ref => ref.locator.page), [2]);
  const diagram = materialPages(base).find(page => page.commonReference)?.content.blocks[0];
  assert(diagram?.type === 'diagram' && diagram.scene.kind === 'source_figure');
  const html = renderToStaticMarkup(createElement(SourceFigure, { scene: diagram.scene, caption: diagram.caption }));
  assert(html.includes('data-common-reference="2010h22a-fe-am-p2"'));
  assert.equal([...html.matchAll(/data-common-gate=/g)].length, 9);
  assert(html.includes('各問題文中に注記がない限り'));
  assert(html.includes('論理状態の反転又は否定'));
});

test('S3-025 attributes each original and adaptation to the correct booklet and retains the IPA terms', () => {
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
    assert.equal(original.origin.kind, row.number === 27 ? 'official_adaptation' : 'official_reprint');
    assert.equal(original.origin.isModified, row.number === 27);
    const { base, template } = bookmarkTemplate(bundle, refOf(original));
    assert(base.origin.isModified);
    assert.equal(original.prompt.attribution.sourceRefs[0].sourceId, `source-ipa-${collection}-qs`);
    assert.equal(original.correctAnswer.attribution.sourceRefs[0].sourceId, `source-ipa-${collection}-ans`);
    assert(original.prompt.attribution.rightsRefs.includes(rightId));
    assert(base.prompt.attribution.rightsRefs.includes(rightId));
    assert(template.attribution.rightsRefs.includes(rightId));
    if (row.number === 27) {
      const questionRightId = rightId + '-27';
      assert.equal(bundle.rights.find(row => row.id === questionRightId)?.licenseId, 'LicenseRef-IPA-Past-Exam');
      assert.deepEqual(original.correctAnswer.attribution.rightsRefs, [questionRightId]);
      for (const attribution of [original.prompt.attribution, base.prompt.attribution, template.attribution])
        assert(attribution.rightsRefs.includes(questionRightId));
    }
    assert.deepEqual(original.explanation.attribution.rightsRefs, ['rights-original']);
    assert.deepEqual(base.explanation.attribution.rightsRefs, ['rights-original']);
  }
});

test('2010秋午前問27の固定改変は満足度を問う公式アと原冊子・解答・共通p.2を保持する', () => {
  const bundle = fixture();
  const original = bundle.questions.find(question => question.id === originalId(27));
  assert(original);
  assert.equal(original.origin.kind, 'official_adaptation');
  assert.equal(original.origin.isModified, true);
  assert.equal(original.origin.modificationBasis, 'official_source');
  assert.deepEqual(original.origin.derivedFrom, []);
  assert.equal(original.origin.changes[0].affectsAnswer, false);
  assert.equal(original.choiceShuffleAllowed, false);
  assert.deepEqual(original.assetRefs, []);
  assert(review.held.some(row => row.number === 27));
  assert(!bundle.assets.some(asset => asset.id === 'asset-ipa-' + collection + '-27'));
  assert.equal(displayQuestionNumber(original, 0), '27');
  const [context, goal] = original.prompt.blocks;
  assert(context?.type === 'paragraph' && goal?.type === 'paragraph');
  assert.match(context.text, /JIS Z 8521:1999.*有効さ.*効率.*満足度/);
  assert.equal(goal.text, '端末を利用した窓口の職員の満足度を評価したい。 この目的に最も適した方法はどれか。');

  const row = official.records.find(item => item.number === 27);
  assert(row && row.officialKey === 'ア');
  assert.equal(original.learning.area, row.officialArea);
  const [paper, common] = original.origin.sourceRefs;
  const [answer] = original.correctAnswer.attribution.sourceRefs;
  assert.deepEqual([paper.sourceId, paper.locator.page, paper.locator.questionNumber],
    ['source-ipa-' + collection + '-qs', row.physicalPage, '27']);
  assert.deepEqual([common.sourceId, common.locator.page, common.locator.questionNumber],
    [paper.sourceId, 2, undefined]);
  assert.equal(original.correctAnswer.attribution.origin, 'official');
  assert.deepEqual([answer.sourceId, answer.locator.page, answer.locator.questionNumber],
    ['source-ipa-' + collection + '-ans', 1, '27']);
  assert.equal(bundle.sources.find(source => source.id === paper.sourceId)?.sha256, official.questionPaperSHA256);
  assert.equal(bundle.sources.find(source => source.id === answer.sourceId)?.sha256, official.answerPaperSHA256);
  const correctIndex = original.choices.findIndex(choice => choice.id === original.correctAnswer.choiceId);
  assert.equal('アイウエ'[correctIndex], row.officialKey);

  const { base, template } = bookmarkTemplate(bundle, refOf(original));
  assert.deepEqual(base.origin.derivedFrom, [refOf(original)]);
  assert.deepEqual(base.origin.sourceRefs, original.origin.sourceRefs);
  assert.deepEqual(template.referenceParameters.values, [0]);
  assert.equal(base.choices.findIndex(choice => choice.id === base.correctAnswer.choiceId), correctIndex);
  for (const question of [original, base]) {
    const notation = materialPages(question).filter(page => page.commonReference);
    assert.equal(notation.length, 1);
    const diagram = notation[0].content.blocks[0];
    assert(diagram?.type === 'diagram' && diagram.scene.kind === 'source_figure');
    assert.equal(diagram.scene.profile, 'legacy-2010-autumn-am-24-common-gates');
  }
});
