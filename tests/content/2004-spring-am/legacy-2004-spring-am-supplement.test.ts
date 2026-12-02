import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { legacy2004SpringAm11Definition as search, legacy2004SpringAm23Definition as raid,
  legacy2004SpringAm25Definition as bus, legacy2004SpringAm39Definition as network, legacy2004SpringAm46Definition as language,
  legacy2004SpringAm49Definition as models, legacy2004SpringAm53Definition as chart, legacy2004SpringAm55Definition as effort,
  legacy2004SpringAm73Definition as encoding } from '../../../src/core/generators/legacy-2004-spring-am-supplement';
import type { GenerationDefinition } from '../../../src/core/generators/definition';
import { Legacy2004SpringAmRouterFigure } from '../../../src/ui/Legacy2004SpringAmRouterFigure';
import { legacy2007AutumnAm2753FigureRenderers } from '../../../src/ui/Legacy2007AutumnAm2753Figures';
import official from '../../fixtures/legacy-2004-spring-am-official-answers.json';

function searchCounts(n: number, key: number) {
  const array = Array.from({ length: n }, (_, i) => i);
  let lo = 0, hi = n - 1, binary = 0, linear = 0;
  while (lo <= hi) {
    binary++;
    const mid = Math.floor((lo + hi) / 2);
    if (array[mid] === key) break;
    if (array[mid] < key) lo = mid + 1;
    else hi = mid - 1;
  }
  for (const value of array) { linear++; if (value === key) break; }
  // 完全に空/一致するバケットを1回読む。スロット数をnとともに増やす。
  const buckets = new Map(array.map(v => [v, v]));
  assert.equal(buckets.get(key), key < n ? key : undefined);
  return [binary, linear, 1];
}
test('問11は探索位置・回数別の実処理回数から表の緊密な次数を判定する', () => {
  const orders = [['log₂ n','n','1'], ['n log₂ n','n²','n'], ['1','n','1'], ['log₂ n','1','1']];
  const markers = ['存在しないキーを1回', '存在しないキーをn回', '配列の中央', '配列の先頭'];
  for (let input = 0; input < 4; input++) {
    const body = search.build([input]);
    assert(body.prompt.some(b => b.type === 'paragraph' && b.text.includes(markers[input]) && b.text.includes('同じ増加率')));
    for (const k of [4,5,6,7,8]) {
      const n = 2 ** k - 1, midpoint = (n - 1) / 2;
      const key = input === 2 ? midpoint : input === 3 ? 0 : n;
      const total = searchCounts(n, key).map(count => count * (input === 1 ? n : 1));
      const expected = [[k,n,1], [k*n,n*n,n], [1,midpoint+1,1], [k,1,1]][input];
      assert.deepEqual(total, expected);
    }
    const correct = body.choices.flatMap(([block],i) => {
      assert(block.type === 'table');
      assert.deepEqual(block.columns, ['2分探索','線形探索','ハッシュ探索']);
      assert.equal(block.rows.length, 1);
      return JSON.stringify(block.rows[0]) === JSON.stringify(orders[input]) ? [i] : [];
    });
    assert.deepEqual(correct,[body.correctIndex]);
  }
  assert.equal(search.sourceAnswer, official.records[10].officialKey);
});

type ReviewedCase = readonly [condition: string, optionRoles: readonly RegExp[], trueRole: number];

function compareKnowledge(definition: GenerationDefinition, n: number, reviewed: ReviewedCase[]) {
  assert.equal(definition.sourceAnswer, official.records[n-1].officialKey);
  assert.equal('アイウエ'[definition.build([0]).correctIndex!], definition.sourceAnswer);
  for (const [input,[condition,roles,truth]] of reviewed.entries()) {
    const result=definition.build([input]), note=result.prompt[1];
    assert(note.type==='paragraph' && note.text.startsWith('教材で補った条件：') && note.text.includes(condition));
    const choices=result.choices.map(([b])=>{ assert(b.type==='paragraph');return b.text; });
    // 査読した四つの主張に全選択肢が一対一で対応し、対象・条件に合う主張を選ぶ。
    const meaning=choices.map(text=>{
      const matching=roles.flatMap((regex,i)=>regex.test(text)?[i]:[]);
      assert.equal(matching.length,1,text);
      return matching[0];
    });
    assert.deepEqual(meaning.slice().sort(),[0,1,2,3]);
    assert.deepEqual(meaning.flatMap((role,i)=>role===truth?[i]:[]),[result.correctIndex]);
  }
}

