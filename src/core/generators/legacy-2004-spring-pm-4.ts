import { code, figure, p, strings, table } from './definition';
import { answers, asCode, define, selectCase, single } from './legacy-2004-spring-pm-01-05-shared';
import { spring2004PmPageAssetId, spring2004PmReference } from './legacy-2004-spring-pm-materials';

const figures=[[47,33,68,55,74,89,25,10],[62,51,42,31,95,84,76,63],[12,12,44,21,76,34,25,18],[81,16,31,64,55,43,12,27]];
const inputs=[[2,1,4,3,8,7,6,5],[2,1,4,3,6,5,8,7],[4,2,3,1,8,7,6,5,12,11,10,9,16,15,14,13],[4,3,2,1]];
function inputTable(input: readonly number[]) {
  if (input.length <= 8) {
    return table('入力データ', input.map((_, index) => String(index)), [input.map(String)]);
  }
  // Keep the input in one block and fit the selection's longest array within the table limits.
  const rows: string[][] = [];
  for (let index = 0; index < input.length; index += 2) {
    rows.push([String(index), String(input[index]), String(index + 1), String(input[index + 1])]);
  }
  return table('入力データ', ['添字（左）', '値（左）', '添字（右）', '値（右）'], rows);
}
function stages(values:readonly number[]){
  const passes=[values.slice()];
  for(let size=2;size<=values.length;size*=2){
    const last=passes.at(-1)!,next:number[]=[];
    for(let first=0;first<last.length;first+=size){
      const mid=first+size/2, end=first+size;
      let left=first,right=mid;
      while(left<mid||right<end){
        if(right===end||left<mid&&last[left]<=last[right])next.push(last[left++]);
        else next.push(last[right++]);
      }
    }
    passes.push(next);
  }
  return passes;
}
export const mergeSeries=(index:number)=>stages(figures[selectCase([index],3)]);
const profile='legacy-2004-spring-pm-4-merge-passes';
export const mergeFigure={profile,domain:[[0,3]],validate(values:number[]){selectCase(values,3);},
  alt(values:number[]){return mergeSeries(selectCase(values,3)).map((pass,i)=>(i?i+'回目の併合':'入力データ')+'：'+pass.join('，')).join('。');}} as const;
const loop=['a_yet = false and b_yet = false','a_yet = false or b_yet = false','a_yet = true and b_yet = true','a_yet = true or b_yet = true'];
const advance=['b_idx ← span_idx','b_idx ← span_idx + span_size','b_idx ← span_idx + span_size ÷ 2','b_idx ← span_idx + span_size × 2',
  'write_idx ← 1','write_idx ← a_idx + 1','write_idx ← b_idx + 1','write_idx ← write_idx + 1'];
const inversions=['output[write_idx − 1] ≦ output[write_idx]','output[write_idx] ≦ output[write_idx ＋ 1]',
  'output[write_idx − 1] ＞ output[write_idx]','output[write_idx] ＞ output[write_idx ＋ 1]',
  'temp[write_idx] ≦ output[write_idx]','temp[write_idx − 1] ≦ temp[write_idx ＋ 1]',
  'temp[write_idx] ＞ output[write_idx]','temp[write_idx − 1] ＞ temp[write_idx ＋ 1]'];
