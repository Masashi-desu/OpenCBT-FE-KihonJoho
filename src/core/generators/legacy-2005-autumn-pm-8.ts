import { code, p, table } from './definition';
import { bank, draftQuestion, type Page } from './legacy-2005-autumn-pm-06-09-support';

const scenarios = [
  { input: 'Hello java world. Java is wonderful.', reverse: false,
    displayOrder: ['java', 'hello', 'wonderful', 'world', 'is'] },
  { input: 'I saw Iris. IRIS is in IT.', reverse: true,
    displayOrder: ['i', 'saw', 'iris', 'is', 'in', 'it'] },
  { input: 'A Bee, a Bird. Bees buzz.', reverse: false,
    displayOrder: ['a', 'bee', 'bird', 'bees', 'buzz'] },
  { input: 'Zoom in, ZOOM out. I zoom.', reverse: true,
    displayOrder: ['zoom', 'in', 'out', 'i'] },
];

function outputExample(input: string, order: string[]) {
  const words = new Map<string, number>();
  const letters = new Map<string, number>();
  for (const token of input.toLowerCase().split(/[ ,.]+/).filter(Boolean)) {
    words.set(token, 1 + (words.get(token) ?? 0));
    letters.set(token[0], 1 + (letters.get(token[0]) ?? 0));
  }
  return ['wordCountTable:', ...order.map(word => word + '(' + words.get(word) + ')'), '',
    'firstLetterCountTable:', ...[...letters.keys()].sort().map(letter => letter + '(' + letters.get(letter) + ')')].join('\n');
}

const wordTable = `import java.util.StringTokenizer;

public class WordTable {
    private ［a］ counter;
    public WordTable(［a］ counter) {
        this.counter = counter;
    }
    public void put(String line) {
        StringTokenizer st = new StringTokenizer(line, " ,.");
        while (st.hasMoreTokens())
            counter.put(st.nextToken().toLowerCase(java.util.Locale.ENGLISH));
    }
    public String toString() {
        return counter.toString();
    }
}`;
const counter = `public interface Counter {
    void put(String str);
}`;
const wordCounter = String.raw`import java.util.Map;
import java.util.HashMap;
import java.util.Iterator;

public class WordCounter ［b］ {
    private Map freq = new HashMap();
    public void put(String str) {
        int count = ［c］;
        if (freq.containsKey(str))
            count += ((Integer) freq.get(str)).intValue();
        freq.put(str, new Integer(count));
    }
    public String toString() {
        StringBuffer buf = new StringBuffer();
        for (Iterator it = freq.keySet().iterator();
             it.hasNext(); ) {
            String word = (String) it.next();
            buf.append(word + "(" + freq.get(word) + ")\n");
        }
        return buf.toString();
    }
}`;

function firstLetterCounter(reverse: boolean) {
  const loop = reverse ? 'int i = flFreq.length - 1; i >= 0; i--' : 'int i = 0; i < flFreq.length; i++';
  const letter = reverse ? "'z' - i" : "'a' + i";
  return String.raw`public class FirstLetterCounter ［b］ {
    private int[] flFreq = new int[26];
    public void put(String str) {
        ［d］++;
    }
    public String toString() {
        StringBuffer buf = new StringBuffer();
        for (${loop}) {
            if (flFreq[i] != 0)
                buf.append((char) (${letter})
                           + "(" + flFreq[i] + ")\n");
        }
        return buf.toString();
    }
}`;
}

function main(input: string) {
  return String.raw`public class Test {
    public static void main(String[] args) {
        String text = "${input}";
        WordTable wordCountTable =
                new WordTable(new WordCounter());
        WordTable firstLetterCountTable =
                new WordTable(new FirstLetterCounter());
        wordCountTable.put(text);
        firstLetterCountTable.put(text);
        System.out.println("wordCountTable:\n" +
                           wordCountTable);
        System.out.println("firstLetterCountTable:\n" +
                           firstLetterCountTable);
    }
}`;
}

