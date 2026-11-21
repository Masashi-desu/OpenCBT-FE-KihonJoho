import assert from 'node:assert/strict';
import test, { before } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fixture, installFixtureGenerators } from '../../fixtures';
import official from '../../fixtures/legacy-2014-spring-am-official-answers.json';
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
const supplementNumber = 56;
const setId = `set-annual-${collection}`;
const held = official.records.filter(row => Object.hasOwn(sourceExclusions, row.source)).map(row => row.number);
const published = official.records.filter(row => !held.includes(row.number));
const originalId = (n: number) => `question-ipa-${collection}-${n}`;
const config = (kind: 'annual' | 'mix'): Selection => ({ subject: 'A', kind, mode: 'practice', size: 'public',
  bindingMode: kind === 'annual' ? 'original_data' : 'generated_values',
  ...(kind === 'annual' ? { sourceCollectionId: setId } : { mixProfileCollectionId: setId }),
});

before(installFixtureGenerators);

test('S3-011 preserves all official obligations and admits only the reviewed source, base and generator pairs', async () => {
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
    if (row.number === supplementNumber) {
      assert.equal(original.origin.kind, 'official_adaptation');
      assert.equal(original.origin.modificationBasis, 'official_source');
      assert.equal(original.origin.isModified, true);
      assert.deepEqual(original.origin.derivedFrom, []);
      assert.deepEqual(base.origin.derivedFrom, [refOf(original)]);
      assert(original.origin.sourceRefs.some(ref => ref.sourceId === 'source-ipa-' + collection + '-qs'
        && ref.locator.questionNumber === String(supplementNumber) && ref.locator.page === row.physicalPage));
      assert(original.correctAnswer.attribution.sourceRefs.some(ref => ref.sourceId === 'source-ipa-' + collection + '-ans'
        && ref.locator.questionNumber === String(supplementNumber) && ref.locator.page === 1));
      const rightId = 'rights-ipa-' + row.source;
      const right = bundle.rights.find(right => right.id === rightId);
      assert(right?.licenseId === 'LicenseRef-IPA-Past-Exam');
      assert(!bundle.assets.some(asset => asset.id === 'asset-ipa-' + row.source));
      for (const question of [original, base]) {
        assert.deepEqual(question.assetRefs, []);
        const pages = materialPages(question);
        assert.deepEqual(pages[0].content.blocks, question.prompt.blocks);
        const common = pages.filter(page => page.commonReference);
        assert.equal(common.length, 2);
        common.forEach((page, index) => {
          assert(page.label.includes('p.' + (index + 2)));
          assert(page.content.blocks.every(block => block.type !== 'image'));
        });
        assert(question.choices.every(choice => choice.content.attribution.rightsRefs.includes(rightId)));
      }
      const props = { bundle, assetUrls: {} };
      const body = renderToStaticMarkup(createElement(Content, { ...props, content: original.prompt, showAttribution: false }));
      const choices = renderToStaticMarkup(createElement(AnswerChoices, {
        ...props, question: original, entry: { choiceOrder: original.choices.map(choice => choice.id) }, disabled: false, revealed: false,
      }));
      assert(!body.includes('<img'));
      assert.equal((choices.match(/type="radio"/g) ?? []).length, 4);
      assert(!choices.includes(' 正答'));
    }
    if (row.number === 61) {
      const guidance = original.prompt.attribution.sourceRefs.filter(ref => ref.sourceId.includes('cf2013-guidance'));
      assert.deepEqual(guidance.map(ref => ref.locator.page), [9, 12]);
      assert(base.choices.slice(0, 2).every(choice => choice.content.attribution.rightsRefs.some(id =>
        bundle.rights.find(right => right.id === id)?.licenseId === 'CC-BY-SA-2.1-JP')));
      assert(base.choices.slice(2).every(choice => choice.content.attribution.rightsRefs.every(id =>
        bundle.rights.find(right => right.id === id)?.licenseId !== 'CC-BY-SA-2.1-JP')));
    }
  }

});

test('S3-011 uses its year and period, the admitted count and the official 150-minute limit in both modes', () => {
  const bundle = fixture();
  const group = menuSourceGroups(bundle).find(item => item.collections.some(collection => collection.id === setId));
  assert(group);
  assert.equal(group.title, '旧制度 · 2014年度 春期');
  const afternoonAvailable = sourceScope.some(id => id.startsWith('2014h26h-fe-pm-') && !Object.hasOwn(sourceExclusions, id));
  assert.deepEqual(menuSubjectOptions(group).map(option => [option.title, option.available]),
    [['旧制度・午前', true], ['旧制度・午後', afternoonAvailable]]);
  const profile = mixProfile(bundle, config('mix'));
  assert.deepEqual(profile.quota, { technology: 50, management: 10, strategy: 20 });
  assert.equal(profile.publicCount, 80);
  assert.equal(profile.questionCount, 80);
  const annual = sourceCollections(bundle, 'A').find(item => item.id === setId);
  assert(annual);
  const stored = annual.examConfigRefs.map(ref => bundle.exams.find(exam => exam.id === ref.id && exam.revision === ref.revision));
  assert.deepEqual(stored.map(exam => exam?.mode).sort(), ['practice', 'study']);
  assert(stored.every(exam => exam?.questionCount === 80));
  const practice = stored.find(exam => exam?.mode === 'practice');
  assert.equal(practice?.practiceScope, 'public_subset');
  assert.equal(practice?.timeLimitSeconds, 9000);
  for (const kind of ['annual', 'mix'] as const) {
    const selected = selectQuestions(bundle, config(kind), items => items);
    assert.equal(selected.questions.length, published.length);
    assert.equal(selected.exam.questionCount, published.length);
    assert.equal(selected.exam.timeLimitSeconds, official.officialTimeLimitSeconds);
    assert.equal(selected.exam.practiceScope, 'public_subset');
  }
});