const listing=[
'○ mergeSort（整数型：input[]，整数型：output[]，整数型：size）',
'○ 整数型：span_size，temp[size ÷ 2]，span_idx，write_idx，',
'          a_idx，b_idx','○ 論理型：a_yet，b_yet',
'・span_size ← 2                         /* 併合対象領域の大きさ */',
'・output[] ← input[]                    /* 配列のコピー */',
'■ span_size ≦ size',
'│  ・span_idx ← 0                       /* 入力領域のインデックスの初期化 */',
'│  ・write_idx ← 0                      /* 出力領域のインデックスの初期化 */',
'│  ■ span_idx ＜ size                   ← α',
'│  │  ・a_idx ← span_idx',
'│  │  ・b_idx ← span_idx ＋ span_size ÷ 2',
'│  │  ■ i：a_idx − span_idx，i ＜ b_idx − a_idx，1',
'│  │  │  ・temp[i] ← output[i ＋ span_idx]',
'│  │  ■',
'│  │  ・a_yet ← true',
'│  │  ・b_yet ← true',
'│  │  ■ ［a］',
'│  │  │  ▲ b_yet = false or (a_yet = true',
'│  │  │  │                   and b_yet = true and',
'│  │  │  │                   temp[a_idx − span_idx] ≦ output[b_idx])',
'│  │  │  │  ・output[write_idx] ← temp[a_idx − span_idx]',
'│  │  │  │  ・a_idx ← a_idx ＋ 1',
'│  │  │  │  ▲ a_idx ≧ span_idx ＋ span_size ÷ 2',
'│  │  │  │  │  ・a_yet ← false',
'│  │  │  │  ▼',
'│  │  │  ├─',
'│  │  │  │  ・output[write_idx] ← output[b_idx]',
'│  │  │  │  ・b_idx ← b_idx ＋ 1',
'│  │  │  │  ▲ b_idx ≧ span_idx ＋ span_size',
'│  │  │  │  │  ・b_yet ← false',
'│  │  │  │  ▼',
'│  │  │  ▼',
'│  │  │  ・［b］                         ← β',
'│  │  ■',
'│  │  ・span_idx ← span_idx ＋ span_size',
'│  ■',
'│  ・span_size ← span_size × 2           ← γ',
'■'].join('\n');
export const spring2004Pm4=define(4,'マージソートと整列終了の早期判定',
  '設問1 a=エ／b=ク、設問2 c=ウ／d=イ／e=ウ','併合過程の例と早期終了判定用の入力配列',
  '論理条件の左からの短絡を解答前に明示し、例図と早期判定の入力を変える。',
  'ゼロ始まりの2ⁿ要素、作業領域size÷2、判定位置αβγ、擬似言語の記述形式と全5欄を保つ。',
  index=>{
    const input=inputs[index],passes=stages(input), fully=passes.findIndex((pass,i)=>i>0&&pass.every((n,j)=>j===0||pass[j-1]<=n));
    return {prompt:[
      p('問4　次のプログラムの説明及びプログラムを読んで，設問1，2に答えよ。'),
      p('副プログラムmergeSortは，1次元配列に連続して格納された2ⁿ個の整数型データ（nは正の整数）をn回の併合で昇順に整列する。添字はすべて0から始まる。'),
      table('mergeSortの引数の仕様',['変数','型','入力／出力','意味'],[
        ['input[]','整数型','入力','整列するデータ'],['output[]','整数型','出力','整列結果を格納する領域'],['size','整数型','入力','配列の要素数']]),
      p('教材での編集　and，orの各項は左から評価する。andでは偽の項，orでは真の項に達した時点で右の項の評価を打ち切る。共通資料p.2では演算の優先順位を定めている。'),
      figure(profile,[index],'図　併合による整列の例',mergeFigure.alt([index])),
      p('〔プログラム〕'),code(listing,'pseudocode'),
      p('設問1　空欄a，bに入れる正しい答えを選べ。'),
      p('設問2　次の入力に対する通常の併合は［c］回だが，実際には［d］回目の併合の終了時にすでに全体が昇順になる。orderedは論理型とし，次の変更1～3で早期終了させる。'),
      inputTable(input),
      p('変更1　αの直前に次の処理を加える。'),code('・ordered ← true','pseudocode'),
      p('変更2　βの直前に次の処理を加える。'),code('▲ write_idx ＞ 0\n│  ▲ ［e］\n│  │  ・ordered ← false\n│  ▼\n▼','pseudocode'),
      p('変更3　γの直前に次の処理を加える。'),code('▲ ordered = true\n│  ・span_size ← size\n▼','pseudocode'),
    ],contexts:[spring2004PmReference('共通に使用される擬似言語の記述形式',[2])],
    ...answers([asCode(loop),asCode(advance),strings(['1','2','3','4','5']),asCode(inversions)],
      [single('a','設問1 a',0,3),single('b','設問1 b',1,7),single('c','設問2 c',2,passes.length-2),
       single('d','設問2 d',2,fully-1),single('e','設問2 e',3,2)]),
    explanation:'左右いずれかに未出力の要素がある間は次の要素を書き込む。右の列が空なら添字に触れず左を使い，同値のときも左を選ぶ。書込みのたびに出力添字を1増やす。通常は併合幅を2から倍増して'+(passes.length-1)+'回繰り返す。この入力では'+fully+'回目に'+passes[fully].join('，')+'となる。βでは今回書いた値と直前に書いた値を比較し，前者より直前の値が大きい場合だけorderedを偽とする。'};
  },{fixedReferenceAssetIds:[spring2004PmPageAssetId(2)]});
