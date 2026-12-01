import { field, p, strings, variableNotes, type GenerationDefinition } from './definition';
import { selectCase } from './legacy-2016-autumn-pm-09-13-support';

// 台数は紙面どおり上から4、3、2、1台。値は1台の稼働率（%）。
const configurations = [[70, 80, 90, 99], [80, 80, 90, 99], [70, 80, 95, 99], [60, 70, 80, 99]] as const;
const deviceCounts = [4, 3, 2, 1];

export const legacy2006SpringAm32Definition: GenerationDefinition = {
  source: '2006h18h-fe-am-32', title: '並列構成のうち稼働率が最大になるもの',
  sourceAnswer: 'イ', reference: [0], version: '3.7.0', fields: [field('各構成をつくる装置の稼働率', 0, 3)],
  notes: variableNotes + ' 四つの構成を4台、3台、2台、単一の順とし、各構成内の装置の稼働状態は互いに独立と明示する。各構成の稼働率を比べて最大のものを答える。',
  build(values) {
    const rates = configurations[selectCase(values, configurations.length)];
    const unavailability = rates.map((pct, i) => ((100 - pct) / 100) ** deviceCounts[i]);
    const options = rates.map((pct, i) => '稼働率' + pct + '％の' + (deviceCounts[i] === 1 ? '単一システム' : '同一システムを' + deviceCounts[i] + '台並列に接続'));
    const correctIndex = unavailability.indexOf(Math.min(...unavailability));
    return { prompt: [
      p('稼働率が最も高いシステム構成はどれか。並列に接続したシステムは、少なくともそのうちのどれか一つが稼働していればよいものとする。'),
      p('教材で補った条件として、各構成内で同じ時点の装置の稼働・停止は相互に独立とする。ここで比較する各装置の稼働率は、選択肢の順に' + rates.join('％、') + '％である。'),
    ], choices: strings(options), correctIndex,
    explanation: '並列全体が停止するのは全台が同時に停止するときである。四つの停止率は順に' +
      unavailability.map(n => Number((100 * n).toFixed(4)) + '％').join('、') +
      'で、停止率が最小となる' + options[correctIndex] + 'の稼働率が最も高い。' };
  },
};

// [符号化kbit/s, 回線kbit/s, ファイル容量を0.1MB単位で表した値]
const audio = [[64, 48, 12], [64, 40, 16], [80, 64, 16], [64, 16, 12]] as const;
export const legacy2006SpringAm52Definition: GenerationDefinition = {
  source: '2006h18h-fe-am-52', title: '連続再生前に蓄えるデータと回線で受信する時間',
  sourceAnswer: 'ア', reference: [0], version: '3.7.0', fields: [field('音声と回線の速度・ファイルサイズ', 0, 3)],
  notes: variableNotes + ' 元の「秒分」の基準を、必要量を回線で取得する秒数と解答前に明記する。再生秒数との違いを説明し、十進接頭語・整数秒の4候補を保つ。',
  build(values) {
    const [playRate, linkRate, tenthsMB] = audio[selectCase(values, audio.length)];
    const size = tenthsMB * 800;
    const playTime = size / playRate, downloadTime = size / linkRate;
    const wait = downloadTime - playTime, buffer = wait * linkRate;
    const choices = [wait, playTime, downloadTime, downloadTime + playTime].sort((a, b) => a - b);
    return { prompt: [
      p('符号化速度' + playRate + 'kビット/秒の音声データ' + (tenthsMB / 10).toFixed(1) + 'Mバイトを、通信速度' + linkRate +
        'kビット/秒でダウンロードしながら途切れずに再生する。再生開始前には最低何秒分のデータをバッファリングする必要があるか。'),
      p('教材で補った条件として、「何秒分」は必要なデータ量をその回線で受信するのにかかる秒数とする。1Mバイトは100万バイト、1kビットは1,000ビットで、再生・通信は一定速度とする。'),
    ], choices: strings(choices.map(String)), correctIndex: choices.indexOf(wait),
    explanation: '全データ' + size.toLocaleString('ja-JP') + 'kビットの取得には' + downloadTime + '秒、再生には' + playTime +
      '秒かかる。取得と再生を同時に終える最短の場合、受信開始から' + wait + '秒後に再生を開始する。蓄積した' +
      buffer.toLocaleString('ja-JP') + 'kビットは回線で' + wait + '秒分、音声の再生時間では' + buffer / playRate + '秒分である。' };
  },
};