test('S3-011 keeps search, bookmark identity and original numbering for the complete booklet', () => {
  const bundle = fixture();
  const originals = searchableQuestions(bundle).filter(question => question.id.startsWith(`question-ipa-${collection}-`));
  assert.deepEqual(originals.map(question => question.id).sort(), published.map(row => originalId(row.number)).sort());
  const matched = findSearchDocuments(questionSearchDocuments(bundle), { ...emptySearch, query: '10進小数', year: 2014 });
  assert(matched.some(result => result.question.id === originalId(1)));
  const supplement = findSearchDocuments(questionSearchDocuments(bundle), { ...emptySearch, query: '既知の誤り', year: 2014 });
  assert(supplement.some(result => result.question.id === originalId(supplementNumber)));
  for (const row of published) {
    const original = originals.find(item => item.id === originalId(row.number));
    assert(original);
    assert.equal(displayQuestionNumber(original, 0), String(row.number));
    const { base } = bookmarkTemplate(bundle, refOf(original));
    assert.deepEqual(makeBookmark(bundle, refOf(base), 0), makeBookmark(bundle, refOf(original), 0));
  }
});

test('S3-011 original and mix practice preserve timing, answered choices and actual grading denominator on resume', async () => {
  const bundle = fixture();
  for (const kind of ['annual', 'mix'] as const) {
    const selection = config(kind);
    let run = startRun(await prepareRun(bundle, selection, {}, 100000), 101000);
    assert.equal(run.issued.length, published.length);
    assert.equal(run.instances.length, kind === 'mix' ? published.length : 0);
    assert.equal(remaining(run, 101000), official.officialTimeLimitSeconds);
    const index = run.issued.findIndex(question => question.origin.sourceRefs.some(ref =>
      ref.sourceId === 'source-ipa-' + collection + '-qs' && ref.locator.questionNumber === String(supplementNumber)));
    assert(index >= 0);
    run.session.currentIndex = index;
    run = updateAnswer(run, run.issued[index].correctAnswer.choiceId, 102000);
    const saved = JSON.parse(JSON.stringify(run)) as Run;
    await validateRun(saved);
    assert.equal(saved.session.currentIndex, index);
    assert.equal(saved.session.entries[index].selectedChoiceId, run.issued[index].correctAnswer.choiceId);
    assert.equal(remaining(saved, 103000), 8998);
    const completed = finishRun(saved, 'completed', 103000);
    await validateRun(completed);
    assert.equal(completed.result?.total, published.length);
    assert.equal(completed.result?.correct, 1);
    assert.equal(completed.result?.unanswered, published.length - 1);
  }
});

test('S3-011 places its own two common pages after the question, with the spring source identity, exact versions and nine accessible logic symbols', () => {
  const bundle = fixture();
  const original = bundle.questions.find(question => question.id === originalId(22));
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
  assert.equal(standards.rows.length, 12);
  assert.deepEqual(standards.rows.filter(([name]) => ['JIS Q 27001', 'JIS Q 27002', 'PMBOK'].includes(name)), [
    ['JIS Q 27001', 'JIS Q 27001:2006'], ['JIS Q 27002', 'JIS Q 27002:2006'], ['PMBOK', 'PMBOK ガイド 第4版'],
  ]);
  assert(!standards.rows.some(([name]) => name === 'JIS Q 27000'));
  const diagram = pages[1].content.blocks[0];
  assert(diagram.type === 'diagram' && diagram.scene.kind === 'source_figure');
  const html = renderToStaticMarkup(createElement(SourceFigure, { scene: diagram.scene, caption: diagram.caption }));
  assert(html.includes('data-common-reference="2014h26h-fe-am-p3"'));
  assert.equal([...html.matchAll(/data-common-gate=/g)].length, 9);
  assert(html.includes('論理状態の反転又は否定'));
});

test('S3-011 keeps the government source and PDL attribution on Q65 only', () => {
  const bundle = fixture();
  const rightId = `rights-meti-${collection}-65`;
  const right = bundle.rights.find(record => record.id === rightId);
  assert(right);
  assert.equal(right.licenseId, 'PDL-1.0');
  assert.deepEqual(right.holders, ['経済産業省']);
  assert.deepEqual(right.evidence.map(ref => bundle.sources.find(source => source.id === ref.sourceId)?.url), [
    'https://www.meti.go.jp/policy/netsecurity/docs/secgov/2007_ZaimuHoukokuNiKakaruITTouseiGuidance.pdf',
    'https://www.meti.go.jp/main/rules.html',
    'https://www.digital.go.jp/resources/open_data/public_data_license_v1.0',
  ]);
  const withRight = bundle.questions.filter(question => question.prompt.attribution.rightsRefs.includes(rightId));
  assert.deepEqual(withRight.map(question => question.id).sort(), [originalId(65), `question-template-source-${collection}-65`].sort());
  assert.equal(bundle.assets.filter(asset => asset.attribution.rightsRefs.includes(rightId)).length, 1);
  for (const question of withRight) {
    assert(question.prompt.attribution.sourceRefs.some(ref => ref.sourceId === right.evidence[0].sourceId));
    assert(!question.correctAnswer.attribution.rightsRefs.includes(rightId));
  }
  const template = bundle.templates.find(item => item.id === `template-source-${collection}-65`);
  assert(template?.attribution.rightsRefs.includes(rightId));
});
