import { code, p, table } from './definition';
import { bank, draftQuestion } from './legacy-2006-autumn-pm-06-09-support';

export const apiTitle = 'Java APIの参考資料（UniqueMap・独立編集）';
const examples = [
  ['乗客', '座席', '着席'], ['利用者', 'ロッカー', '貸与'],
  ['社員', '入館証', '発行'], ['自転車', '駐輪区画', '割当て'],
] as const;

function listing(validityTest: boolean) {
  return `import java.util.Map;
import java.util.HashMap;

public class UniqueMap<K, V> {     // Kはキーのクラス，Vは値のクラス。
    // キーと値を対応させて記憶する。
    private Map<K, V> map = new HashMap<K, V>();
    // 値からキーを取り出せるようにする。
    private Map<V, K> reverse = new HashMap<V, K>();

    public V put(K key, V value) {
        if (${validityTest ? '!(［a］)' : '［a］'})
            throw new NullPointerException();
        if (value.equals(map.get(key)))
            return map.get(key);
        if (reverse.containsKey(value))
            throw new IllegalArgumentException();
        reverse.remove(map.get(key));
        reverse.put(［b］);
        return map.put(key, value);
    }

    public V get(K key) {
        return map.get(key);
    }

    public V remove(K key) {
        V value = map.remove(key);
        reverse.remove(value);
        return value;
    }

    private void requirePresent(Object item) {
        if (item == null)
            throw new NullPointerException();
    }

    public void putForce(K key, V value) {
        requirePresent(key);
        requirePresent(value);
        // valueがほかのキーと対応付けられていれば，その対応付けを削除する。
        // valueに対応するキーの存否はチェックする必要がない。
        map.remove(［c］);
        ［d］(key, value);
    }
}`;
}

export const q8 = draftQuestion(8,'Java：キーと値の1対1対応','対応付けの対象と例外条件の評価','アウエイ',
  '同じ対応の再登録と強制登録の例外発生時の状態を明示した。対象と例外を投げる条件式の評価方向を変える。',(i) => {
    const [key, value, action] = examples[i], validityTest = i === 1 || i === 3;
    return {
      pages: [
        { page:28, blocks:[
          p('次のJavaプログラムの説明及びプログラムを読んで，設問に答えよ。JavaのAPIは付属の参考資料を参照すること。'),
          p('教材編集版。原冊子p.29の空欄外のプログラムに、同じキーと等しい値を再登録した場合の処理と、強制登録で対応を変更する前のnull検査を追加した。キーと値の等しさはequalsによる。登録中は等しさとハッシュ値が変化しないものとする。'),
          p('〔プログラムの説明〕'),
          p('クラスUniqueMapは，キーと値を1対1に対応付けて保持する。例えば，'+key+'（キー）と'+value+'（値）との間に'+action+'という関連があるとき，一つの'+value+'に対応する'+key+'は多くても一つであり，一つの'+key+'に対応する'+value+'も多くても一つとする。'),
          p('クラスUniqueMapはこのような2種類のオブジェクトを，一方をキー，他方を値として1対1に対応させるクラスであり，次のメソッドをもつ。'),
          code('public V put(K key, V value)','java'),
          p('キーと値を登録する。どちらかがnullならNullPointerExceptionを投げる。値が既にほかのキーに対応していればIllegalArgumentExceptionを投げる。キーが以前に保持した値を返し，未登録ならnullを返す。同じキーに等しい値を再登録したときは対応を保って従来の値を返す。それ以外ではキーの値を置き換える。登録中にこれらの例外を投げた場合は，対応は変化しない。'),
          code('public V get(K key)','java'),
          p('キーに対応する値を返す。対応がなければnullを返す。'),
          code('public V remove(K key)','java'),
          p('キーと値の対応付けを削除し，対応していた値を返す。対応がなければnullを返す。'),
          code('public void putForce(K key, V value)','java'),
          p('キーと値を1対1に対応付けて登録する。値が既にほかのキーと対応付けられていれば，その対応を削除した上で登録する。戻り値はない。その他の仕様はputと同じである。'),
        ] },
        { page:29, blocks:[p('〔プログラム〕'),code(listing(validityTest),'java')] },
        { page:30, blocks:[p('設問　プログラム中の［　］に入れる正しい答えを，解答群の中から選べ。')], banks:[
          bank('a',['key == null || value == null','key == null && value == null','key != null || value != null','key != null && value != null'],validityTest?'エ':'ア','java'),
          bank('b',['key, key','key, value','value, key','value, value'],'ウ','java'),
          bank('c',['key','reverse.get(value)','reverse.put(value, key)','reverse.remove(value)'],'エ','java'),
          bank('d',['map.put','put','putForce','reverse.put'],'イ','java'),
        ] },
      ],
      contexts:[{ title:apiTitle, presentation:'text', blocks:[
        p('HashMapは、キーから値を検索する。比較にはキーのequalsとhashCodeを使用する。ここでUniqueMapは外部からのnullの登録を禁止する。'),
        table('必要なMapの操作',['操作','対応の変化と返す値'],[
          ['get(k) / containsKey(k)','キーkに対応する値を返す（未登録ならnull）。containsKeyは登録の有無を返す。'],
          ['put(k, v)','キーkに値vを登録し、以前の値を返す。初回の登録ではnullを返す。'],
          ['remove(k)','キーkの対応を削除し、元の値を返す。登録されていないキーではnullを返す。'],
        ]),
      ] }],
      explanation:(validityTest?'aは両方が非nullの条件。外側の否定で片方でもnullなら例外になる。':'aはいずれかがnullなら真になる論理和。')
        +' bでは逆方向の辞書に値をキー、元のキーを値として記憶する。cで既存の値について逆引きの対応を消し、得た旧キーで順方向も消す。getだけでは旧対応が逆引きに残る。dは両方の辞書を更新するput。map.putだけでは逆引きが欠け、putForce自体を呼ぶと停止しない。先にnullを検査するので、例外時には既存の対応が残る。',
    };
  });
