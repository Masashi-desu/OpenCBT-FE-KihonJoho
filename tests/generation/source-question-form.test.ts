import stemReview from "../fixtures/reviewed-stem-cohort.json";
import {reviewedStemForm} from "../fixtures/reviewed-stem-form";
import { currentPublishedCount, currentSourceTemplates } from "../fixtures/current-source-scope";
import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "../fixtures";
import facts from "../fixtures/knowledge-pairs.json";
import {
  bindQuestion,
  parametersForSeed,
  validateTemplateContract,
} from "../../src/core/generation";
import { validateSourceFormat } from "../../src/core/generation-formats";
import type { Block, Bundle, Question } from "../../src/core/types";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Content } from "../../src/ui/Content";

// Original question intents reviewed independently from the generators. The
// remaining 53 conceptual questions are fixed in knowledge-pairs.json.
import {decASourceIntents} from "../fixtures/dec-a-source-form";
const originalIntents: Record<string, RegExp> = {
  ...decASourceIntents,
  "sample-2022-dec-b-1": /記述中の空欄.*正しい答え/,
  "sample-2022-dec-b-2": /プログラム中の空欄a〜c.*正しい答えの組合せ/,
  "sample-2022-dec-b-3": /記述中の空欄.*正しい答え/,
  "sample-2022-dec-b-4": /プログラム中の空欄a〜c.*正しい答えの組合せ/,
  "sample-2022-dec-b-5": /プログラム中の空欄.*正しい答え/,
  "sample-2022-dec-b-6": /プログラム中の空欄.*正しい答え/,
  "sample-2022-dec-b-7": /プログラム中の空欄.*正しい答え/,
  "sample-2022-dec-b-8": /記述中の空欄.*正しい答え/,
  "sample-2022-dec-b-9": /記述中の空欄.*正しい答え/,
  "sample-2022-dec-b-10": /プログラム中の空欄.*正しい答え/,
  "sample-2022-dec-b-11": /記述中の空欄.*正しい答え/,
  "sample-2022-dec-b-12": /プログラム中の空欄.*正しい答え/,
  "sample-2022-dec-b-13": /記述中の空欄.*正しい答え/,
  "sample-2022-dec-b-14": /記述中の空欄.*正しい答え/,
  "sample-2022-dec-b-15": /記述中の空欄aとb.*正しい答えの組合せ/,
  "sample-2022-dec-b-16": /プログラム中の空欄.*正しい答え/,
  "sample-2022-dec-b-17": /図1中の各項番.*対処する組織.*適切な組合せ/,
  "sample-2022-dec-b-18": /増加する又は新たに生じる.*リスクを二つ.*最も適切/,
  "sample-2022-dec-b-19": /表1中の空欄a1、a2.*字句の適切な組合せ/,
  "sample-2022-dec-b-20": /FWルールの誤った変更を防ぐための改善策.*最も適切/,

  "sample-2022-apr-b-1": /プログラム中の空欄.*正しい答え/,
  "sample-2022-apr-b-2": /プログラム中の空欄aとb.*正しい答えの組合せ/,
  "sample-2022-apr-b-3": /プログラム中の空欄aとb.*正しい答えの組合せ/,
  "sample-2022-apr-b-4": /記述中の空欄a〜c.*正しい答えの組合せ/,
  "sample-2022-apr-b-5": /プログラム中の空欄.*正しい答え/,
  "sample-2022-apr-b-6": /図1中の項番.*それぞれに対処する組織.*組合せ/,
  "2023-a-1": /(?:2|8|10|16)進小数[\dA-F]+\.[\dA-F]+を(?:2|8|10|16)進小数に変換したものはどれか。/,
  "2023-a-2": /値が変わるポインタ.*全て/,
  "2023-a-6": /成立する推移的関数従属/,
  "2023-a-10": /WAFの設置場所/,
  "2023-a-11": /m、nに与える初期値a、bの関係/,
  "2023-a-13": /増加費用を最も少なくするには、どの作業を短縮すべきか/,
  "2024-a-1": /真理値表.*どれ/,
  "2024-a-2": /衝突が起こるキーの組合せ/,
  "2024-a-3": /キャッシュのヒット率/,
  "2024-a-4": /翌年度の稼働率/,
  "2024-a-13": /最少.*日/,
  "2024-a-19": /図から読み取れる/,
  "2024-a-20": /産業財産権と総称される四つの権利/,
  "2025-a-3": /大小関係/,
  "2025-a-4": /年後の稼働率/,
  "2025-a-6": /同じ結果.*SELECT/,
  "2025-a-7": /回線利用率/,
  "2025-a-14": /最短所要日数/,
  "2025-a-19": /1客席.*1日平均/,
  "2026-a-1": /a、b、c、dの関係/,
  "2026-a-6": /出力Yのタイミングチャート/,
  "2026-a-7": /制約違反で実行エラー/,
  "2026-a-9": /2要素認証/,
  "2026-a-14": /パーセントポイント.*向上/,
  "2026-a-17": /(?:リテンション率|会員の割合)が最も高い/,
  "2026-a-18": /学習型AIの事例として、適切でない/,
  "2026-a-20": /利用を行う上で生じる制約/,
  "2023-b-1": /空欄.*a.*b.*組合せ/,
  "2023-b-2": /空欄.*順に出力/,
  "2023-b-3": /空欄.*最初に実行.*出力/,
  "2023-b-4": /空欄.*終了直後/,
  "2023-b-5": /空欄.*a.*b.*組合せ/,
  "2023-b-6": /対策が必要.*情報セキュリティリスク.*最も適切/,
  "2024-b-1": /空欄.*答え/,
  "2024-b-2": /プログラム中の空欄に入れる正しい答え/,
  "2024-b-3": /空欄.*答え/,
  "2024-b-4": /空欄.*回実行/,
  "2024-b-5": /空欄.*a.*c.*組合せ/,
  "2024-b-6": /情報システム部に依頼することにしたもの.*最も適切/,
  "2025-b-1": /空欄.*a.*b.*組合せ/,
  "2025-b-2": /空欄.*総数/,
  "2025-b-3": /空欄.*a.*b.*組合せ/,
  "2025-b-4": /空欄.*真になる回数/,
  "2025-b-5": /空欄.*a.*b.*組合せ/,
  "2025-b-6": /表2中の空欄a1〜a3.*字句の適切な組合せ/,
  "2026-b-1": /空欄.*答え/,
  "2026-b-2": /プログラム中の空欄に入れる正しい答え/,
  "2026-b-3": /プログラム中の空欄に入れる正しい答え/,
  "2026-b-4": /空欄.*a.*b.*組合せ/,
  "2026-b-5": /空欄.*a.*b.*組合せ/,
  "2026-b-6": /ルール3.*違反/,
};
const descriptionIntent: Record<string, RegExp> = {
  "2024-a-5": /例はどれか/,
  "2024-a-10": /対策として、有効/,
  "2024-a-14": /ための方法として、適切/,
  "2024-a-15": /処理を記述している事例/,
  "2025-a-11": /特徴はどれか/,
  "2025-a-18": /必要な施策/,
  "2026-a-2": /の処理方法を説明したものはどれか/,
  "2026-a-3": /特徴として、適切/,
  "2026-a-11": /今後の新規開発プロジェクト.*問題の低減策として、最も適切/,
  "2026-a-12": /使い方として、適切/,
  "2026-a-15": /システム監査人の行為として、適切/,
  "2026-a-16": /IT活用事例/,
};
// Reviewed from the source stems, including the directive and requested role.
const revisedCues: Record<string, RegExp> = {
  "2023-a-2": /追加後の表のポインタa〜f.*値が変わるポインタだけを全て列記したものはどれか。/,
  "2023-a-6": /成立する推移的関数従属はどれか。/,
  "2023-a-10": /WAFの設置場所として、最も適切な箇所はどこか。/,
  "2023-a-11": /m、nに与える初期値a、bの関係で、.*の順に実行されるものはどれか。/,
  "2023-a-13": /増加費用を最も少なくするには、どの作業を短縮すべきか。/,
  "2024-a-10": /の対策として、有効なものはどれか。/,
  "2024-a-19": /この図から読み取れることはどれか。/,
  "2025-a-13": /スクラムにおいて、.*のは誰か。/,
  "2025-a-16": /マーケティングにおいて、.*手法はどれか。/,
  "2025-a-17": /この対応はどのような場合に有効か。/,
  "2026-a-1": /a、b、c、dの関係はどれか。/,
  "2026-a-8": /この問題を回避するためのものはどれか。/,
  "2026-a-9": /2要素認証に該当する組はどれか。/,
  "2026-a-11": /今後の新規開発プロジェクト.*この問題の低減策として、最も適切なものはどれか。/,
  "2026-a-15": /システム監査人の行為として、適切なものはどれか。/,
  "2026-a-18": /学習型AIの事例として、適切でないものはどれか。/,
};
const descriptionBlanks = new Set(["2023-b-2", "2023-b-3", "2023-b-4", "2024-b-4", "2025-b-4", "2025-b-5"]);
const pairedBlanks = new Set(["2023-b-1", "2023-b-5", "2024-b-5", "2025-b-1", "2025-b-3", "2025-b-5", "2026-b-4", "2026-b-5"]);
function assertSourceDirective(source: string, prompt: string, values: readonly number[] = []) {
  if (source.startsWith("sample-2022-dec-b-")) {
    assert.match(prompt, originalIntents[source]);
    assert.match(prompt, /解答群/);
    return;
  }
  if (source.startsWith("sample-2022-apr-b-")) {
    assert.match(prompt, originalIntents[source]);
    assert.match(prompt, /解答群の中から選べ。/);
    return;
  }
  if (!reviewedStemForm(source, values) && revisedCues[source]) assert.match(prompt, revisedCues[source], source);
  if (!source.includes("-b-")) return;
  if (source === "2023-b-6") {
    assert.match(prompt, /対策が必要であるとA社が評価した情報セキュリティリスクはどれか。解答群のうち、最も適切なものを選べ。/);
  } else if (source === "2024-b-6") {
    assert.match(prompt, /次の対策のうち、.*情報システム部に依頼することにしたものはどれか。解答群のうち、最も適切なものを選べ。/);
  } else if (source === "2025-b-6") {
    assert.match(prompt, /表2中の空欄a1〜a3に入れる字句の適切な組合せを、解答群から選べ。/);
  } else if (source === "2026-b-6") {
    assert.match(prompt, /表1中の運用のうち、図1のルール3に違反しているものの項番だけを全て挙げた組合せを、解答群の中から選べ。/);
  } else {
    const subject = descriptionBlanks.has(source) ? "記述" : "プログラム";
    const answer = pairedBlanks.has(source) ? "正しい答えの組合せ" : "正しい答え";
    assert.match(prompt, new RegExp(`次の${subject}中の空欄.*に入れる${answer}を、解答群の中から選べ。`), source);
  }
}
const blockText = (b: Block) =>
  "text" in b ? b.text : b.type === "list" ? b.items.join(" ") : "";
