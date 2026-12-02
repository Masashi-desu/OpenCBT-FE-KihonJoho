import { field, list, p, pairs, table, type GenerationDefinition } from "./definition";

// The source answer group contains three of the four possible (limit, duration)
// combinations for the management role. Generate only cases with one such row.
const scenarios = [
  { rpo: 72, secondFailure: "木曜日", increments: 2 },
  { rpo: 96, secondFailure: "火曜日", increments: 1 },
  { rpo: 96, secondFailure: "木曜日", increments: 2 },
] as const;
const managers = ["CISO", "情報システム部の担当者", "内部監査室長"] as const;
const rows = [
  [0, 1, 0], [0, 1, 1], [0, 1, 2], [0, 2, 0], [0, 2, 1],
  [1, 1, 1], [1, 1, 2], [1, 2, 0], [1, 2, 1], [1, 2, 2],
] as const;
const days = ["月曜日の正午", "火曜日の正午"] as const;

export const recoveryAudit2025: GenerationDefinition = {
  source: "2025-b-6",
  title: "ファイルサーバの復旧目標と継続計画の承認",
  sourceAnswer: "ク",
  fields: [field("復旧目標と障害曜日の組合せ", 0, 2), field("フル復元時間", 3, 6), field("増分1回の復元時間（15分単位）", 1, 2)],
  reference: [0, 4, 1],
  notes: "図1の運用条件、表1の実施状況と表2の三つの空欄、10通りの解答群を保持。表1は自社の運用記録から独自編集し、規格文と図版を収録しない。経営・運用・監査の職務を補足し、復旧目標、障害曜日、テープからの復元時間を変える。日付と時間は原問と同じ比較順と精度。",
  build([scenario, fullHours, quarters]) {
    const { rpo, secondFailure, increments } = scenarios[scenario];
    const increment = quarters / 4;
    const day = rpo === 72 ? 1 : 0;
    const duration = (n: number) => (fullHours + n * increment).toFixed(2);
    const correctIndex = rows.findIndex(([d, n, role]) => d === day && n === increments && role === 0);
    return {
      prompt: [
        p("A社は東京に本社、新潟に工場を置く、従業員200名の電子機器メーカーである。両拠点のファイルサーバを図1の条件で運用している。"),
        { type: "heading", level: 3, text: "図1　ファイルサーバの運用" },
        list([
          "本社と工場の各サーバルームにファイルサーバを置く。",
          "バックアップには磁気テープを使う。",
          "毎週土曜日の午前2時にフルバックアップを開始する。続く火曜日と木曜日の午前2時にそれぞれ増分バックアップを開始する。",
          "毎週月曜日、火曜日、木曜日の午前10時頃、情報システム部の担当者が処理結果を確認し、テープを交換して耐火金庫に保管する。",
          "1か月分のテープを順に使い、バックアップ取得時は上書きする。",
          `フルバックアップのリストアは平均${fullHours}時間、増分バックアップ1回のリストアは平均${increment.toFixed(2)}時間掛かる。`,
          "ICT継続のための試験にはファイルサーバを含める。",
        ]),
        p(`事業影響度分析から、ファイルサーバの目標復旧時点（RPO）は${rpo}時間、目標復旧時間（RTO）は120時間と定めている。`),
        p("A社はISMS認証を取得し、CISO（最高情報セキュリティ責任者）を中心に、定期的な情報セキュリティリスクアセスメントを行う。情報セキュリティリーダーのBさんはJIS Q 27001:2023への移行審査に備え、担当者に聞き取った。表1はA社の実施状況を整理した教材用の記録である。"),
        table("表1　Bさんが確認した実施状況", ["項番", "確認事項", "A社の評価"], [
          ["1", "ファイルサーバの復旧目標を継続計画に記載し、その計画に沿って復元作業を試験しているか。", "実施している"],
        ]),
        p("教材ではA社の職務分担を次のように具体化する。ICT継続計画の決裁は経営側が行い、その権限を他の担当者に委譲していない。選択肢の職務ではCISOが経営側を担い、情報システム部の担当者は運用を、内部監査室長は独立した監査を担当する。"),
        p("移行審査前の内部監査でBさんは表1の項番1について説明した。表2中の空欄a1〜a3に入れる字句の適切な組合せを、解答群から選べ。"),
        table("表2　内部監査室の質問に対するBさんの回答", ["項番", "回答"], [
          ["1", "金曜日の正午に障害が起きた場合、復旧目標を満たすには、少なくとも【a1】の時点までのデータを復元する必要がある。"],
          ["2", `${secondFailure}の正午に全データを失った場合、バックアップからリストアするのに平均【a2】時間掛かると見込んでいる。`],
          ["3", "ICT継続の計画書を承認する者は【a3】である。"],
        ]),
      ],
      choices: pairs(rows.map(([d, n, role]) => [days[d], duration(n), managers[role]]), ["a1", "a2", "a3"]),
      correctIndex,
      explanation: `a1は金曜日の正午から許容されるデータ損失${rpo}時間（${rpo / 24}日）を引いた${days[day]}。これはRPO（Recovery Point Objective）が要求する時点であり、テープの取得時刻とは別である。a2は前週土曜日のフルを戻した後、${increments === 2 ? "火曜と木曜の増分を順に2回" : "火曜の増分を1回"}適用するので、${fullHours}＋${increment.toFixed(2)}×${increments}＝${duration(increments)}時間。RTO（Recovery Time Objective）の120時間は停止を許容する上限である。a3はこの会社で経営側を担うCISO。運用担当者と独立した監査を行う室長には計画の決裁権限を与えていない。`,
    };
  },
};
