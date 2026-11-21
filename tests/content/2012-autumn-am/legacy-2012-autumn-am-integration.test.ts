import assert from 'node:assert/strict';
import test, { before } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fixture, installFixtureGenerators } from '../../fixtures';
import official from '../../fixtures/legacy-2012-autumn-am-official-answers.json';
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
import { AnswerChoices } from '../../../src/ui/AnswerChoices';
import { Content } from '../../../src/ui/Content';
import { SourceFigure } from '../../../src/ui/SourceFigure';

const collection = official.collectionId;
const supplements = [56, 66];
const setId = `set-annual-${collection}`;
const held = official.records.filter(row => Object.hasOwn(sourceExclusions, row.source)).map(row => row.number);
const published = official.records.filter(row => !held.includes(row.number));
const originalId = (n: number) => `question-ipa-${collection}-${n}`;
const config = (kind: 'annual' | 'mix'): Selection => ({ subject: 'A', kind, mode: 'practice', size: 'public',
  bindingMode: kind === 'annual' ? 'original_data' : 'generated_values',
  ...(kind === 'annual' ? { sourceCollectionId: setId } : { mixProfileCollectionId: setId }),
});

before(installFixtureGenerators);

test('S3-017 preserves all official obligations and admits only the reviewed source, base and generator pairs', async () => {
  const bundle = fixture();
  const annual = sourceCollections(bundle, 'A').find(item => item.id === setId);
  assert(annual);
  assert.equal(official.records.length, 80);
  assert.deepEqual(held, []);
  assert.equal(published.length, 80);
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
    if (supplements.includes(row.number)) {
      assert.equal(row.officialKey, 'ウ');
      assert.equal(original.origin.kind, 'official_adaptation');
      assert.equal(original.origin.isModified, true);
      assert.equal(original.origin.modificationBasis, 'official_source');
      assert.deepEqual(original.origin.derivedFrom, []);
      assert.deepEqual(base.origin.derivedFrom, [refOf(original)]);
      assert.equal(template.generatorRef.id, 'generator-source-' + row.source);
      assert.deepEqual(template.referenceParameters.values, row.number === 56 ? [2] : [0]);
      assert(original.origin.sourceRefs.some(ref => ref.sourceId === 'source-ipa-' + collection + '-qs'
        && ref.locator.questionNumber === String(row.number) && ref.locator.page === row.physicalPage));
      assert(original.correctAnswer.attribution.sourceRefs.some(ref => ref.sourceId === 'source-ipa-' + collection + '-ans'
        && ref.locator.questionNumber === String(row.number) && ref.locator.page === 1));
      assert(!bundle.assets.some(asset => asset.id === 'asset-ipa-' + row.source));
      for (const question of [original, base]) {
        assert.deepEqual(question.assetRefs, []);
        const pages = materialPages(question);
        assert.deepEqual(pages[0].content.blocks, question.prompt.blocks);
        const common = pages.filter(page => page.commonReference);
        assert.equal(common.length, 1);
        assert(common[0].label.includes('p.2'));
        assert.deepEqual(common[0].content.blocks.map(block => block.type), ['diagram']);
      }
      const props = { bundle, assetUrls: {} };
      const body = renderToStaticMarkup(createElement(Content, { ...props, content: original.prompt, showAttribution: false }));
      const choices = renderToStaticMarkup(createElement(AnswerChoices, {
        ...props, question: original, entry: { choiceOrder: original.choices.map(choice => choice.id) }, disabled: false, revealed: false,
      }));
      assert(!body.includes('<img') && !choices.includes('<img'));
      assert.equal((choices.match(/type="radio"/g) ?? []).length, 4);
    }
  }
});

test('S3-017 uses its year and period, the admitted count and the official 150-minute limit in both modes', () => {
  const bundle = fixture();
  const group = menuSourceGroups(bundle).find(item => item.collections.some(collection => collection.id === setId));
  assert(group);
  assert.equal(group.title, '旧制度 · 2012年度 秋期');
  const afternoonAvailable = sourceScope.some(id => id.startsWith('2012h24a-fe-pm-') && !Object.hasOwn(sourceExclusions, id));
  assert.deepEqual(menuSubjectOptions(group).map(option => [option.title, option.available]),
    [['旧制度・午前', true], ['旧制度・午後', afternoonAvailable]]);
  const configured = bundle.exams.find(exam => exam.id === `exam-${collection}-practice`);
  assert.equal(configured?.practiceScope, 'public_subset');
  assert.equal(configured?.timeLimitSeconds, 9000);
  assert.equal(configured?.questionCount, 80);
  assert.equal(bundle.exams.find(exam => exam.id === 'exam-' + collection + '-study')?.questionCount, 80);
  const profile = mixProfile(bundle, config('mix'));
  assert.deepEqual(profile.quota, { technology: 50, management: 10, strategy: 20 });
  assert.equal(profile.publicCount, 80);
  assert.equal(profile.questionCount, 80);
  for (const kind of ['annual', 'mix'] as const) {
    const selected = selectQuestions(bundle, config(kind), items => items);
    assert.equal(selected.questions.length, published.length);
    assert.equal(selected.exam.questionCount, published.length);
    assert.equal(selected.exam.timeLimitSeconds, official.officialTimeLimitSeconds);
    assert.equal(selected.exam.practiceScope, 'public_subset');
  }
});

