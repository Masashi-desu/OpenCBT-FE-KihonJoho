import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';

const activities = [
  {
    phase: '点検（Check）',
    choice: '経営陣は、毎四半期の会議で実績が方針や目標に沿っているかを確認し、会議での判断と結果を議事録に残す。',
    reason: '決めておいた間隔で経営陣が運用を見直し、その評価を記録する活動である。',
  },
  {
    phase: '計画（Plan）',
    choice: '担当者を個別に決める前に、受付・障害対応・変更承認の各職務について、判断できる範囲と負う責任を役割表に定める。',
    reason: '責任と権限を伴う職務の仕組みを、担当者への実際の割当てに先立って定める活動である。',
  },
  {
    phase: '実行（Do）',
    choice: '合意した管理手順を窓口に導入し、担当部門へ運用費を割り当て、支出を管理しながらその手順でサービス管理を行う。',
    reason: '定めた仕組みを稼働させ、その中で運用資金を配分・管理する活動である。',
  },
  {
    phase: '処置（Act）',
    choice: '承認済みの再発防止策について実施日と担当を決め、その対策を実際の作業手順に組み込み、結果を報告する。',
    reason: '承認された個別の改善について日程を立て、実施して報告する活動である。個々の改善の日程決めは、SMS全体を設計する計画とは区別する。',
  },
] as const;
const cases = [1, 2, 0, 3] as const;

export const legacy2016AutumnAm56Definition: GenerationDefinition = {
  source: '2016h28a-fe-am-56',
  title: 'JIS Q 20000-1:2012のSMSとPDCA',
  version: '3.2.0',
  fields: [field('caseIndex', 0, cases.length - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  notes: variableNotes + ' JIS Q 20000-1:2012で当時扱うSMSとサービス双方へのPDCA、肯定の活動選択と4肢を維持する。各肢を独立作成した例へ差し替える。候補0はPlan、1はDo、2はCheck、3はActを問う。全体の運用枠組みと担当割当て・運用、評価と承認済みの個別改善を区別する。',
  build(values) {
    const [caseIndex] = values;
    if (values.length !== 1 || !Number.isInteger(caseIndex) || caseIndex < 0 || caseIndex >= cases.length)
      throw Error('PARAMETER_CONSTRAINT');
    const correctIndex = cases[caseIndex];
    const { phase, reason } = activities[correctIndex];
    const otherExplanations = activities.filter(other => other.phase !== phase)
      .map(other => `${other.phase}は、${other.reason}`);
    return {
      prompt: [p(`JIS Q 20000-1:2012に沿って、社内向けサービスと、そのサービスマネジメントシステム（SMS）をともにPDCAで管理する。SMSの${phase}に当たる活動はどれか。`)],
      choices: strings(activities.map(({ choice }) => choice)),
      correctIndex,
      explanation: [`${phase}は、${reason}`, ...otherExplanations,
        'SMSはService Management Systemの略である。PDCAはPlan、Do、Check、Actの頭文字である。'].join(''),
    };
  },
};