test('問23は並列ストライプ・単一読出しミラー・キャッシュ・媒体故障の役割を区別する', () => {
  compareKnowledge(raid,23,[
    ['読出し分割や負荷分散を行わない',[/単一の物理/,/異なるブロック/,/キャッシュ/,/ミラーリング/],1],
    ['一方だけが故障',[/故障したディスク自身/,/複製のないストライプ/,/キャッシュ/,/完全なコピー/],3],
    ['同じ小さなブロック',[/単一ディスク/,/ストライピング/,/物理ディスクからの再読出し/,/完全コピー/],2],
    ['媒体全体',[/論理分割/,/冗長データのない/,/キャッシュ/,/両方を失って/],0],
  ]);
  const blocks=Array.from({length:12},(_,i)=>i);
  const striped=[blocks.filter(i=>i%2===0),blocks.filter(i=>i%2===1)];
  assert.equal(Math.max(...striped.map(d=>d.length)),6);
  assert.equal([...blocks].length,12);
});
test('問25はIEEE 1394とUSBの通電着脱・通信速度・自動割当て・転送方式を照合する', () => {
  compareKnowledge(bus,25,[
    ['接続前に手で設定',[/着脱できる/,/10 Mビット/,/利用者が各機器/,/パラレル転送/],0],
    ['High-speed',[/電源|通電/,/480 Mビット/,/人が入力/,/8本/],1],
    ['列挙',[/電源断/,/転送速度の数値/,/機器にアドレス/,/並列データ線/],2],
    ['転送方式の分類',[/ホットプラグ/,/パラレル/,/手で付ける/,/シリアル/],3],
  ]);
});
test('問39はルータ3台の全状態を数え、直通又は迂回を通れる確率と全択を照合する', () => {
  for(let i=0;i<4;i++) {
    const body=network.build([i]), stem=body.prompt[0], note=body.prompt[1], fig=body.prompt[2];
    assert(stem.type==='paragraph' && note.type==='paragraph' && note.text.includes('相互に独立'));
    const down=Number(stem.text.match(/故障率を(0[.][1-4])/)?.[1])*10;
    assert(Number.isInteger(down) && down>0);
    let usable=0,allUp=0,eitherPair=0;
    for(let state=0;state<1000;state++) {
      const [r1,r2,r3]=state.toString().padStart(3,'0').split('').map(s=>Number(s)>=down);
      if(r1 || (r2&&r3)) usable++;
      if(r1 && r2 && r3) allUp++;
      if(r1 || r2) eitherPair++;
    }
    const counts=body.choices.map(([b])=>{assert(b.type==='paragraph');return Math.round(Number(b.text)*1000);});
    assert.deepEqual(counts,[allUp,usable,eitherPair,1000]);
    assert.deepEqual(counts.flatMap((n,j)=>n===usable?[j]:[]),[body.correctIndex]);
    assert(fig.type==='diagram' && fig.scene.kind==='source_figure');
    const svg=renderToStaticMarkup(createElement(Legacy2004SpringAmRouterFigure,{caption:fig.caption,values:fig.scene.values}));
    const title = svg.match(/<title id="([^"]+)">([^<]+)<\/title>/);
    const description = svg.match(/<desc id="([^"]+)">([^<]+)<\/desc>/);
    assert(title && description);
    assert.equal(title[2], fig.caption);
    assert.equal(description[2], fig.alt);
    assert.notEqual(title[1], description[1]);
    assert(svg.includes('aria-labelledby="' + title[1] + '"'));
    assert(svg.includes('aria-describedby="' + description[1] + '"'));
    assert.equal((svg.match(/<ellipse/g)??[]).length,3);
    for(const label of ['ルータ1','ルータ2','ルータ3','LAN1','LAN2','LAN3','サーバ','クライアント']) assert(svg.includes('>'+label+'</text>'));
    if(i===0) assert.deepEqual(counts,[729,981,990,1000]);
  }
  assert.equal(network.sourceAnswer,official.records[38].officialKey);
});
test('問46は言語仕様上の機能を比べ、Javaのライブラリ利用とPerlのtieを区別する',()=>{
  const roles=[/分散環境/,/データ部/,/連想配列/,/アンカー要素/];
  compareKnowledge(language,46,[['指定したクラスに委ねる',roles,0],['データ部',roles,1],['tie',roles,2],['要素・属性',roles,3]]);
});
test('問49は各反復を決めるリスク・工程間引渡し・要求試作・データ構造を別の特徴として評価する',()=>{
  const roles=[/^E-R/,/^ウォータフォール/,/^スパイラル/,/^プロトタイプ/];
  compareKnowledge(models,49,[['リスクを分析',roles,2],['実装案の技術リスクを比較',roles,2],['成果物を承認',roles,1],['要求の検証用',roles,3]]);
});
test('問53は描画した3系列と教材の計数条件から、4ケースの全16肢を独立に判定する',()=>{
  const officialKeys = ['ア', 'ウ', 'イ', 'エ'];
  for(let i=0;i<4;i++) {
    const body=chart.build([i]), fig=body.prompt[2], note=body.prompt[1];
    assert(note.type==='paragraph');
    for (const term of ['テスト項目の追加・除外はない','実施した分だけ減る','累計','正の実績','右端の期間内','0へ向かう']) {
      assert(note.text.includes(term),term);
    }
    assert(fig.type==='diagram' && fig.scene.kind==='source_figure');
    const scene=fig.scene, renderer=legacy2007AutumnAm2753FigureRenderers.find(row=>row.profile===scene.profile);
    assert(renderer);
    const svg=renderToStaticMarkup(createElement(renderer.component,{caption:fig.caption,values:scene.values}));
    const series=new Map([...svg.matchAll(/data-series="([^"]+)" points="([^"]+)"/g)].map(([,label,points])=>
      [label,points.split(' ').map(point=>Number(point.split(',')[1]))]));
    assert.equal(series.size,3);
    const baseline=series.get('検出バグ数')![0];
    function tail(name:string) {
      const coordinates=series.get(name)!.slice(-3);
      assert.equal(coordinates.length,3);
      const levels=coordinates.map(y=>baseline-y);
      return {end:levels[2],changes:[levels[1]-levels[0],levels[2]-levels[1]]};
    }
    const found=tail('検出バグ数'),pending=tail('未消化テスト項目数'),open=tail('未解決バグ数');
    const flat=(changes:number[])=>changes.every(value=>value===0);
    const rising=(changes:number[])=>changes.every(value=>value>0);
    const falling=(changes:number[])=>changes.every(value=>value<0);
    const noNew=flat(found.changes),discovering=rising(found.changes);
    const stalled=flat(pending.changes)&&pending.end>0,consuming=falling(pending.changes);
    const possibleBlock=stalled&&open.end>0;
    const converging=consuming&&falling(open.changes);
    const completed=pending.end===0&&open.end===0;
    // 図に左右の軸の目盛がない。異なる軸の線の高さから同数とは判定しない。
    // 同数とする肢が存在するケースでは、少なくとも片方の正の実績が欠ける。
    const positiveCounts=discovering&&consuming;
    if (i<3) assert.equal(positiveCounts,false);
    const backlog=open.end>0&&flat(open.changes);
    type Claim=readonly [wording:string,consistent:boolean];
    const claims:Claim[][]=[
      [
        ['未消化の試験と未解決のバグが残り、解決に時間のかかる不具合でその後のテストが進んでいない可能性がある。',possibleBlock],
        ['新たに多くのバグを摘出したため、この期間のテスト項目の消化実績が上がらなくなった。',discovering&&stalled],
        ['新たなバグの摘出が止まり、テストは収束に向かっている。',noNew&&converging],
        ['新たに摘出したバグ数と消化したテスト項目数とが同数で、未解決バグの処理が滞っている。',positiveCounts&&backlog],
      ],[
        ['同じ未解決不具合で、この期間中のすべてのテストの消化が止まっている。',possibleBlock],
        ['新たなバグが多く摘出され、テスト項目の消化も止まっている。',discovering&&stalled],
        ['新しいバグの摘出が止まり、未消化と未解決がともに減るのでテストは収束に向かっている。',noNew&&converging],
        ['正の摘出件数と消化件数が同じで未解決件数が横ばいである。',positiveCounts&&flat(open.changes)],
      ],[
        ['新たなバグの摘出が止まったまま、テスト項目を消化し続けている。',noNew&&consuming],
        ['新たなバグが多く摘出され、未消化項目数が減らなくなっている。',discovering&&stalled],
        ['新しいバグの摘出が止まり、テストは収束した。',noNew&&completed],
        ['新たな摘出と消化が同じ正の件数で、未解決件数は横ばいである。',positiveCounts&&flat(open.changes)],
      ],[
        ['一つの未解決バグでテスト項目の消化が止まっている。',possibleBlock],
        ['新たなバグが多く摘出され、未消化項目が減らなくなった。',discovering&&stalled],
        ['バグ摘出累計が変わらないまま、テストは収束した。',noNew&&completed],
        ['バグを新たに摘出しながら未消化項目は減り、右端では未解決バグも残っていない。',discovering&&consuming&&open.end===0],
      ],
    ];
    const displayed=body.choices.map(blocks=>{
      assert.equal(blocks.length,1);const block=blocks[0];assert(block.type==='paragraph');return block.text;
    });
    assert.deepEqual(displayed,claims[i].map(([wording])=>wording));
    const compatible=claims[i].flatMap(([,agrees],index)=>agrees?[index]:[]);
    assert.deepEqual(compatible,[body.correctIndex]);
    assert.equal('アイウエ'[compatible[0]],officialKeys[i]);
  }
  assert.equal(chart.sourceAnswer,official.records[52].officialKey);
});
function reviewedWording(definition:GenerationDefinition,input:number) {
  const body=definition.build([input]);
  const [stem,condition]=body.prompt;
  assert(stem.type==='paragraph' && condition.type==='paragraph');
  assert(condition.text.startsWith('教材で補った条件：'));
  const choices=body.choices.map(parts=>{
    assert.equal(parts.length,1);const b=parts[0];assert(b.type==='paragraph');return b.text;
  });
  return {stem:stem.text,condition:condition.text,choices,answer:body.correctIndex};
}

