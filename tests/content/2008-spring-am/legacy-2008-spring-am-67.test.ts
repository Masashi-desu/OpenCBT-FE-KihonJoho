import assert from 'node:assert/strict';
import test from 'node:test';
import { legacy2008SpringAm67Definition as mail } from '../../../src/core/generators/legacy-2008-spring-am-67';
import official from '../../fixtures/legacy-2008-spring-am-official-answers.json';

test('問67の固定版はRFC 2633の標準形式に限定し、原紙28ページの出題と公式イを保つ', () => {
  const body = mail.build(mail.reference);
  assert.equal(official.records[66].officialKey, 'イ');
  assert.equal(official.records[66].physicalPage, 28);
  assert.equal(body.correctIndex, 1);
  assert(body.prompt.some(b => b.type === 'paragraph' && /教材で補った条件.*RFC 2633/.test(b.text)));
  assert.deepEqual(body.prompt[0], { type: 'paragraph', text: '電子メールに用いられるS/MIMEの機能はどれか。' });
  assert.match(body.explanation, /2004年.+Version 3\.1.+圧縮/);
});

test('版・対象者・配送状態から同じ四つの機能を識別し、全選択肢を独立の仕様対応表で検算する', () => {
  const names = ['内容の圧縮', '内容の暗号化と署名', '内容の開封通知', '内容の再送'];
  const fixtures = [
    { required: ['S/MIME Version 3', 'RFC 2633', '標準形式に限定'], truth: [false,true,false,false], reason: '宛先向けの暗号化' },
    { required: ['Version 3からVersion 3.1', '追加された', 'RFC 2633', 'RFC 3851', '双方のメールソフト'], truth: [true,false,false,false], reason: '圧縮だけ' },
    { required: ['受信者のメールソフト', 'RFC 3798', '配送は正常に完了', '画面に表示'], truth: [false,false,true,false], reason: '開封通知' },
    { required: ['RFC 2821', '送信側のメールサーバ', '一時的な障害', 'キュー', '有効期限は残っている'], truth: [false,false,false,true], reason: '時間をおいて再送' },
  ];
  for (const [index, fixture] of fixtures.entries()) {
    const body = mail.build([index]);
    const prompt = body.prompt.map(b => { assert(b.type === 'paragraph'); return b.text; }).join(' ');
    const choices = body.choices.map(([b]) => { assert(b.type === 'paragraph'); return b.text; });
    assert.deepEqual(choices, names);
    for (const marker of fixture.required) assert(prompt.includes(marker), marker);
    assert.doesNotMatch(prompt, /圧縮|暗号化|署名|開封通知|再送|再試行|compressed[-_ ]?data|displayed/i);
    assert.deepEqual(fixture.truth.flatMap((yes, i) => yes ? [i] : []), [body.correctIndex]);
    assert(body.explanation.includes(fixture.reason));
  }
});