function assertIntent(source: string, q: Question, values: readonly number[] = []) {
  const prompt = [
    ...q.prompt.blocks,
    ...q.contexts.flatMap((c) => c.content.blocks),
  ]
    .map(blockText)
    .join(" ");
  assertSourceDirective(source, prompt, values);
  const fact = facts.find((f) => f.source === source);
  const expected = reviewedStemForm(source, values)?.intent ?? (!fact
    ? originalIntents[source]
    : fact.answerForm === "comparison"
      ? /HTTPとHTTPSを比較.*HTTPSだけがもつ特徴/
      : fact.answerForm === "audit"
        ? /指摘事項として監査報告書に記載すべき/
        : fact.answerForm === "statements"
          ? /LAN間接続装置に関する記述.*適切/
          : fact.answerForm === "purpose"
            ? /どのような場合に有効か/
            : fact.answerForm === "term"
              ? /特性はどれか|ものはどれか|イベントはどれか|手法はどれか|モジュールはどれか|何と呼ぶか|誰か|手法はどれか|何というか/
              : (descriptionIntent[source] ?? /説明|記述|該当|特徴/));
  assert(expected, `Missing original intent: ${source}`);
  assert.match(prompt, expected, source);
  if (fact) assert(!prompt.includes("誤っている"), source);
}

