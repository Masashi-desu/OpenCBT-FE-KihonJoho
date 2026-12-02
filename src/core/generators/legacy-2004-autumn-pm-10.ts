import type { BookletFigureDefinition } from '../booklet-figure-extension-contract';
import { code, figure, p, table } from './definition';
import { autumnLanguageQuestion, bank, page } from './legacy-2004-autumn-pm-10-13-support';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';

const samples = [
  { squares: 3, size: 50 }, { squares: 2, size: 40 },
  { squares: 4, size: 35 }, { squares: 3, size: 60 },
];
const profile = 'legacy-2004-autumn-pm-10-screen';
export function drawingPanel(values: number[]) {
  const item = selectCase(values, 5);
  return item === 0 ? null : samples[item - 1];
}
export const penDrawing: BookletFigureDefinition = {
  profile, domain: [[0, 4]],
  validate(values) { drawingPanel(values); },
  alt(values) {
    const form=drawingPanel(values);
    if(!form) return '800×600画素。左上が原点、右はx正、下はy正。初期マーカは画面中央の(400,300)で上向き。';
    return '一辺'+form.size+'の正方形が'+form.squares+'個、上へ積み重なる。左右の辺はx＝'+
      (400-form.size)+'と400。横線のy座標は'+Array.from({length:form.squares+1},(_,i)=>300-i*form.size).join('、')+
      '。右上の(400,'+(300-form.squares*form.size)+')に上向きのマーカが残る。';
  },
};
const diagram=(i:number,title:string)=>figure(profile,[i],title,penDrawing.alt([i]));
const val='insts[opno].val';
const direction=['(mark.dir + '+val+') % 2','(mark.dir + '+val+') % 3','(mark.dir + '+val+') % 4',
  'mark.dir + '+val,'mark.dir + '+val+' % 2','mark.dir + '+val+' % 3','mark.dir + '+val+' % 4'];
const terms=['(1 - mark.dir)','(2 - mark.dir)','(mark.dir - 1)','(mark.dir - 2)'].map(term=>term+' * '+val);
const axis=[...terms.map(x=>x+' : 0'),...terms.map(x=>'0 : '+x),'0 : mark.dir * '+val,'mark.dir * '+val+' : 0'];
const increments=['mark.dir++','mark.dir--','opno++','opno--','spt++','spt--'];

function program(reverse: boolean) {
  const horizontal='        dx = (mark.dir % 2 == 0) ? ';
  const vertical='        dy = (mark.dir % 2 == 0) ? ';
  return [
    '#define INSTSIZE 100','#define STACKSIZE 50',
    'typedef struct { int x, y, dir; } MARKER;', 'typedef struct { char code; int val; } INST;',
    'typedef struct { int opno, rest; } STACK;',
    'void drawLine(int, int, int, int);', 'void eraseMarker(MARKER);','void paintMarker(MARKER);',
    'INST insts[INSTSIZE];','MARKER mark = {400, 300, 1};','',
    'void execute(void) {','    STACK stack[STACKSIZE];','    int opno = 0, spt = -1;','    int dx, dy;',
    '    paintMarker(mark);',"    while (insts[opno].code != '\\0') {",'        switch (insts[opno].code) {',
    "        case '{':",'            stack[[a]].opno = opno;','            stack[spt].rest = insts[opno].val;','            break;',
    "        case 't':",'            mark.dir = [b];','            break;',
    "        case 'f':",'            eraseMarker(mark);','    '+(reverse?vertical:horizontal)+'[c];','    '+(reverse?horizontal:vertical)+'[d];',
    '            drawLine(mark.x, mark.y, mark.x + dx, mark.y + dy);','            mark.x += dx;','            mark.y += dy;',
    '            paintMarker(mark);','            break;',
    "        case '}':",'            if (stack[spt].rest [e]) {','                opno = stack[spt].opno;',
    '                stack[spt].rest--;','            } else {','                [f];','            }','            break;',
    '        }','        [g];','    }','}',
  ].join('\n');
}
export const q10=autumnLanguageQuestion(10,'スタックで繰返し命令を処理して線画を描く',
  '正方形の一辺・繰返し回数と座標成分を計算する順序','abcdefg','アウアクオカウ',
  '教材では回転量の上限と座標演算がintに収まる条件を解答前に示す。元の座標系・命令・七欄と解答群を保ち、描画例の命令値と二つの成分の代入順を変える。',
  i=>{
    const {squares,size}=samples[i], reverse=i%2===1;
    const pair=i%2===0?'アク':'クア';
    return {pages:[
      page(35,[p('マーカを操作して線画を描くCプログラムを読み、空欄a～gを埋めよ。'),
        diagram(0,'図1　画面座標とマーカの初期位置'),p('画面は横800・縦600画素。原点は左上、右がxの正方向、下がyの正方向である。マーカを動かすと、その軌跡を描く。')]),
      page(36,[p('MARKERは整数の座標x、yと方向dirを持つ。初期値は(400,300)、dir＝1。方向は0が右、1が上、2が左、3が下である。配列instsに命令を実行順に格納し、各要素は文字型codeと整数型valをもつ。'),
        table('命令コードと値',['code','動作'],[
          ['{','次の命令から対応する } の直前までをval回繰り返す（val≧1）。'],
          ['t','反時計回りに90度×val回転する（val≧0）。'],['f','進行方向に符号付きのval画素移動して線分を描く。'],
          ['}','対応する繰返しの終端。valは参照しない。'],['\\0','命令列の終端。valは参照しない。']]),
        p('教材で補った条件：回転のvalは0以上INT_MAX−3以下で、座標・移動量の計算は途中の値も含めすべてintに収まる。命令列は終端を含んで100要素以内で、括弧は対応し、入れ子は50段以内とする。')]),
      page(37,[table('図2　構造体配列instsの命令例',['要素番号','code','val','括弧の対応'],[
        ['0','{',String(squares),'6'],['1','{','4','4'],['2','f',String(size),''],['3','t','1',''],['4','}','0','1'],['5','f',String(size),''],['6','}','0','0'],['7','\\0','0','']]),
        diagram(i+1,'図3　図2を実行した結果'),p('図の座標は説明用で画面には出力しない。drawLineは線分のうち画面内の部分を描く。eraseMarkerとpaintMarkerはマーカが画面内にある場合に消去・表示する。画面外でもマーカの座標と進行方向は保持する。')]),
      page(38,[code(program(reverse),'c')]),
      page(39,[p('空欄ごとに正しい式又は演算を選べ。')],[
        bank(0,'a',['++spt','--spt','spt','spt++','spt--'],'ア','c'),bank(0,'b',direction,'ウ','c')]),
      page(40,[],[bank(0,'cd',axis,pair,'c'),bank(0,'e',['< 0','< 1','== 0','> 0','> 1'],'オ','c'),bank(0,'fg',increments,'カウ','c')]),
    ],explanation:'スタックの先頭を先に増やして開始位置と回数を保存する。方向の和を4で割った余りを取り、偶数方向のdxは(1−dir)×val、奇数方向のdyは(dir−2)×valとなる。残りが1より大きければ開始命令に戻すと、末尾のopno++がループ本体の先頭へ進める。残り1ではスタックを1段戻す。'};
  });
