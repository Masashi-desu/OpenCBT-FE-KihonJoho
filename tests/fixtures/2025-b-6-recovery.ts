import assert from "node:assert/strict";
import type { GeneratedBody } from "../../src/core/generators/definition";

// Reconstruct the tape chain and both deadlines from the displayed case. Do not
// use generator parameters, indexes or the generator's answer-group model.
export function verifyRecoveryAudit(body: GeneratedBody) {
  const rules = body.prompt.find(block => block.type === "list");
  assert(rules?.type === "list" && rules.items.length === 7);
  const combined = rules.items.join(" ");
  for (const premise of ["サーバルーム", "磁気テープ", "毎週土曜日の午前2時", "火曜日と木曜日の午前2時",
    "毎週月曜日、火曜日、木曜日の午前10時", "耐火金庫", "1か月", "上書き", "試験にはファイルサーバ"]) assert(combined.includes(premise), premise);
  const paragraphs = body.prompt.flatMap(block => block.type === "paragraph" ? [block.text] : []).join(" ");
  const rpo = /RPO）は(\d+)時間/.exec(paragraphs);
  assert(rpo && /RTO）は120時間/.test(paragraphs));
  assert.match(paragraphs, /決裁は経営側.*委譲していない。.*CISOが経営側.*担当者は運用.*室長は独立した監査/);
  const times = /フルバックアップのリストアは平均(\d+)時間、増分バックアップ1回のリストアは平均(\d+\.\d+)時間/.exec(combined);
  assert(times);
  const [evaluation, audit] = body.prompt.filter(block => block.type === "table");
  assert.deepEqual(evaluation.rows.map(row => [row[0], row[2]]), [["1", "実施している"]]);
  assert.deepEqual(audit.rows.map(([no, text]) => [no, text.match(/【(a[123])】/)?.[1]]), [["1", "a1"], ["2", "a2"], ["3", "a3"]]);
  const weekday = /^([火木])曜日の正午/.exec(audit.rows[1][1]);
  assert(weekday && audit.rows[0][1].startsWith("金曜日の正午"));
  const dayNames = [..."日月火水木金土"];
  const at = (dayInMonth: number, hours: number) => Date.UTC(2025, 1, dayInMonth, hours);
  // 2025-02-07 is a Friday; use actual UTC arithmetic across the week boundary.
  const required = new Date(at(7, 12) - Number(rpo[1]) * 3600000);
  assert.equal(required.getUTCHours(), 12);
  const failure = at(weekday[1] === "火" ? 4 : 6, 12);
  const tapes = [{ at: at(1, 2), full: true }, { at: at(4, 2), full: false }, { at: at(6, 2), full: false }];
  const tapeMinutes = tapes.filter(tape => tape.at <= failure).reduce((sum, tape) =>
    tape.full ? Number(times[1]) * 60 : sum + Number(times[2]) * 60, 0);
  const expected = [dayNames[required.getUTCDay()] + "曜日の正午", (tapeMinutes / 60).toFixed(2), "CISO"];
  const alternatives = body.choices.map(([block]) => {
    assert(block?.type === "table"); assert.deepEqual(block.columns, ["a1", "a2", "a3"]); assert.equal(block.rows.length, 1);
    return block.rows[0];
  });
  assert.equal(alternatives.length, 10);
  assert.equal(new Set(alternatives.map(x => x.join("/"))).size, 10);
  const matches = alternatives.flatMap((row, i) => row.every((cell, j) => cell === expected[j]) ? [i] : []);
  assert.deepEqual(matches, [body.correctIndex]); return matches[0];
}