function assertRenderedNotation(source: string, q: Question, bundle: Bundle) {
  if (!["2023-b-5", "2024-b-5", "2025-b-5"].includes(source)) return;
  const html = renderToStaticMarkup(createElement(Content, { content: q.prompt, bundle, assetUrls: {} }));
  for (const label of source === "2024-b-5" ? ["a", "c"] : ["a", "b"]) {
    assert.equal(html.split(`aria-label="空欄 ${label}"`).length - 1, 2, source);
  }
  if (source === "2025-b-5") {
    assert.equal(html.split('class="omitted-cell"').length - 1, 2);
    assert(!html.includes(">非表示<"));
  } else {
    assert.match(html, /<figcaption class="sr-only">/);
    assert(html.indexOf('class="formula"') < html.indexOf('class="subject-b-program"'));
  }
}

test("all current original question intents survive abstraction at baseline and changed inputs", async () => {
  const b = fixture();
  assert.equal(Object.keys(originalIntents).length + facts.length, currentPublishedCount);
  for (const t of currentSourceTemplates(b)) {
    const base = b.questions.find(
      (q) => q.id === t.baseQuestionRef.questionId,
    )!;
    const source = base.origin.derivedFrom[0].questionId.replace(
      "question-ipa-",
      "",
    );
    const original = b.questions.find(
      (q) => q.id === `question-ipa-${source}`,
    )!;
    assert.equal(base.choices.length, original.choices.length, source);
    assertIntent(source, base);
    assertRenderedNotation(source, base, b);
    const inputs = await Promise.all(["1".repeat(32), "e".repeat(32)].map(async seed => (await parametersForSeed(seed, t)).values));
    const review = stemReview.rows.find(row => row.source === source && row.outcome === "revised");
    if (review) inputs.push([review.selector!, ...review.reference.slice(1)]);
    for (const values of inputs) {
      const q = bindQuestion(
        base,
        t,
        values,
        `instance-form-${source}`,
        "2026-10-07T00:00:00Z",
      );
      assert.equal(q.choices.length, original.choices.length, source);
      assertIntent(source, q, values);
      validateSourceFormat(q, t);
      assertRenderedNotation(source, q, b);
    }
  }
});

