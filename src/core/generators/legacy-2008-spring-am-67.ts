import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';

const options = ['内容の圧縮', '内容の暗号化と署名', '内容の開封通知', '内容の再送'];
const cases = [
  { stem: '電子メールに用いられるS/MIMEの機能はどれか。', condition: '比較する機能をS/MIME Version 3のメッセージ仕様（RFC 2633）が定める標準形式に限定する。', answer: 1,
    reason: 'RFC 2633は宛先向けの暗号化と、送信内容への署名を規定する。試験前の2004年に公表されたVersion 3.1には圧縮のみの形式もある。開封通知と配送の再試行は別の仕様で扱う。' },
  { stem: '電子メールに用いるS/MIMEで、Version 3からVersion 3.1になったときにメッセージ形式として追加された機能はどれか。',
    condition: '送受信する双方のメールソフトが新しい形式に対応している。RFC 2633とRFC 3851がそれぞれ規定する形式を比較する。', answer: 0,
    reason: 'RFC 3851の3.5節は、圧縮だけを施したメッセージの形式を加えた。暗号化と署名は従来から可能であり、開封通知や配送再試行を追加したものではない。' },
  { stem: '電子メールで、受信者のメールソフトがRFC 3798に従って差出人へ自動的に返すメッセージは、どの機能に用いるか。',
    condition: '配送は正常に完了している。受信者がそのメールを画面に表示したときに応答するよう、受信者自身が許可している。', answer: 2,
    reason: 'RFC 3798では、メールソフトがメッセージを表示した場合の開封通知を定めている。表示は精読の証明ではない。圧縮や暗号化と署名で内容を加工する場面でも、配送をやり直す場面でもない。' },
  { stem: '電子メールの配送で、RFC 2821に従う送信側のメールサーバが、次に行う処理はどれか。',
    condition: '宛先のメールサーバが一時的な障害を表す応答を返した。キューには元のメッセージがあり、配送の有効期限は残っている。', answer: 3,
    reason: '一時的な配送失敗の後は、キューに保管したメッセージを時間をおいて再送する。内容を圧縮・暗号化したり署名したりする必要はなく、受信者側からの開封通知もまだ発生しない。' },
];

export const legacy2008SpringAm67Definition: GenerationDefinition = {
  source: '2008h20h-fe-am-67', title: '電子メールの内容保護とメッセージ処理の機能',
  sourceAnswer: 'イ', reference: [0], version: '3.7.0', fields: [field('メールの仕様と処理場面', 0, cases.length - 1)],
  notes: variableNotes + ' 固定版はRFC 2633が規定する形式を問う。類題は2008年までの仕様で、版による形式の違い、受信側の操作、配送途中の応答から同じ四つのメール機能を識別する。',
  build(values) {
    const row = cases[selectCase(values, cases.length)];
    return { prompt: [p(row.stem), p('教材で補った条件：' + row.condition)], choices: strings(options),
      correctIndex: row.answer, explanation: row.reason };
  },
};
