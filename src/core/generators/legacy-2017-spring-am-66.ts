import { field, p, strings, type GenerationDefinition, variableNotes } from './definition';

const processes = ['要件定義', '企画', 'システム開発', 'ソフトウェア実装'] as const;
const choiceOrder = ['企画', '要件定義', 'システム開発', 'ソフトウェア実装'] as const;
const labels = 'アイウエ';
const systems = [
  {
    name: '店舗の商品受取ロッカー',
    choices: [
      '営業時間外にも商品を引き渡すという事業目標に向けて，ロッカー導入の方針を立て，導入対象の店舗と時期を実施計画にまとめる。',
      '購入者，店舗担当者，保守会社などの関係者を洗い出し，それぞれが必要とする受取方法や，設置場所・運用時間に関する制約を調べる。',
      'ロッカー全体に必要な注文の照合機能と処理能力を決め，読取端末と開錠装置，管理ソフトウェアの組合せで実現する方式を設計する。',
      '受取管理ソフトウェアの処理構成を設計し，購入者などから求められた照合条件をそのソフトウェアが満たすか試験する。',
    ],
  },
  {
    name: '博物館の入場予約システム',
    choices: [
      '入場口の待ち時間を短縮するという運営目標に向けて，予約制への移行方針とシステム導入の実施計画をまとめる。',
      '来館者，受付担当者，企画部門など関与する人を整理し，望まれる予約手続と，開館時間や入場人数に関する制約を聞き取る。',
      '予約の照合と入場案内に必要な機能と同時処理能力を定め，入場ゲートと受付端末，予約ソフトウェアでそれを実現する方式を設計する。',
      '予約ソフトウェアの処理構成を設計し，来館者や受付担当者の求める条件で予約の変更ができるかをソフトウェアの試験で確認する。',
    ],
  },
] as const;
const candidateCount = systems.length * processes.length;

export const legacy2017SpringAm66: GenerationDefinition = {
  source: '2017h29h-fe-am-66',
  title: 'システム開発のライフサイクルプロセス',
  fields: [field('対象システムと問うプロセス', 0, candidateCount - 1)],
  reference: [0],
  sourceAnswer: 'イ',
  version: '3.2.0',
  notes: variableNotes + ' 共通フレーム2013の六つのプロセスを設問に保持する。企画、要件定義、システム開発、ソフトウェア実装の四肢を同じ事業の場面で区別し、原問順を保つ。',
  build(values) {
    const [index] = values;
    if (values.length !== 1 || !Number.isSafeInteger(index) || index < 0 || index >= candidateCount)
      throw Error('PARAMETER_CONSTRAINT');

    const system = systems[Math.floor(index / processes.length)];
    const target = processes[index % processes.length];
    const correctIndex = choiceOrder.indexOf(target);
    return {
      prompt: [p(`${system.name}について，企画，要件定義，システム開発，ソフトウェア実装，ハードウェア実装及び保守の各プロセスを考える。${target}プロセスで行う活動として適切なものはどれか。`)],
      choices: strings([...system.choices]),
      correctIndex,
      explanation: `正解は${labels[correctIndex]}。${system.name}について，アは事業や運営の目標を受けてシステム化の方針と実施計画を立てる企画。イは関係者を特定し，求めることや制約を把握する要件定義。ウはシステム全体の機能・能力と，機器やソフトウェアによる実現方式を定めるシステム開発。エはソフトウェアの方式を設計し，求められた要件を満たすか試験するソフトウェア実装である。`,
    };
  },
};
