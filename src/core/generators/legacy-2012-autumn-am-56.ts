import { DataError } from '../errors';
import { field, p, strings, type GenerationDefinition } from './definition';

const processGoals = [
  {
    name: '変更管理',
    choice: 'インシデントへの対応に伴う既存サービスの変更や新しいサービスの導入を，無駄を抑え，安全を確保しながら進める。',
    lesson: '変更管理は，変更や新規導入に伴うサービスへの影響を抑えながら実施できるようにする役割である。',
  },
  {
    name: 'インシデント管理',
    choice: '障害で使えなくなったITサービスを，あらかじめ約束した期限までに使える状態へ戻す。',
    lesson: 'インシデント管理では，障害で使えなくなったサービスを合意した時間内に回復させる。暫定対処でもサービスを回復できる場合がある。',
  },
  {
    name: '問題管理',
    choice: '障害を引き起こす根本の要因を見つけて取り除くほか，障害が起きる前にその要因への対策を行う。',
    lesson: '問題管理は障害の原因に踏み込み，その原因を除くことや発生の予防に取り組む。障害の直後に利用できる状態へ戻す活動とは目的が異なる。',
  },
];

const serviceDeskGoal = '利用者からの連絡を一つの窓口で受け付け，業務への支障が最小になるよう，通常のサービスに戻す対応を支援する。';

export const legacy2012AutumnAm56Definition: GenerationDefinition = {
  source: '2012h24a-fe-am-56',
  title: 'ITIL v3のプロセスの目標',
  sourceAnswer: 'ウ',
  version: '3.7.0',
  fields: [field('目標を問うプロセス', 0, processGoals.length - 1)],
  reference: [2],
  notes: '原冊子p.24のITIL v3を対象に，プロセスの名称から目標を選ぶ。原四肢の役割は変更管理・インシデント管理・問題管理・サービスデスクの順に維持する。'
    + 'サービスデスクは利用者向けの窓口機能に当たるため，プロセスとして問う入力には含めない。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= processGoals.length) {
      throw new DataError('PARAMETER_CONSTRAINT', '2012年度秋期旧午前問56のプロセス指定が範囲外です');
    }

    const selected = processGoals[index];
    return {
      prompt: [p('ITIL v3で，' + selected.name + 'プロセスが目標とするものはどれか。')],
      choices: strings([...processGoals.map(({ choice }) => choice), serviceDeskGoal]),
      correctIndex: index,
      explanation: selected.lesson
        + ' 四肢のうち，変更・導入を安全に進めるのは変更管理，合意した時間内にサービスを回復させるのはインシデント管理，原因の除去や予防は問題管理，利用者の受付を一つにするのはサービスデスクの役割である。'
        + ' ITIL（Information Technology Infrastructure Library）はITサービス管理の実践を整理した体系。',
    };
  },
};
