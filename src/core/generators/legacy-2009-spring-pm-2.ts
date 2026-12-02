import { spring2009PmPageAssetId, spring2009PmReference } from './legacy-2009-spring-pm-materials';
import { code, figure, p, strings, table } from './definition';
import { answers, bank, define, marks, single } from './legacy-2009-spring-pm-01-04-shared';
import {
  commonQualityChoices, declarationChoices, memoryChoices, qualityRows, spring2009Pm2Review,
  spring2009Pm2ReviewTableAlt, spring2009Pm2TableProfile,
} from './legacy-2009-spring-pm-2-model';

export const spring2009Pm2TableFigures = [{
  profile: spring2009Pm2TableProfile,
  domain: [[0, 3]] as const,
  validate(values: number[]) { spring2009Pm2Review(values); },
  alt: spring2009Pm2ReviewTableAlt,
}];

export const legacy2009SpringPm2Definition = define(
  2, 'ソフトウェア製品の品質特性とコードレビュー', 'a=ウ・b=イ・c=ウ・d=イ・e=ア',
  'caseIndex', 'コードレビューの対象、配列の処理順・基準値の条件や整数型の幅を変えます。',
  'p.9〜11。JIS X 0129-1:2003当時の6品質特性と関連する副特性を、独立記述の表で示す。分母が0の除算回避、外側のループごとの基準値を再利用する配列書換え、メモリの障害の事後発見、宣言時の機種間差を保つ。表2と5欄、a/e共通バンクを保持。', index => {
    const condition = spring2009Pm2Review([index]);
    return {
      prompt: [
        p('問2　ソフトウェア製品のコードレビューに関する記述を読んで、設問に答えよ。'),
        p('社内では、JIS X 0129-1:2003の品質モデルを手掛かりに、表1の観点でソフトウェア製品を評価している。表1の社内での確認事項と表2のコード例は、この教材用に編集した。'),
        table('表1　製品の品質を見る観点', ['特性', '社内での確認事項', '副特性の例'], qualityRows.map(row => [...row])),
        p(`表2は、新人が開発した${condition.topic}用のソフトウェアについて、レビューで見つかった指摘をまとめたものである。コーディング時に信頼性、効率性、保守性、移植性をどう確保するか考える。`),
        figure(spring2009Pm2TableProfile, [index], '表2　コードレビューの記録', spring2009Pm2ReviewTableAlt([index])),
        p('設問　表2の［a］〜［e］に入る内容を、それぞれの解答群から選べ。'),
        ...bank('a、eに関する解答群', commonQualityChoices),
        p('bに関する解答群'),
        ...condition.loopChoices.flatMap((choice, i) => [p(marks[i]), code(choice)]),
        ...bank('cに関する解答群', memoryChoices),
        ...bank('dに関する解答群', declarationChoices),
      ],
      contexts: [spring2009PmReference('共通の擬似言語の記述形式', [3, 4])],
      ...answers(
        [strings([...commonQualityChoices]), condition.loopChoices.map(choice => [code(choice)]),
          strings([...memoryChoices]), strings([...declarationChoices])],
        [single('a', 'a', 0, 2), single('b', 'b', 1, 1), single('c', 'c', 2, 2), single('d', 'd', 3, 1), single('e', 'e', 0, 0)],
      ),
      explanation: [
        'aは、件数が正の場合にだけ除算し、それ以外のときの処理を決めて異常停止を防ぐので、信頼性の成熟性に当たる。',
        `bは、${condition.axis}が変わるまで基準値が同じなので、外側のループの中で一度だけ値を求め、内側では再利用する。書込み先は配列そのものである。一時変数に写した値だけを直しても、配列の内容は変わらない。`,
        'cは、不正な書込みで別のデータが変わり、そのデータが後で読み出されると症状が出る場合がある。不具合を発見した位置と、誤って書き込んだ位置が離れるため、テスト用の関数で追跡できるようにする。',
        `dは、幅を書かなかった変数や関数の戻り値の整数幅の違いである。${condition.width}ビットと明示することで、対象機種間の解釈の差を防ぐ。`,
        'eは、機種を替えても同じ処理を使うための変更なので、移植性の環境適応性に当たる。',
      ].join('\n'),
    };
  }, { fixedReferenceAssetIds: [3, 4].map(spring2009PmPageAssetId) },
);