export const q8 = draftQuestion(8, 'Java：英文の単語と頭文字の出現回数',
  '英文と頭文字を格納する配列の順序', 'a=ア b=エ c=ウ d=オ',
  '英字の大小変換に英語ロケールを使う教材編集版。英単語の反復・区切り・文頭の大文字及び頭文字の配列順を変える。' +
  '文字の格納順と取り出す方向を同時に変え、学習者が入力から頭文字の添字を求める。単語の列挙順には意味をもたせない。',
  index => {
    const { input, reverse, displayOrder } = scenarios[index];
    const options = ["flFreq['a' + str.charAt(0)]", "flFreq['a' + str.charAt(1)]",
      'flFreq[str.charAt(0)]', 'flFreq[str.charAt(1)]', "flFreq[str.charAt(0) - 'a']",
      reverse ? "flFreq['z' - str.charAt(0)]" : "flFreq[str.charAt(1) - 'a']"];
    const pages: Page[] = [
      { page: 32, blocks: [
        p('問8　次のJavaプログラムの説明及びプログラムを読んで，設問に答えよ。'),
        p('〔プログラムの説明〕英文のテキストを処理し，単語の出現回数を数えるプログラムの一部である。テキストは，単語，空白，コンマ及びピリオドで構成され，単語はアルファベットだけで構成される。単語中の大文字はすべて小文字に変換して取り扱う。さらに，単語の出現回数だけでなく，アルファベットの各文字が単語の先頭に現れた回数を数えられるようにする。'),
        p('教材での編集　この英文のアルファベットはAからZ，aからzの26字とする。原冊子p.34の引数なしの小文字化は環境の既定言語を用いる。この教材では，実行環境にかかわらず英語の規則で変換するように引数を補った。'),
        p('（1）WordTableは，与えられた文字列から単語を切り出し，出現回数を数えるクラスである。実際に単語を数える処理は，コンストラクタで指定する別のオブジェクトで行う。'),
        p('（2）Counterは，単語を数える処理のインタフェースである。'),
        p('（3）WordCounterは，単語の出現回数を数えるクラスである。'),
        p('（4）FirstLetterCounterは，アルファベットの各文字が単語の先頭に現れた回数を数えるクラスである。'),
        p('（5）Testは，テスト用のメインプログラムである。実行例を図に示す。単語の表示順はHashMapの列挙順によって変わる。'),
        p('図　クラスTestの実行例'), code(outputExample(input, displayOrder), 'text'),
      ] },
      { page: 33, blocks: [
        p('StringTokenizerは，指定した区切り文字に従い文字列をトークンに分ける。Mapはキーと値の対応を管理するインタフェースで，HashMapはその実装である。Iteratorは要素を順に取り出す。'),
        table('用いるクラスとインタフェースの操作', ['所属', 'メソッド', '動作'], [
          ['StringTokenizer', 'public boolean hasMoreTokens()', '次に取得できるトークンがあるときtrueを返す。'],
          ['StringTokenizer', 'public String nextToken()', '次のトークンを返す。'],
          ['Map', 'public Object get(Object key)', 'キーに対応する値を返す。'],
          ['Map', 'public Object put(Object key, Object value)', 'キーと値を関連付ける。'],
          ['Map', 'public boolean containsKey(Object key)', 'キーに対する登録の有無を返す。'],
          ['Map', 'public Set keySet()', '登録されたキーの集合を返す。'],
          ['Iterator', 'public boolean hasNext()', '次の要素の有無を返す。'],
          ['Iterator', 'public Object next()', '次の要素を返す。'],
        ]),
      ] },
      { page: 34, blocks: [p('〔プログラム1〕'), code(wordTable, 'java'), p('〔プログラム2〕'), code(counter, 'java'),
        p('〔プログラム3〕'), code(wordCounter, 'java')] },
      { page: 35, blocks: [p('〔プログラム4〕'), code(firstLetterCounter(reverse), 'java'),
        p('〔プログラム5〕'), code(main(input), 'java')] },
      { page: 36, blocks: [p('設問　プログラム中の［　］に入れる正しい答えを，解答群の中から選べ。')],
        banks: [
          bank('a', ['Counter', 'FirstLetterCounter', 'Object', 'WordCounter', 'WordTable'], 'ア', 'java'),
          bank('b', ['extends Counter', 'extends Object', 'extends WordTable', 'implements Counter', 'implements Object', 'implements WordTable'], 'エ', 'java'),
          bank('c', ['-1', '0', '1', '((Integer) freq.get(str)).intValue()', 'str.length()'], 'ウ', 'java'),
          bank('d', options, reverse ? 'カ' : 'オ', 'java'),
        ] },
    ];
    const explainIndex = reverse ? '配列はzを0に格納し，添字を下げながら表示する。' : '配列はaを0とし，添字を上げながら表示する。';
    return { pages, explanation: 'aは二つのカウンタを同じ引数に受け取りputを呼ぶため，共通のCounter型とする。bは両クラスがそのインタフェースを実装する宣言である。' +
      'cは今回読んだ1回を数える初期値1。既に同じ単語があれば累積値を加える。dでは単語の先頭の文字をcharAt(0)で得る。' +
      explainIndex + 'したがって ' + options[reverse ? 5 : 4] + ' を1増やす。' };
  });