test("a description question cannot become reverse identification or an incorrect correspondence", () => {
  const b = fixture();
  const t = b.templates.find((t) => t.id === "template-source-2026-a-2")!;
  const base = b.questions.find((q) => q.id === t.baseQuestionRef.questionId)!;
  assert.equal(t.generatorRef.version, "3.2.0");
  assert.equal(
    base.prompt.blocks.map(blockText).join(""),
    "クイックソートの処理方法を説明したものはどれか。",
  );
  const html = renderToStaticMarkup(
    createElement(Content, {
      content: base.prompt,
      bundle: b,
      assetUrls: {},
      credit: true,
    }),
  );
  assert(
    html.includes("<p>クイックソートの処理方法を説明したものはどれか。</p>"),
  );
  assert(html.includes("原資料 p.4"));
  assert(!html.includes("誤っている"));
  for (const prompt of [
    "この処理方法に該当する名称はどれか。",
    "次の名称と方法の対応のうち、誤っているものはどれか。",
  ]) {
    const bad = structuredClone(base);
    bad.prompt.blocks = [{ type: "paragraph", text: prompt }];
    assert.throws(() => validateSourceFormat(bad, t), {
      code: "SOURCE_FORMAT",
    });
  }
  const bad = structuredClone(base);
  bad.choices[0].content.blocks = [
    { type: "paragraph", text: "クイックソート" },
  ];
  assert.throws(() => validateSourceFormat(bad, t), { code: "SOURCE_FORMAT" });
  const old = structuredClone(t);
  old.generatorRef.version = "3.0.0";
  assert.throws(() => validateTemplateContract(old), { code: "GENERATOR_REF" });
});

test("changing a knowledge subject also changes subject-specific premises", () => {
  const b = fixture();
  const cases = [
    {
      source: "2024-a-5",
      target: 3,
      expected: /WebページにおけるAjaxの例はどれか/,
      incorrect: /複数のWebサービスを組み合わせる部分更新/,
    },
    {
      source: "2025-a-1",
      target: 1,
      expected: /自然言語処理において、事前学習に関する記述/,
      incorrect: /事前学習済みのモデルに対して行う事前学習/,
    },
    {
      source: "2025-a-5",
      target: 3,
      expected: /RPAを用いた業務の自動化の説明/,
      incorrect: /RPAを用いたソフトウェア開発/,
    },
    {
      source: "2025-a-18",
      target: 1,
      expected: /「多数のブランドを集めた買物場所を提供する」という目的/,
      incorrect: /提供するを実現/,
    },
    {
      source: "2026-a-4",
      target: 3,
      expected: /データセンタサービスの提供形態としてのハウジング/,
      incorrect: /クラウドサービスの提供形態としてのハウジング/,
    },
  ];
  for (const { source, target, expected, incorrect } of cases) {
    const t = b.templates.find((t) => t.id === `template-source-${source}`)!;
    const base = b.questions.find((q) => q.id === t.baseQuestionRef.questionId)!;
    for (let rotation = 0; rotation < 3; rotation++) {
      const q = bindQuestion(
        base,
        t,
        [target, rotation],
        `instance-context-${source}`,
        "2026-10-07T00:00:00Z",
      );
      const prompt = q.prompt.blocks.map(blockText).join(" ");
      assert.match(prompt, expected, source);
      assert.doesNotMatch(prompt, incorrect, source);
      assertIntent(source, q);
      validateSourceFormat(q, t);
    }
  }
});
