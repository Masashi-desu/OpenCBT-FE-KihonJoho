import { figure, p, strings, table } from './definition';
import { answers, define, single } from './legacy-2004-spring-pm-01-05-shared';
import { recoveryCases, transactionFigure } from './legacy-2004-spring-pm-2-model';

const labels = ['A', 'B', 'C', 'D', 'E'];
function imageTable(caption: string, image: readonly number[]) {
  return table(caption, ['項目', '値'], image.map((value, i) => [labels[i], value.toLocaleString('ja-JP')]));
}

export const spring2004Pm2 = define(2, 'データベースの障害回復機能', 'ウエアア', '取引の金額と更新時点',
  '原図を時系列で再作図し，TR3の各更新とチェックポイントの前後関係を教材の条件として示した。初期値・増減値・更新時点を図表と解答群へ連動する。',
  '障害直後にログを逆順に読みチェックポイントまで戻した像，終了済み取引の更新後ログを適用した像，未完了取引の再処理を別々に照合する。',
  index => {
    const { initial, changes: [a1, b2, c2, a3, d3, e4], beforeCheckpoint } = recoveryCases[index];
    const [a,b,c,d,e] = initial;
    const first = [a+a1,b,c,d,e];
    const firstAndThirdA = [a+a1-a3,b,c,d,e];
    const committed = [a+a1-a3,b,c,d+d3,e-e4];
    const banks = [
      strings(['TR1，TR2，TR3，TR4', 'TR2', 'TR2，TR3，TR4', 'TR3，TR4']),
      [firstAndThirdA, committed, initial, first].map(values => [imageTable('項目ごとの値', values)]),
      [committed, [committed[0],b+b2,c+c2,d+d3,e-e4], first, [a+a1,b,c,d+d3,e]].map(values => [imageTable('項目ごとの値', values)]),
      strings(['TR2','TR2，TR3','TR2，TR3，TR4','TR4']),
    ];
    return {
      prompt: [
        p('問2　データベースの障害回復機能に関する次の記述を読んで，設問1〜4に答えよ。'),
        p('あるデータベースシステムでは定期的にバックアップを取り，更新前と更新後の値をログに記録する。システム障害からのウォームスタートには，ロールバック，ロールフォワード及び必要なトランザクションの再処理を用いる。'),
        p('チェックポイントでは，そこまでの更新前・更新後ログの書出しとデータベースへの書出しが一致する。ここでのロールバックでは，更新前ログを使って直前のチェックポイントの時点に戻す。'),
        imageTable('表　システム運用開始時の値', initial),
        figure(transactionFigure.profile, [index], '図　データベースシステムの運用状況', transactionFigure.alt([index])),
        p('図では各線が取引の実行区間，▲がコミットを示す。A＋' + a1 + 'は，その時点のAに' + a1 + 'を加えることを表す。'),
        p('教材で補った条件として，TR3がAから' + a3 + 'を引く更新はチェックポイントの' + (beforeCheckpoint ? '前' : '後') + 'に，Dに' + d3 + 'を加える更新はチェックポイント後に行ったものとする。記録されたすべてのログを正しく読み取れる。'),
        p('設問1　システム障害が発生した時点で，障害復旧の対象になるトランザクションを選べ。'),
        p('設問2　ウォームスタートでロールバックが完了した時点のA〜Eの値を選べ。'),
        p('設問3　ロールフォワードが終わった時点のA〜Eの値を選べ。'),
        p('設問4　ロールバックとロールフォワードを組み合わせ，できる限り再処理を省く。ウォームスタート時，再処理しなければならないトランザクションを選べ。'),
      ],
      ...answers(banks, [single('1','設問1',0,2),single('2','設問2',1,beforeCheckpoint ? 0 : 3),
        single('3','設問3',2,0),single('4','設問4',3,0)]),
      explanation: 'TR1はチェックポイント前に完了した。TR3はその時点で実行中，TR2とTR4はその後に開始したので，復旧の対象はTR2・TR3・TR4である。' +
        'ロールバックの終了時にはTR1の更新' + (beforeCheckpoint ? 'とTR3のAの更新が残り' : 'だけが残り') +
        '，A〜Eは順に' + (beforeCheckpoint ? firstAndThirdA : first).join('，') + 'となる。' +
        'TR3とTR4は障害前にコミットしたので，チェックポイント後の更新を更新後ログから反映すると' + committed.join('，') +
        'となる。TR2は障害時にコミットしていないため，再処理の対象となる。',
    };
  });
