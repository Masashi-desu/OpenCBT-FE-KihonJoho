import assert from 'node:assert/strict';
import test, { before } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fixture, installFixtureGenerators } from '../../fixtures';
import official from '../../fixtures/legacy-2009-autumn-am-official-answers.json';
import review from '../../../scripts/source-evidence/legacy-2009-autumn-am-source-review.json';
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
import { refOf, type Run, type Selection } from '../../../src/core/types';
import { AnswerChoices } from '../../../src/ui/AnswerChoices';
import { Content } from '../../../src/ui/Content';
import { materialPages } from '../../../src/ui/MaterialViewer';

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

test('S3-029 preserves all official obligations and admits only the reviewed source, base and generator pairs', async () => {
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
    if (row.number === 61) {
      assert(original.origin.changes.some(change => change.kind === 'diagram' && !change.affectsAnswer));
      assert.equal(original.prompt.blocks[0].type, 'image');
      assert.deepEqual(original.prompt.blocks.slice(1), ['アプリケーション', 'データ', 'テクノロジ', 'コンピュータ']
        .map((text, index) => ({ type: 'paragraph', text: 'アイウエ'[index] + '　' + text })));
      assert.deepEqual(original.choices.map(choice => choice.content.blocks), [...'アイウエ'].map(text => [{ type: 'paragraph', text }]));
      for (const question of [original, base]) {
        assert.equal(question.contexts.length, 1);
        assert.match(question.contexts[0].title, /独立編集/);
        assert.deepEqual(question.contexts[0].content.attribution.rightsRefs, ['rights-original']);
      }
    }
    const [domain, ...additionalFields] = template.parameterDomain.fields ?? [];
    assert(domain && !additionalFields.length);
    for (let value = domain.minimum; value <= domain.maximum; value++) {
      const generated = bindQuestion(base, template, [value], 's3-029-format-check', '2026-11-12T00:00:00Z');
      assert.doesNotThrow(() => validateSourceFormat(generated, template), `問${row.number} input ${value}`);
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

test('S3-029 uses its year and period, the admitted count and the official 150-minute limit in both modes', () => {
  const bundle = fixture();
  const group = menuSourceGroups(bundle).find(item => item.collections.some(collection => collection.id === setId));
  assert(group);
  assert.equal(group.title, '旧制度 · 2009年度 秋期');
  assert.equal(group.period, '秋期');
  assert(!group.collections.some(collection => collection.id === 'set-annual-2009h21h-fe-am'));
  const afternoonAvailable = sourceScope.some(id => id.startsWith('2009h21a-fe-pm-') && !Object.hasOwn(sourceExclusions, id));
  assert.deepEqual(menuSubjectOptions(group).map(option => [option.title, option.available]),
    [['旧制度・午前', true], ['旧制度・午後', afternoonAvailable]]);
  const study = bundle.exams.find(exam => exam.id === `exam-${collection}-study`);
  const practice = bundle.exams.find(exam => exam.id === `exam-${collection}-practice`);
  assert.equal(study?.questionCount, 80);
  assert.equal(practice?.questionCount, 80);
  assert.equal(practice?.practiceScope, 'public_subset');
  assert.equal(practice?.timeLimitSeconds, official.officialTimeLimitSeconds);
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

test('S3-029 keeps search, bookmark identity and original numbering across publication gaps', () => {
  const bundle = fixture();
  const originals = searchableQuestions(bundle).filter(question => question.id.startsWith(`question-ipa-${collection}-`));
  assert.deepEqual(originals.map(question => question.id).sort(), published.map(row => originalId(row.number)).sort());
  const matched = findSearchDocuments(questionSearchDocuments(bundle), { ...emptySearch, query: 'プロジェクト', year: 2009 });
  assert(matched.some(result => result.question.id === originalId(51)));
  const itService = findSearchDocuments(questionSearchDocuments(bundle), { ...emptySearch, query: 'サービスサポート', year: 2009 });
  assert(itService.some(result => result.question.id === originalId(56)));
  for (const row of published) {
    const original = originals.find(item => item.id === originalId(row.number));
    assert(original);
    assert.equal(displayQuestionNumber(original, 0), String(row.number));
    const { base } = bookmarkTemplate(bundle, refOf(original));
    assert.deepEqual(makeBookmark(bundle, refOf(base), 0), makeBookmark(bundle, refOf(original), 0));
  }
});

test('S3-029 original and mix practice preserve timing, answered choices and actual grading denominator on resume', async () => {
  const bundle = fixture();
  for (const kind of ['annual', 'mix'] as const) {
    const selection = config(kind);
    let run = startRun(await prepareRun(bundle, selection, {}, 100000), 101000);
    assert.equal(run.issued.length, published.length);
    assert.equal(run.instances.length, kind === 'mix' ? published.length : 0);
    assert.equal(remaining(run, 101000), official.officialTimeLimitSeconds);
    const answeredIndex = kind === 'annual'
      ? run.issued.findIndex(question => question.id === originalId(56))
      : run.instances.find(instance => instance.templateRef.id === `template-source-${collection}-56`)?.entryIndex ?? -1;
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
    assert.equal(completed.result?.total, published.length);
    assert.equal(completed.result?.correct, 1);
    assert.equal(completed.result?.unanswered, published.length - 1);
  }
});

test('S3-029 keeps its blank second page outside the original and generated material lists', () => {
  const bundle = fixture();
  assert.deepEqual(review.commonPages, []);
  assert(!bundle.assets.some(asset => asset.id.startsWith(`asset-ipa-${collection}-common-`)));
  for (const row of published) {
    const original = bundle.questions.find(question => question.id === originalId(row.number));
    assert(original);
    const { base, template } = bookmarkTemplate(bundle, refOf(original));
    assert.equal(materialPages(original).length, row.number === 61 ? 2 : 1);
    assert(!materialPages(original).some(page => page.commonReference));
    assert(!materialPages(base).some(page => page.commonReference));
    assert(!original.origin.sourceRefs.some(ref => ref.locator.page === 2));
    assert(!template.attribution.sourceRefs.some(ref => ref.locator.page === 2));
  }
});

test('S3-029 credits the 2004 METI system management criteria for question 66', () => {
  const bundle = fixture();
  const original = bundle.questions.find(question => question.id === originalId(66));
  assert(original);
  const { base, template } = bookmarkTemplate(bundle, refOf(original));
  const asset = bundle.assets.find(asset => asset.id === original.assetRefs[0]);
  const rightsId = `rights-meti-${collection}-66`;
  const sourceId = `source-ipa-${collection}-meti-66-standard`;
  assert.equal(bundle.rights.find(row => row.id === rightsId)?.licenseId, 'PDL-1.0');
  assert.equal(bundle.sources.find(row => row.id === sourceId)?.publisher, '経済産業省');
  for (const attribution of [original.prompt.attribution, base.prompt.attribution, template.attribution, asset?.attribution]) {
    assert(attribution && attribution.rightsRefs.includes(rightsId));
    assert(attribution.sourceRefs.some(ref => ref.sourceId === sourceId));
  }
});

test('S3-029 attributes each original and adaptation to the correct booklet and retains the IPA terms', () => {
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
    assert.equal(original.origin.isModified, row.number === 56 || row.number === 61);
    const { base, template } = bookmarkTemplate(bundle, refOf(original));
    assert(base.origin.isModified);
    assert.equal(original.prompt.attribution.sourceRefs[0].sourceId, `source-ipa-${collection}-qs`);
    assert.equal(original.correctAnswer.attribution.sourceRefs[0].sourceId, `source-ipa-${collection}-ans`);
    const questionRightId = row.number === 56 ? `rights-ipa-${collection}-56-adapted` : rightId;
    assert(original.prompt.attribution.rightsRefs.includes(questionRightId));
    assert(base.prompt.attribution.rightsRefs.includes(questionRightId));
    assert(template.attribution.rightsRefs.includes(questionRightId));
    if (row.number === 56) {
      assert.equal(bundle.rights.find(right => right.id === questionRightId)?.licenseId, 'LicenseRef-IPA-Past-Exam');
    }
    assert.deepEqual(original.explanation.attribution.rightsRefs, ['rights-original']);
    assert.deepEqual(base.explanation.attribution.rightsRefs, ['rights-original']);
  }
});

test('S3-029 preserves the original choice matrix headings and groups', () => {
  const bundle = fixture();
  const markup = (n: number, generated: boolean) => {
    const question = bundle.questions.find(row => row.id === (generated ? `question-template-source-${collection}-${n}` : originalId(n)));
    assert(question);
    const entry = { choiceOrder: question.choices.map(choice => choice.id) };
    return renderToStaticMarkup(createElement(AnswerChoices, { question, entry, bundle, assetUrls: {}, disabled: false, revealed: false }));
  };
  for (const number of [25, 36]) {
    const body = markup(number, true);
    assert.equal((body.match(/<table/g) ?? []).length, 1);
    assert.equal((body.match(/scope="col"/g) ?? []).length, 2);
    assert.equal((body.match(/type="radio"/g) ?? []).length, 4);
    assert.match(body, number === 25 ? /scope="col"[^>]*><p>c<.*scope="col"[^>]*><p>s</s : /先頭24ビット.*後続24ビット/s);
    assert(!markup(number, false).includes('legacy-am-matrix'));
  }
  const firewall = markup(44, true);
  assert.equal((firewall.match(/<table/g) ?? []).length, 4);
  assert.equal((firewall.match(/>発信</g) ?? []).length, 4);
  assert.equal((firewall.match(/>応答</g) ?? []).length, 4);
  assert.equal((firewall.match(/type="radio"/g) ?? []).length, 4);
});

test('S3-029問56は公式正答エを維持し、年度別と生成経路に3列6行の表を表示する', () => {
  const bundle = fixture();
  const original = bundle.questions.find(question => question.id === originalId(56));
  assert(original);
  assert.equal(original.origin.kind, 'official_adaptation');
  assert.equal(original.origin.modificationBasis, 'official_source');
  assert.deepEqual(original.origin.derivedFrom, []);
  assert.equal(original.origin.changes[0].affectsAnswer, false);
  assert.deepEqual(original.assetRefs, []);
  assert(!bundle.assets.some(asset => asset.id === `asset-ipa-${collection}-56`));

  const [paper] = original.origin.sourceRefs;
  const [answer] = original.correctAnswer.attribution.sourceRefs;
  assert.deepEqual([paper.sourceId, paper.locator.page, paper.locator.questionNumber],
    [`source-ipa-${collection}-qs`, 24, '56']);
  assert.equal(original.correctAnswer.attribution.origin, 'official');
  assert.deepEqual([answer.sourceId, answer.locator.page, answer.locator.questionNumber],
    [`source-ipa-${collection}-ans`, 1, '56']);
  assert.equal(bundle.sources.find(source => source.id === paper.sourceId)?.sha256, official.questionPaperSHA256);
  assert.equal(bundle.sources.find(source => source.id === answer.sourceId)?.sha256, official.answerPaperSHA256);

  const { base, template } = bookmarkTemplate(bundle, refOf(original));
  assert.deepEqual(base.origin.derivedFrom, [refOf(original)]);
  const generated = bindQuestion(base, template, [3], 's3-029-q56-native-table', '2026-11-21T00:00:00Z');
  assert.notDeepEqual(generated.prompt.blocks, base.prompt.blocks);
  for (const question of [original, base, generated]) {
    assert.equal(question.choiceShuffleAllowed, false);
    assert.equal(question.correctAnswer.choiceId, question.choices[3].id);
    const [page, ...otherPages] = materialPages(question);
    assert(page && !page.commonReference && otherPages.length === 0);
    const [stem, table] = page.content.blocks;
    assert(stem.type === 'paragraph' && table.type === 'table');
    assert.deepEqual(table.columns, ['種別', '名称', '概要']);
    assert.deepEqual(table.rows.map(row => row.length), Array(6).fill(3));
    assert.equal(table.rows[1][1], 'a');
    const html = renderToStaticMarkup(createElement(Content, { content: page.content, bundle, assetUrls: {}, showAttribution: false }));
    assert.equal((html.match(/scope="col"/g) ?? []).length, 3);
    const rows = html.match(/<tbody>(.*)<\/tbody>/)?.[1].match(/<tr>.*?<\/tr>/g);
    assert(rows && rows.length === 6);
    assert.deepEqual(rows.map(row => (row.match(/<td\b/g) ?? []).length), Array(6).fill(3));
    assert.match(rows[1], />a<\/span>/);
    assert(!html.includes('問題管理'));
  }
});
