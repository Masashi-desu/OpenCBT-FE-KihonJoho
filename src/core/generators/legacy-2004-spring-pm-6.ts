import { code, figure, p, table } from './definition';
import { answers, asCode, define, single } from './legacy-2004-spring-pm-01-05-shared';
import { circleSchematic } from './legacy-2004-spring-pm-6-figures';

const inputs = [
  [[10, 50], [50, 10], [50, 100], [100, 50]],
  [[10, 20], [50, 20], [31, 25]],
  [[44, 42], [40, 40], [48, 40], [44, 40], [43, 41]],
  [[10, 10], [30, 30], [20, 20]],
] as const;

const coordinateOptions = asCode([
  '*cx', '*cy', 'dist', 'distance( pt_x[0], pt_y[0], *cx, *cy )',
  'distance( pt_x[0], pt_y[0], xsv, ysv )', 'maxdist', 'pt_x[0]', 'pt_y[0]',
], 'c');
const convergenceOptions = asCode([
  'distance( pt_x[k], pt_y[k], *cx, *cy )',
  'distance( pt_x[k], pt_y[k], xsv, ysv )',
  'distance( xsv, ysv, *cx, *cy )', 'maxdist', 'maxdist - dist',
], 'c');

export const spring2004Pm6 = define(6, 'Cで点集合を含む最小円の中心と半径を求める', 'アイウカ',
  'mainで使用する点列と座標の更新順',
  '教材編集版。原資料の点列を含む4組を入力とし、この4組に対して精度を確かめる。各版では点列と座標の更新順を設定する。',
  '原資料p.26〜29の図、空欄a〜d、二つの解答群、最遠点との距離の比較、移動と停止時の復元を保持する。' +
  '一般の点列で10の−8乗の精度は保証されない。出題範囲を解答前に明示し、全入力で独立な幾何学解と印字値を検算する。',
  index => {
    const points = inputs[index];
    const yFirst = index % 2 === 1;
    const axes = yFirst ? ['y','x'] : ['x','y'];
    const updates = axes.map((axis, slot) =>
      '            *c' + axis + ' += (pt_' + axis + '[k] - [' + (slot === 0 ? 'a' : 'b') + ']) * mvrate;').join('\n');
    const array = (dimension: 0 | 1) => points.map(point => point[dimension].toFixed(1)).join(', ') + ', EOD';
    return {
      prompt: [
        p('問6　次のCプログラムの説明及びプログラムを読んで，設問に答えよ。'),
        p('当時の試験では問6〜問9から1問を選択する。2問以上を選んだ場合には，冊子で先にある1問を採点する。'),
        p('平面上のn個（3≦n≦20）の点を全て含む円のうち，半径が最小のものを求める。座標はいずれも正で10,000以下とする。'),
        figure(circleSchematic.profile, [0], '図　四つの点を含む円の例（模式図）', circleSchematic.alt([0])),
        p('この教材では入力を次の4組に限る。各行が一つの点列で，左から配列に格納する。これらの入力について，中心の各座標と半径を絶対誤差10の−8乗以内で求める。演算にはIEEE 754の倍精度を用いる。'),
        table('使用する点列', ['組', '点の座標（x, y）'], inputs.map((row,i) =>
          [String(i+1), row.map(([x,y]) => '('+x+', '+y+')').join('，')])),
        p('仮中心点を原点（0.0，0.0）に置き，移動係数を0.5とする。仮中心点から最も遠い点に向かい，その点までの距離に移動係数を掛けた距離だけ移動する。移動を100回繰り返すごとに移動係数を半分にして続ける。'),
        p('各回の移動距離が10の−9乗以下になったときは，移動前の仮中心点を円の中心とみなし，処理を終える。'),
        p('関数solvcircleの引数pt_xとpt_yは各点のx座標とy座標を同じ順に格納した配列で，どちらの終端にも−1.0を置く。cx，cy，rは，それぞれ求めた中心のx座標，y座標，半径を格納する変数へのポインタである。'),
        p('関数distanceは引数(x1, y1)と(x2, y2)が示す2点間の距離を返す。次のmainは組'+(index+1)+'を使った例である。'),
        code(`#include <stdio.h>
#include <math.h>

#define CONVRGV 1.0e-9
#define EOD     (-1.0)
#define LOOPMAX 100
#define ON      1
#define OFF     0

void solvcircle(double[], double[], double *, double *, double *);
double distance(double, double, double, double);

int main(void)
{
    double pos_x[] = { ${array(0)} };
    double pos_y[] = { ${array(1)} };
    double x, y, r;

    solvcircle(pos_x, pos_y, &x, &y, &r);
    printf("円の中心座標 ( %12.8f , %12.8f ) 半径 = %12.8f\\n", x, y, r);
    return 0;
}`, 'c'),
        code(`void solvcircle(double pt_x[], double pt_y[],
                double *cx, double *cy, double *r)
{
    double mvrate=0.5, maxdist, dist;
    double xsv=0.0, ysv=0.0;
    int k, i, t, cvgflg;

    *cx = *cy = 0.0;  /* 仮中心点の初期座標 */
    cvgflg = OFF;
    while (cvgflg == OFF) {
        for (t=0; t < LOOPMAX; t++) {
            maxdist = 0.0;
            for (i=0; pt_x[i] != EOD; i++) {
                dist = distance(*cx, *cy, pt_x[i], pt_y[i]);
                if (dist > maxdist) {
                    maxdist = dist;
                    k = i;
                }
            }
${updates}
            if ([c] <= CONVRGV) {
                *cx = xsv;
                *cy = ysv;
                cvgflg = ON;
                break;
            }
            xsv = *cx;
            ysv = *cy;
        }
        mvrate /= 2.0;
    }
    *r = [d];
}

double distance(double x1, double y1, double x2, double y2)
{
    return sqrt((x2-x1)*(x2-x1) + (y2-y1)*(y2-y1));
}`, 'c'),
        p('設問　プログラム中の［a］〜［d］に入れる正しい答えを，解答群の中から選べ。'),
      ],
      ...answers([coordinateOptions, convergenceOptions], [
        single('a', 'a', 0, yFirst ? 1 : 0), single('b', 'b', 0, yFirst ? 0 : 1),
        single('c', 'c', 1, 2), single('d', 'd', 0, 5),
      ]),
      explanation: '組'+(index+1)+'の例では，'+(yFirst?'y，x':'x，y')+'の順に座標を更新する。' +
        '各成分で最遠点の座標からその軸の移動前の座標を引き，移動係数を掛けて足す。' +
        '停止判定に使うのは，保存した位置（xsv，ysv）と移動後の位置との距離である。' +
        '停止時には前の位置を中心に戻す。maxdistはその位置から全点を調べた最大距離なので半径になる。distに残るのは最後に調べた1点までの距離である。',
    };
  });
