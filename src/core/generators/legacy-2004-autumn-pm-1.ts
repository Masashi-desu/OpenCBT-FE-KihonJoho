import { figure, p, table } from './definition';
import { define } from './legacy-2004-autumn-pm-01-05-shared';
import { answerBody, selectCase } from './legacy-2016-autumn-pm-09-13-support';
import type { BookletFigureDefinition } from '../booklet-figure-extension-contract';

const initial=[2,-1,6,5,-1,7,8,-1,0,0];
const fileChains=[[1,2],[3,6,7,8],[4,5]];
const scenarios=[[1,3],[2,2],[3,3],[1,4]] as const;
const numbers=Array.from({length:10},(_,i)=>String(i+1));
const originalRows=[
  [2,3,-1,5,-1,7,8,-1,0,0],[2,3,-1,5,-1,7,8,9,-1,0],[2,6,6,5,-1,-1,8,-1,0,0],
  [2,6,7,5,6,-1,-1,9,-1,0],[2,9,6,5,-1,7,8,-1,-1,0],[2,9,6,5,-1,7,8,-1,10,-1],
];
const names=['移動先のディレクトリ','移動先のファイル','移動元のディレクトリ','移動元のファイル','同じ名前のファイル','ディレクトリの削除','ディレクトリの生成','ファイルの削除','ファイルの生成'];
export const directoryProfile='legacy-2004-autumn-pm-1-directory';
const tree='ルートにはdir1とdir2があり、dir1直下にはfile1とfile2、dir2直下にはfile3がある。';
export const autumn2004Pm1Figure:BookletFigureDefinition={profile:directoryProfile,domain:[[0,0]],validate(v){selectCase(v,1);},alt(v){selectCase(v,1);return tree;}};

function allocation(index:number) {
  if(index===0)return {options:originalRows,correct:4};
  const [remove,count]=scenarios[index];
  const free=initial.map((n,i)=>fileChains[remove-1].includes(i+1)?0:n);
  const vacant=free.flatMap((n,i)=>n===0?[i+1]:[]);
  const group=vacant.slice(0,count);
  const link=(list:number[],tail:number)=>{
    const fat=[...free];list.forEach((n,j)=>{fat[n-1]=list[j+1]??tail;});return fat;
  };
  const actual=link(group,-1);
  const reversed=link(group.slice().reverse(),-1);
  const missingLast=link(group.slice(0,-1),-1);
  const extra=link(vacant.slice(0,count+1),-1);
  // count=4で空きも4の例では1セクタ多く割り当てられない。そこで余分なリンクを残す誤答を使う。
  if(extra.every((n,i)=>n===actual[i]))extra[group.at(-1)!-1]=group[0];
  const tailZero=link(group,0);
  const stale=[...actual];stale[group[0]-1]=group[0];
  const options=[reversed,missingLast,extra,tailZero,stale];
  const correct=[4,0,2,5][index];options.splice(correct,0,actual);
  return {options,correct};
}

