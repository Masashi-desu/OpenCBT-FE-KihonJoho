import { code, p, table } from './definition';
import { autumnLanguageFigure, autumnLanguageQuestion, bank, page } from './legacy-2004-autumn-pm-10-13-support';

const example=[
  {operator:1,call:1,arrival:0,start:0,end:130},
  {operator:2,call:2,arrival:60,start:60,end:160},
  {operator:1,call:3,arrival:120,start:130,end:280},
  {operator:2,call:4,arrival:180,start:180,end:270},
  {operator:2,call:5,arrival:240,start:270,end:380},
  {operator:1,call:6,arrival:300,start:300,end:440},
];
export const phoneTimeline=autumnLanguageFigure(12,'waiting-times','図1　利用者の着信と待ち時間',()=>({
  rows:example,
  alt:'着信は0、60、120、180、240、300秒。1人目は呼出し1・3・6、2人目は2・4・5を担当する。各通話の区間は順に0～130、60～160、130～280、180～270、270～380、300～440秒。3番は10秒、5番は30秒待つ。',
}));
// 最初の条件は原冊子。ほかの条件では利用者が同じ順序で到着しても観測時点や通話時間が異なる。
const scenarios=[
  {duration:[70,90,100,110],interval:30,observe:80,answer:'ウ'},
  {duration:[65,85,100,130],interval:30,observe:63,answer:'エ'},
  {duration:[70,95,100,110],interval:30,observe:5,answer:'イ'},
  {duration:[60,90,65,80],interval:25,observe:200,answer:'ア'},
];
const center=[
  'import java.util.Vector;','public class CallCenter {','    private final Vector waitingList = new Vector();',
  '    private boolean running; // 呼出し生成中はtrue','',
  '    public static void main(String[] args) {','        int op = 2;',
  '        long[] duration = {130, 100, 150, 90, 110, 140};','        long interval = 60;',
  '        new CallCenter(op, duration, interval);','    }','',
  '    public CallCenter(int op, long[] duration, long interval) {','        running = true;',
  '        for (int i = 0; i < op; i++) new Operator().start();','        long nextCallTime = System.currentTimeMillis();',
  '        for (int i = 0; i < duration.length; i++) {','            synchronized (waitingList) {',
  '                waitingList.add(new Call(duration[i]));','                waitingList.notify();','            }',
  '            nextCallTime += interval * 100;','            long sleeping = [a];','            try {',
  '                if (sleeping > 0) Thread.sleep(sleeping);','            } catch (InterruptedException ie) {}','        }',
  '        running = false;','        [b] {','            waitingList.notifyAll();','        }','    }','',
  '    Call answer() {','        synchronized (waitingList) {','            while (waitingList.isEmpty() [c]) {',
  '                try {','                    [d];','                } catch (InterruptedException ie) {}','            }',
  '            if (waitingList.isEmpty()) return null;','            return (Call)waitingList.remove(0);','        }','    }','',
  '    class Operator extends Thread {','        public void run() {','            Call call;','            [e] call.talk();',
  '        }','    }','}',
].join('\n');
const call=[
  'public class Call {','    private final long start, duration;','    public Call(long duration) {',
  '        this.duration = duration;','        start = System.currentTimeMillis();','    }','',
  '    public void talk() {','        long elapsed = System.currentTimeMillis() - start;',
  '        System.out.println([f] + "(s)");','        try {','            Thread.sleep(duration * 100);',
  '        } catch (InterruptedException ie) {}','    }','}',
].join('\n');
export const q12=autumnLanguageQuestion(12,'コールセンタの待ち時間と並行処理',
  '通話時間・呼出し間隔と通話中人数を調べる時刻','abcdef2','ウエイエウアウ',
  '教材では待機が指定時刻に終わり、着信・割当て・呼出し処理に遅延や割込みがない理想時刻を解答前に明示する。FIFO・モニタ・六つのJava空欄と時刻の一欄を保持する。',
  i=>{
    const s=scenarios[i];
    return { pages:[
      page(47,[p('コールセンタのシミュレータのJavaプログラムを読み、設問1、2に答えよ。1件の呼出しは1人のオペレータが受け持ち、空いている人がいれば直ちに応答する。待つ場合は先着順である。利用者にとっての1秒を、プログラムでは0.1秒で模擬する。'),
        p('教材で補った条件：時刻を問う設問では、着信・割当て・処理の時間を0とし、割込み・実行遅延はなく、待機は指定時刻ちょうどに終わる。通話中とは開始時刻を含み終了時刻を除く区間をいう。同時刻の通話終了で空いた人にもその時刻に割り当てる。'),
        p('2人の担当者に60秒間隔で6件の電話が入り、各通話が130、100、150、90、110、140秒続く例を図に示す。'),
        phoneTimeline.block(0)]),
      page(48,[p('CallCenterのコンストラクタはオペレータ数、各通話時間の配列、呼出し間隔を受け取る。mainは例を起動する。answerは割当て可能な呼出しが現れるまで待ち、割当て完了後に残りがなければnullを返す。各Operatorは別スレッドでこの取得・通話を繰り返す。'),
        p('Callは1呼出しを表す。talkが経過時間を秒単位に四捨五入して表示し、指定の通話時間だけその担当者を待機させる。'),
        code('0(s)\n0(s)\n10(s)\n0(s)\n30(s)\n0(s)','text'),p('図2　6件の待ち時間の出力例。(s)は秒を表す。')]),
      page(49,[table('プログラムで用いるVectorの操作',['メソッド','この問題での動作'],[
        ['add(Object obj)','待ち行列の末尾にobjを加える。'],['remove(int index)','0始まりの位置から要素を取り去り、それを返す。後続の要素は一つ前へ進む。'],
        ['isEmpty()','空のときtrue、要素があるときfalseを返す。']]),p('〔プログラム1〕'),code(center,'java')]),
      page(50,[p('〔プログラム2〕'),code(call,'java')]),
      page(51,[p('設問1　空欄a～fに入れる正しい答えを選べ。')],[
        bank(1,'a',['nextCallTime','nextCallTime - duration[i] * 100','nextCallTime - System.currentTimeMillis()','System.currentTimeMillis() - nextCallTime'],'ウ','java'),
        bank(1,'b',['for (int i = 0; i < op; i++)','if (waitingList != null)','synchronized (this)','synchronized (waitingList)'],'エ','java'),
        bank(1,'c',['&& !running','&& running','== !running','|| running'],'イ','java'),
        bank(1,'d',['notify()','wait()','waitingList.notify()','waitingList.wait()'],'エ','java'),
        bank(1,'e',['if ((call = answer()) != null)','if (answer() != null)','while ((call = answer()) != null)','while (answer() != null)'],'ウ','java')]),
      page(52,[p('設問2　次の呼出しでインスタンスを生成したとき、シミュレータの時間で'+s.observe+'秒後（実時間で'+s.observe/10+'秒後）に通話中のオペレータの人数を選べ。'),
        code('new CallCenter(3, new long[]{'+s.duration.join(', ')+'}, '+s.interval+');','java')],
        [bank(1,'f',['(elapsed + 50) / 100','(elapsed + 500) / 100','(elapsed - 50) / 100','(elapsed - 500) / 100'],'ア','java'),
          {...bank(2,'2',['0','1','2','3'],s.answer),ownLabel:'設問2の解答群'}]),
    ],explanation:'次の絶対時刻から現在時刻を引いた残りだけ待つ。待ち行列のモニタを取得して通知し、空かつ呼出し生成中の間は同じ対象でwaitする。Operatorは取得したCallを保持してnullまで循環する。経過時間に50を足して100で整数除算すると模擬秒の四捨五入になる。設問2では各呼出しを先着順に空き担当者へ割り当て、開始≦'+s.observe+'＜終了の区間を数えると'+('アイウエ'.indexOf(s.answer))+'人となる。'};
  });
