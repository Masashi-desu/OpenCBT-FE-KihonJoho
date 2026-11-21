import { DataError } from '../errors';
import { field, p, strings, table, type GenerationDefinition } from './definition';

const problemCases = [
  {
    overview: '障害や運用上の問題を引き起こした根本原因を調べる。業務への影響を抑え，同じ原因による障害を繰り返さないようにする。',
    lesson: '障害・問題の原因をたどって業務への影響を抑え，再発を防ぐ役割が問題管理である。',
  },
  {
    overview: '月末に繰り返し止まる集計サービスを調べ，共有ディスクの空きが不足する原因を突き止める。当面は集計時刻をずらして業務への影響を抑え，古い集計ファイルの削除漏れを直して再発を防ぐ。',
    lesson: '集計時刻を一時的にずらすことと，削除漏れを直すことは役割が異なる。ここでは調査から暫定対処，原因の除去までを扱うため，問題管理に当たる。',
  },
  {
    overview: '勤怠の登録が毎朝止まるため，同時実行で接続を使い切る原因を調べる。当面は部署ごとに登録時間をずらし，未使用の接続を返さない処理を直して同じ停止を防ぐ。',
    lesson: '登録時間をずらして業務への影響を抑えた上で，接続を返さない処理を突き止めて修正する。原因に踏み込んで繰り返す停止を防ぐのが問題管理である。',
  },
  {
    overview: '受注の通知が何度も遅れるため，古い通知が送信待ちの列を詰まらせる原因を調べる。当面は重要な通知を別経路で届け，処理済みの通知が再投入される不具合を直して再発を防ぐ。',
    lesson: '別経路で重要な通知への影響を抑えつつ，処理済みの通知を再投入する原因まで修正する。繰り返す遅延の原因を取り除く活動を問題管理として捉える。',
  },
];

const processChoices = [
  'ITサービス継続性管理',
  '可用性管理',
  'サービスレベル管理',
  '問題管理',
];

export const legacy2009AutumnAm56Definition: GenerationDefinition = {
  source: '2009h21a-fe-am-56',
  title: 'ITIL v2のサービスサポート',
  sourceAnswer: 'エ',
  version: '3.7.0',
  fields: [field('根本原因を調べる運用事例', 0, problemCases.length - 1)],
  reference: [0],
  answerVariation: 'fixed',
  notes: '原冊子p.24のITIL v2を対象に，サービスサポートの5プロセス・1機能，種別・名称・概要の3列，第2行の名称の空欄a，四つの候補の役割と順を維持する。'
    + '四つの候補のうちサービスサポートに属するのは問題管理だけなので，原候補を保つため正答は固定とし，空欄行の解答条件を運用事例にバインドする。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isSafeInteger(caseIndex) || caseIndex < 0 || caseIndex >= problemCases.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2009年度秋期旧午前問56の運用事例が範囲外です');
    }

    const selected = problemCases[caseIndex];
    return {
      prompt: [
        p('日常のITサービス運用を扱うITIL v2のサービスサポートについて，5プロセスと1機能を表に整理した。名称欄の a に入るプロセスはどれか。'),
        table('サービスサポートの一覧', ['種別', '名称', '概要'], [
          ['プロセス', 'インシデント管理', '障害発生後，通常のサービスをできるだけ早く取り戻し，業務の中断や遅れを小さくする。'],
          ['プロセス', 'a', selected.overview],
          ['プロセス', '構成管理', 'サービスを構成する各機器・ソフトウェアなどの構成アイテム（CI）を構成管理データベース（CMDB）で最新の状態に保ち，必要な情報を他のプロセスが利用できるようにする。'],
          ['プロセス', '変更管理', '受け取った変更要求（RFC）について，他のサービスや仕事への影響，対応の優先度を調べ，実施を認めるかどうかを決める。'],
          ['プロセス', 'リリース管理', '承認済みの構成要素を，指定された場所に適切な時期を選んで配備する。'],
          ['機能', 'サービスデスク', 'サービスを利用する顧客が提供組織とやり取りするときの共通の受付となる。'],
        ]),
      ],
      choices: strings(processChoices),
      correctIndex: 3,
      explanation: selected.lesson
        + ' 他の三つはITIL v2のサービスデリバリに属する。ITサービス継続性管理は大きな中断への備えと復旧，可用性管理は必要な稼働水準の確保，サービスレベル管理はサービスの水準を合意して維持することを扱う。'
        + ' ITIL（Information Technology Infrastructure Library）はITサービス管理の実践を整理した体系。'
        + ' CI（Configuration Item）は構成アイテム，CMDB（Configuration Management Database）は構成管理データベース，RFC（Request for Change）は変更要求を指す。',
    };
  },
};
