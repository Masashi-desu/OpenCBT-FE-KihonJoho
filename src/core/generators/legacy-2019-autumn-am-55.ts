import { field, p, strings, type GenerationDefinition, variableNotes } from './definition';

const targetStages = ['Act', 'Do', 'Plan', 'Check'] as const;
const choiceStages = ['Do', 'Act', 'Plan', 'Check'] as const;
const labels = 'アイウエ';

const services = [
  {
    name: '問い合わせ窓口',
    choices: [
      '合意済みの手順を新しい窓口に導入し，その手順に沿って問い合わせの受付と引継ぎを始める。',
      '点検で分かった引継ぎ漏れを受け，その原因に対処するため，受領を確認する手順を日常業務に組み込む。',
      '窓口の開設前に対応範囲と担当者間の引継ぎ方法を決め，手順書について関係者の合意を得る。',
      '受付から回答までの時間と引継ぎの記録を調べ，対応目標と比べた結果を運用責任者に報告する。',
    ],
  },
  {
    name: 'アカウント発行サービス',
    choices: [
      '合意済みの本人確認と発行の手順を新しい受付に導入し，その手順で申請を処理する。',
      '点検で判明した二重登録の原因に対処し，重複を発行前に確認する工程を日常の手順へ組み込む。',
      'サービスの開始前に対象者と発行時の確認項目を定め，文書にまとめて関係者の合意を得る。',
      '申請から発行までの時間と再処理件数を調べ，目標や運用条件に照らした結果を責任者に報告する。',
    ],
  },
] as const;

const candidateCount = services.length * targetStages.length;

export const legacy2019AutumnAm55: GenerationDefinition = {
  source: '2019r01a-fe-am-55',
  title: 'サービスマネジメントシステムにおけるPDCA',
  fields: [field('対象サービス・PDCAの段階', 0, candidateCount - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  version: '3.2.0',
  notes: variableNotes + ' サービス管理の仕組みと運用を一緒に扱い，Do・Act・Plan・Checkの原問順を保つ。旧版の規格文を転載せず，管理するサービスと問う段階を変更する。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= candidateCount)
      throw Error('PARAMETER_CONSTRAINT');

    const target = targetStages[index % targetStages.length];
    const service = services[Math.floor(index / targetStages.length)];
    const correctIndex = choiceStages.indexOf(target);
    return {
      prompt: [p(`${service.name}のサービスマネジメントシステムにPDCAを適用する。次の活動のうち，${target}に当たるものはどれか。`)],
      choices: strings([...service.choices]),
      correctIndex,
      explanation: `正解は${labels[correctIndex]}。${service.name}では，アは合意した手順を導入し，その手順で運用するDo（実行）。イは点検を受けて原因に対処し，日常のやり方を変更するAct（処置）。ウは管理方法を文書にし，合意を得るPlan（計画）。エはサービスの実績と運用状況を目標や条件と照らし，報告するCheck（点検）。PDCAはPlan・Do・Check・Actを繰り返して，サービスとその管理の仕組みを改善する方法である。`,
    };
  },
};