test('問55の校正・類推・品質活動・機能規模の全16肢を判定し、補足に校正入力を記載しない',()=>{
  const sourceKey=official.records[54].officialKey;
  assert.equal(sourceKey,'ア');assert.equal(effort.sourceAnswer,sourceKey);
  // 指数は固定。規模が同じでも実績工数が違えば推定される乗数は異なる。
  const size=4, exponent=1.05, multiplier=(personMonths:number)=>personMonths/size**exponent;
  const pairedEffortMatters=multiplier(10)!==multiplier(20);
  const publicEstimate=2.4*size**1.05, otherModeEstimate=3.0*size**1.12;
  const needsLocalForPublic=!Number.isFinite(publicEstimate);
  const allModesEqual=publicEstimate===otherModeEstimate;
  // 類推の反例。規模は等しく、異なる生産性を補正すると過去の工数が新しい推定の基になる。
  const fromAnalogy=10*1.2, canUseAnalogy=fromAnalogy===12;
  // 品質計画にレビュー4人×3時間を充てること、コード未確定の要件に外部入力があることは両方可能。
  const qualityEffort=4*3, canPlanQuality=qualityEffort===12;
  const requirements={externalInputs:1,outputs:0,inquiries:0,internalFiles:1,externalFiles:0};
  // 低複雑度の外部入力1件と内部論理ファイル1件を持つ例。実装言語・行数・工数係数は関数の入力でない。
  const unadjustedPoints=3*requirements.externalInputs+7*requirements.internalFiles;
  const canMeasureBeforeCoding=unadjustedPoints===10;
  const claims: [string,boolean][][]=[
    [
      ['COCOMOの係数を決める資料に、完了した自社案件での開発規模と所要工数の組を用いる。',pairedEffortMatters],
      ['要員の技量が異なると、過去の開発規模は見積りに使えるが、所要工数は参考にできない。',!canUseAnalogy],
      ['工数の見積りは進捗管理に役立つが、品質管理で行う作業の計画には利用できない。',!canPlanQuality],
      ['ファンクションポイント法で機能規模を測るには、プログラムのステップ数が必要である。',!canMeasureBeforeCoding],
    ],[
      ['基本COCOMOの公表係数を用いる場合にも、自社の係数を先に推定する。',needsLocalForPublic],
      ['過去の開発規模と所要工数を手掛かりに、担当者の経験差を考慮して見積もる。',canUseAnalogy],
      ['レビューに必要な工数は、品質計画に用いることができない。',!canPlanQuality],
      ['機能規模の測定に先立って、実装後のコード行数を確定させる。',!canMeasureBeforeCoding],
    ],[
      ['基本COCOMOでは、開発規模が等しければ開発モードを変えても工数は変わらない。',allModesEqual],
      ['過去に同じ検証方法を採った案件でも、その検証工数は今回の見積りに利用できない。',!canUseAnalogy],
      ['レビューとテストに必要な工数を見積もり、品質目標に向けた要員計画に用いる。',canPlanQuality],
      ['ファンクションポイント法で規模を測るために、実装を完了させておく。',!canMeasureBeforeCoding],
    ],[
      ['機能規模の測定には、自社のCOCOMO係数を先に求めておく。',!canMeasureBeforeCoding],
      ['開発条件を比較できる案件でも、実績工数を参考にすることはできない。',!canUseAnalogy],
      ['品質活動の工数は、開発計画には含められない。',!canPlanQuality],
      ['利用者が認識する処理やデータから、実装前に機能規模を測定できる。',canMeasureBeforeCoding],
    ],
  ];
  const contexts=['工数式の乗数を対象組織向けに校正','チームの経験年数は異なる','要求仕様の確定から受入試験まで','実装言語は選定中'];
  for(const [i,options] of claims.entries()){
    const {condition,choices,answer}=reviewedWording(effort,i);
    assert(condition.includes(contexts[i]));
    assert.doesNotMatch(condition,/所要工数|実績工数|規模と工数|品質目標に向けた要員計画|実装前に機能規模/);
    assert.deepEqual(choices,options.map(([text])=>text));
    const allowed=options.flatMap(([,valid],position)=>valid?[position]:[]);
    assert.deepEqual(allowed,[i]);assert.deepEqual(allowed,[answer]);
  }
});

