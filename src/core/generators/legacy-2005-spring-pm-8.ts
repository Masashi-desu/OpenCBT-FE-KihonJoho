import { code, p, table } from './definition';
import { bank, draftQuestion } from './legacy-2005-spring-pm-06-09-support';
import { draw } from './legacy-2005-spring-pm-06-09-figures';

const initialDirections=[[1,1],[-1,1],[-1,-1],[1,-1]];
const savePoint=['current = update(current)','current = update(point)','point = update(point)','update(current)','update(point)'];
const runnable=['new Motion(points[i])','new Point(points[i])','new Runnable(points[i])','new SimpleMotion(points[i])','points[i]'];
const arrows=['①','②','③','④'].map(item=>'矢印'+item+'のように進む。');
const pointProgram=[
  'public class Point {','    private int x, y, speed;','    public Point(int x, int y, int speed) {',
  '        this.x = x; this.y = y;','        this.speed = speed;','    }','    public int getX() { return x; }',
  '    public int getY() { return y; }','    public int getSpeed() { return speed; }','}',
].join('\n');
const runProgram=[
  'public abstract class Motion implements Runnable {','    private Point point;','',
  '    public Motion(Point point) {','        this.point = point;','    }','',
  '    public void run() {','        while (true) {','            Space.draw(point);','            try {',
  '                Thread.sleep(40);','            } catch (InterruptedException e) {}',
  '            Point current = point;','            ［a］;','            Space.erase(current);','        }','    }','',
  '    public abstract Point update(Point point);','}',
].join('\n');
function moveProgram(dx:number,dy:number) {
  const coords=(axis:'X'|'Y')=>{
    const t=axis.toLowerCase(), d='direction'+axis, maximum='Space.getMax'+axis+'()';
    return ['        if ('+t+' <= 0) {','            '+t+' = -'+t+';','            '+d+' *= -1;','        }',
      '        '+t+' %= 2 * '+maximum+';','        if ('+t+' >= '+maximum+') {','            '+t+' = 2 * '+maximum+' - '+t+';',
      '            '+d+' *= -1;','        }'];
  };
  return ['public class SimpleMotion extends Motion {','    private int directionX = '+dx+', directionY = '+dy+';','',
    '    public SimpleMotion(Point point) {','        super(point);','    }','',
    '    public Point update(Point point) {','        int speed = point.getSpeed();',
    '        int x = point.getX() + directionX * speed;','        int y = point.getY() + directionY * speed;',
    ...coords('X'),...coords('Y'),'        return new Point(x, y, speed);','    }','',
    '    public static void main(String[] args) {','        Point[] points = {','            new Point( 10, 20, 3),',
    '            new Point( 50, 10, 5),','            new Point(150, 60, 2)','        };',
    '        for (int i = 0; i < points.length; i++) {','            new Thread(［b］).start();','        }','    }','}'].join('\n');
}
export const q8=draftQuestion(8,'長方形の境界で反射する点の並行描画','点の初期の進行方向',
  '設問1 a=ウ／b=エ、設問2=イ',
  'Javaの正のintに収まる各軸の2倍と次の座標を保証する範囲を示し、生成問題では水平・垂直の初期方向を変える。',
  index=>{
    const [dx,dy]=initialDirections[index];
    return {pages:[
      {page:31,blocks:[
        p('問8　次のJavaプログラムの説明及びプログラムを読んで，設問1，2に答えよ。'),
        p('長方形領域内を移動する点を描画する。Pointは位置（x，y）と速さspeedを保持する。速さは正の値で，単位時間にx軸方向・y軸方向の各々に移動する距離を表す。'),
        draw('8-example',0),table('クラスSpaceのクラスメソッド',['宣言','機能'],[
          ['public static int getMaxX()','長方形領域のx座標の最大値（正の値）を返す。'],
          ['public static int getMaxY()','長方形領域のy座標の最大値（正の値）を返す。'],
          ['public static void draw(Point)','引数の点をその座標位置に描画する。'],
          ['public static void erase(Point)','引数の点を消去する。']]),
        p('抽象クラスMotionはコンストラクタに与えられた点から始め，描画，移動，消去をこの順に繰り返す。移動後の座標は抽象メソッドupdateで与える。サブクラスSimpleMotionはupdateとテスト用mainを実装し，長方形内では一定の速さで直線運動し，境界で反射する。'),
        p('mainで生成する3点の初期座標は領域内にあり，点同士の衝突は考えない。'),
        p('教材での編集　各軸の最大座標を1以上1,073,741,823以下に限り，speedはどちらの軸の最大座標以下の正の整数とする。初期点は境界を含む領域内とする。この条件なら軸長の2倍，座標の加減算及び符号反転はJavaのintに収まる。'),
      ]},
      {page:32,blocks:[p('〔プログラム1〕'),code(pointProgram,'java'),p('〔プログラム2〕'),code(runProgram,'java')]},
      {page:33,blocks:[p('〔プログラム3〕'),code(moveProgram(dx,dy),'java')]},
      {page:34,blocks:[
        p('設問1　プログラム中の空欄に入れる正しい答えを選べ。'),
        p('設問2　コンストラクタに与えた点が図の点Pで，speedが1のとき，runを実行した際の点Pの動きはどれか。プログラムの空欄にはすべて正しい答えが入っているものとする。'),
        draw('8-directions',0)],
        banks:[bank('a',savePoint,'ウ','java',1),bank('b',runnable,'エ','java',1),
          bank('s',arrows,dy>0?(dx>0?'イ':'ア'):(dx>0?'エ':'ウ'),undefined,2)]},
    ],explanation:'移動前の点をcurrentに退避し，移動後の点をフィールドpointに保存する。消すのはまだ表示されている移動前の点である。Runnableを実装するMotionの具象サブクラスSimpleMotionを各点用に作り，Threadのコンストラクタに渡す。初期のx方向は'+(dx>0?'右':'左')+'，y方向は'+(dy>0?'上':'下')+'である。'+(dy>0?'上':'下')+'辺に達すると水平成分を保って垂直成分が反転するので，'+arrows[(dy>0?(dx>0?1:0):(dx>0?3:2))]};
  });