test('S3-017 keeps search, bookmark identity and original numbering for every original question number', () => {
  const bundle = fixture();
  const originals = searchableQuestions(bundle).filter(question => question.id.startsWith(`question-ipa-${collection}-`));
  assert.deepEqual(originals.map(question => question.id).sort(), published.map(row => originalId(row.number)).sort());
  const matched = findSearchDocuments(questionSearchDocuments(bundle), { ...emptySearch, query: '実行時間のオーダ', year: 2012 });
  assert(matched.some(result => result.question.id === originalId(3)));
  for (const [number, query] of [[56, '問題管理'], [66, '共通フレーム2007']] as const) {
    const matches = findSearchDocuments(questionSearchDocuments(bundle), { ...emptySearch, query, year: 2012 });
    assert(matches.some(result => result.question.id === originalId(number)));
  }
  for (const row of published) {
    const original = originals.find(item => item.id === originalId(row.number));
    assert(original);
    assert.equal(displayQuestionNumber(original, 0), String(row.number));
    const { base } = bookmarkTemplate(bundle, refOf(original));
    assert.deepEqual(makeBookmark(bundle, refOf(base), 0), makeBookmark(bundle, refOf(original), 0));
  }
});

test('S3-017 original and mix practice preserve timing, answered choices and actual grading denominator on resume', async () => {
  const bundle = fixture();
  for (const kind of ['annual', 'mix'] as const) {
    const selection = config(kind);
    let run = startRun(await prepareRun(bundle, selection, {}, 100000), 101000);
    assert.equal(run.issued.length, published.length);
    assert.equal(run.instances.length, kind === 'mix' ? published.length : 0);
    assert.equal(remaining(run, 101000), official.officialTimeLimitSeconds);
    const indices = supplements.map(number => run.issued.findIndex(question => question.origin.sourceRefs.some(ref =>
      ref.sourceId === 'source-ipa-' + collection + '-qs' && ref.locator.questionNumber === String(number))));
    for (const index of indices) {
      assert(index >= 0);
      run.session.currentIndex = index;
      run = updateAnswer(run, run.issued[index].correctAnswer.choiceId, 102000);
    }
    const saved = JSON.parse(JSON.stringify(run)) as Run;
    await validateRun(saved);
    assert.equal(saved.session.currentIndex, indices.at(-1));
    assert.equal(remaining(saved, 103000), 8998);
    for (const index of indices)
      assert.equal(saved.session.entries[index].selectedChoiceId, run.issued[index].correctAnswer.choiceId);
    const completed = finishRun(saved, 'completed', 103000);
    await validateRun(completed);
    assert.equal(completed.result?.total, published.length);
    assert.equal(completed.result?.correct, supplements.length);
    assert.equal(completed.result?.unanswered, published.length - supplements.length);
  }
});

test('S3-017 follows each prompt with exactly one source-owned logic notation page', () => {
  const bundle = fixture();
  const original = bundle.questions.find(question => question.id === originalId(22));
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
  assert(html.includes('data-common-reference="2012h24a-fe-am-p2"'));
  assert.equal([...html.matchAll(/data-common-gate=/g)].length, 9);
  assert(html.includes('各問題文中に注記がない限り'));
  assert(html.includes('論理状態の反転又は否定'));
});

test('S3-017 attributes each original and adaptation to the correct booklet and retains the IPA terms', () => {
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
    assert.equal(original.origin.isModified, supplements.includes(row.number));
    const { base, template } = bookmarkTemplate(bundle, refOf(original));
    assert(base.origin.isModified);
    assert.equal(original.prompt.attribution.sourceRefs[0].sourceId, `source-ipa-${collection}-qs`);
    assert.equal(original.correctAnswer.attribution.sourceRefs[0].sourceId, `source-ipa-${collection}-ans`);
    const examRightId = row.number === 61 || supplements.includes(row.number) ? `rights-ipa-${row.source}` : rightId;
    assert.equal(bundle.rights.find(right => right.id === examRightId)?.licenseId, 'LicenseRef-IPA-Past-Exam');
    for (const attribution of [original.prompt.attribution, base.prompt.attribution, template.attribution]) {
      assert(attribution.rightsRefs.includes(examRightId));
      if (row.number === 61) {
        assert(attribution.rightsRefs.some(id => bundle.rights.find(right => right.id === id)?.licenseId === 'CC-BY-4.0'));
        assert(attribution.sourceRefs.some(ref => ref.sourceId.startsWith('source-meti-system-management-2004-')));
      }
    }
    assert.deepEqual(original.explanation.attribution.rightsRefs, ['rights-original']);
    assert.deepEqual(base.explanation.attribution.rightsRefs, ['rights-original']);
  }
});