test('問73は全4条件で各説明が属する規格を照合し、UTF-16と日本語EUCの境界を実符号で検算する',()=>{
  assert.equal(encoding.sourceAnswer,'エ');assert.equal(official.records[72].officialKey,'エ');
  const standards=['ASCII','JIS','EUC-JP','Unicode'] as const;
  const reviewed:[string,typeof standards[number]][]=[
    ['情報交換用に米国で標準化され、英数字や制御文字などを7ビットで表す。','ASCII'],
    ['ローマ字用・片仮名用の集合を定める規格と、区点位置で漢字などを表す別の規格とがある。','JIS'],
    ['半角片仮名には識別用のバイトを前置して2バイト、補助漢字には別の識別用のバイトを前置して3バイトを使う。','EUC-JP'],
    ['日本語と中国語で使う漢字に共通の符号位置を与える場合があり、ここで扱う1文字は2バイトで記録する。','Unicode'],
  ];
  const cases=[
    {target:'Unicode',text:'Unicode',context:'BMP',answer:3},
    {target:'ASCII',text:'ASCII',context:'パリティ',answer:0},
    {target:'JIS',text:'JIS',context:'2004年春',answer:1},
    {target:'EUC-JP',text:'日本語EUC',context:'EUC-JP',answer:2},
  ];
  for(const [i,c] of cases.entries()){
    const {stem,condition,choices,answer}=reviewedWording(encoding,i);
    assert(stem.includes(c.text)&&condition.includes(c.context));
    assert.doesNotMatch(condition,/7ビット|区点位置|0201|0208|0212|漢字統合|共通の符号位置|2バイト|3バイト|SS2|SS3/);
    if(i===0)for(const word of ['Unicode 4.0','UTF-16','Unicodeスカラー値1個','バイト順マーク'])assert(condition.includes(word));
    assert.deepEqual(choices,reviewed.map(([text])=>text));assert(!choices.some(ch=>ch.includes('UTF-16')));
    const valid=reviewed.flatMap(([,standard],n)=>standard===c.target?[n]:[]);
    assert.deepEqual(valid,[c.answer]);assert.deepEqual(valid,[answer]);
  }
  for(const scalar of [0x41,0x4e00,0xd7ff,0xe000,0xfffd])assert.equal(Buffer.from(String.fromCodePoint(scalar),'utf16le').length,2);
  assert.equal(Buffer.from(String.fromCodePoint(0x20000),'utf16le').length,4);
  const decoder=new TextDecoder('euc-jp');
  for(const [bytes,character] of [[[0x41],'A'],[[0x8e,0xb1],'ｱ'],[[0xb0,0xa1],'亜'],[[0x8f,0xb0,0xa1],'丂']] as const)
    assert.equal(decoder.decode(Uint8Array.from(bytes)),character);
});