export const autumn2004Pm1=define(1,'FATとDCTによるファイルの生成・削除・移動','オオエク','削除するファイルと新規ファイルのセクタ数',
  'ディレクトリの移動先には移動ファイルと同名のサブディレクトリが存在しない条件を補い、ファイルの上書きは元の規則に従う。階層図・二つの管理表・六つのFAT候補と移動時の三欄を維持する。',
  '解放したセクタと先頭からの再割当てを追い、削除・生成・上位レコード変更の役割を区別する。',
  index=>{
    const [remove,count]=scenarios[index],{options,correct}=allocation(index);
    const prompt=[
      p('ディスク上のファイル管理システムに関する記述を読み、設問1、2に答えよ。'),
      figure(directoryProfile,[0],'図1　ディレクトリ構造の例',tree),
      p('階層構造をファイルアロケーションテーブル（FAT）とディレクトリ管理テーブル（DCT）で管理する。ディスクの一定サイズの領域をセクタと呼ぶ。セクタ番号は1から始まり、ファイルは一つ以上のセクタに格納する。'),
      table('表1　整数型1次元配列FATのi番目の要素',['セクタiの状態','FATの値'],[['未使用','0'],['使用中・末尾以外','次のセクタ番号'],['使用中・末尾','−1']]),
      p('DCTには一つのディレクトリ又はファイルにつき、次の六要素を持つレコードを一つ作る。'),
      table('表2　DCTのレコード構成',['要素','内容'],[['名前','ファイル又はディレクトリの名前'],['種別','ディレクトリ・ファイル・未使用のいずれか'],['上位レコード','所属先のディレクトリに対応するレコード番号。0ならルート直下'],['セクタ数','ディレクトリは0、ファイルは格納に使うセクタ数'],['作成日時','ディレクトリ又はファイルを作成した日時'],['先頭セクタ','ディレクトリは未使用、ファイルは先頭のセクタ番号']]),
      p('図2でfile1は1、2、file2は3、6、7、8、file3は4、5のセクタに格納される。上位レコードはDCTの同じ番号の行、先頭セクタはFATの同じ番号を参照する。'),
      table('図2　DCTとFATの関係（DCT）',['レコード番号','名前','種別','上位レコード','セクタ数','作成日時','先頭セクタ'],[
        ['1','dir1','ディレクトリ','0','0','2004-10-02 09:00','未使用'],['2','file1','ファイル','1','2','2004-10-02 09:15','1'],
        ['3','file2','ファイル','1','4','2004-10-02 09:20','3'],['4','dir2','ディレクトリ','0','0','2004-10-02 10:00','未使用'],
        ['5','file3','ファイル','4','2','2004-10-02 10:15','4'],['6','','未使用','','','',''],['7','','未使用','','','','']]),
      table('図2　DCTとFATの関係（FAT）',numbers,[initial.map(String)]),
      p('同じディレクトリ直下に同名のファイル又はディレクトリは作れない。'),
      table('表3　ファイル及びディレクトリの生成と削除',['操作','内部処理'],[
        ['ファイル生成','FATの先頭から必要数の空きを確保して書き込み、次のセクタ番号と末尾を設定する。DCTの先頭から未使用レコードを一つ確保して各要素と先頭セクタを書き込む。'],
        ['ファイル削除','DCTの種別を未使用にし、そのファイルが使っていたセクタのFATを0にする。'],
        ['ディレクトリ生成','DCTの先頭から未使用レコードを一つ確保して各要素を書き込む。'],
        ['ディレクトリ削除','DCTの種別を未使用にし、そのディレクトリに属するすべてのファイルとディレクトリを削除する。']]),
      p('設問1　図2の状態でfile'+remove+'を削除し、セクタ数が'+count+'のfile4をdir2直下に生成した。直後のセクタ1～10のFATとして正しいものを選べ。'),
      p('設問2　あるファイルを別のディレクトリに移動する。教材で補った条件：移動先の直下には、移動するファイルと同名のサブディレクトリがない。同名のファイルは存在する場合もある。'),
      p('移動先の直下に［a］がなければ、［b］に対応するDCTの上位レコードを移動先のディレクトリに変更する。［a］があれば上書きするため、移動先の直下にある［c］を行ってから、［b］の上位レコードを変更する。'),
    ];
    const generated=answerBody(prompt,[{names:['s'],labels:['設問1'],options:options.map(row=>row.join('、')),keys:[correct]},
      {names:['a','b','c'],labels:['設問2 a','設問2 b','設問2 c'],options:names,keys:[4,3,7]}],
      '削除したfile'+remove+'のセクタをすべて0にして先頭から'+count+'個取る。選んだセクタを順につなぎ、末尾を−1とした列が正解になる。移動では同名ファイルがあればそれを削除し、移動元ファイルの上位レコードだけを移動先へ付け替える。');
    options.forEach((row,i)=>{generated.choices[i]=[table('セクタ番号とFAT',numbers,[row.map(String)])];});
    return generated;
  });
