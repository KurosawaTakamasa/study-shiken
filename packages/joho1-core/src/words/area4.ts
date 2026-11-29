/*
  ================================================================
  用語のデータ：分野 (4) 情報通信ネットワークとデータの活用
  ================================================================
  形の説明は src/word-types.ts。並びは、主な論点（topics の先頭）の重要度の順（src/topics.ts の並び）。
  意味は公的な資料で中身を確かめ、文は写さずに自分の言葉で書いています（出典は各用語の sources）。
  分野は、主な論点の分野（src/topics.ts の area）で分けています。

  ■ 判断したこと（2026-11-29）
    - 教員研修用教材の第4章は、統計とデータベースの説明はくわしい一方、ネットワーク（DNS・パケットなど）と
      暗号（公開鍵暗号・デジタル署名）、パリティビット・チェックディジットの説明がほとんどありません。
      そこで、総務省「国民のためのサイバーセキュリティサイト」（用語集など）・総務省統計局「なるほど統計学園」の
      統計用語辞典・IPA の教材・総務省の資料を WebFetch で読んで確かめ、その URL を出典にしています。
    - 資料で意味を確かめられなかった用語（主キー・帯グラフ・折れ線グラフ・TCP の再送のしくみ など）は入れていません。
    - 例の数値はすべて架空で、計算はこのファイルを書くときに確かめました。
*/

import { SRC, WORDS_CHECKED, type Word, type WordSource } from "../word-types";

/*
  このファイルだけで使う出典（SRC にない、総務省・統計局・IPA のページ）。
  ほかの分野のファイルと共通にするほど使われていないため、ここに置きます。
*/
const KOKUMIN = "総務省「国民のためのサイバーセキュリティサイト」";
const NARUHODO = "総務省統計局「なるほど統計学園」13 統計用語辞典";

/** このファイルで使う出典（確認日つき） */
const SRC4 = {
  /** インターネットの仕組み（IP アドレス・ドメイン名・DNS・ルータ・プロトコル） */
  soumuNet: { title: `${KOKUMIN} インターネットの仕組み`, url: "https://www.soumu.go.jp/main_sosiki/cybersecurity/kokumin/basic/service/01/", checked: WORDS_CHECKED },
  /** 用語集（英字）：IP アドレス・IPv4・IPv6・DNS・TCP/IP・LAN */
  soumuGlossaryEn: { title: `${KOKUMIN} 用語集（英字）`, url: "https://www.soumu.go.jp/main_sosiki/cybersecurity/kokumin/glossary/en/", checked: WORDS_CHECKED },
  /** 用語集（か行）：公開鍵暗号方式・共通鍵暗号方式 */
  soumuGlossaryKa: { title: `${KOKUMIN} 用語集（か行）`, url: "https://www.soumu.go.jp/main_sosiki/cybersecurity/kokumin/glossary/ja_02/", checked: WORDS_CHECKED },
  /** 用語集（た行）：電子署名 */
  soumuGlossaryTa: { title: `${KOKUMIN} 用語集（た行）`, url: "https://www.soumu.go.jp/main_sosiki/cybersecurity/kokumin/glossary/ja_04/", checked: WORDS_CHECKED },
  /** 用語集（は行）：パケット・プロトコル・秘密鍵・復号 */
  soumuGlossaryHa: { title: `${KOKUMIN} 用語集（は行）`, url: "https://www.soumu.go.jp/main_sosiki/cybersecurity/kokumin/glossary/ja_06/", checked: WORDS_CHECKED },
  /** IPv6 の普及促進（IPv4 アドレスが約43億個で足りなくなったこと） */
  soumuIpv6: { title: "総務省「IPv6の普及促進」", url: "https://www.soumu.go.jp/menu_seisaku/ictseisaku/ipv6/index.html", checked: WORDS_CHECKED },
  /** 用語の定義の表に「パリティ」がある */
  soumuVote: { title: "総務省選挙部「電子投票システムに関する技術的条件及び解説（令和6年6月 第三次改定版）」", url: "https://www.soumu.go.jp/main_content/000677452.pdf", checked: WORDS_CHECKED },
  /** データ収集の工夫として「チェックディジット」がある */
  ipaData: { title: "IPA「Data Spaces Academy デジタルスキル標準 データを扱う」", url: "https://www.ipa.go.jp/digital/data/tbl5kb0000009rfb-att/data_literacy_guidebook_lesson_2-3.pdf", checked: WORDS_CHECKED },
  /** 統計用語辞典（あ行）：移動平均 */
  statA: { title: `${NARUHODO}（あ行）`, url: "https://www.stat.go.jp/naruhodo/13_yougo/a-gyo.html", checked: WORDS_CHECKED },
  /** 統計用語辞典（さ行）：最頻値・散布図・四分位数・相関・相関係数 */
  statSa: { title: `${NARUHODO}（さ行）`, url: "https://www.stat.go.jp/naruhodo/13_yougo/sa-gyo.html", checked: WORDS_CHECKED },
  /** 統計用語辞典（た行）：度数・中央値・代表値 */
  statTa: { title: `${NARUHODO}（た行）`, url: "https://www.stat.go.jp/naruhodo/13_yougo/ta-gyo.html", checked: WORDS_CHECKED },
  /** 統計用語辞典（は行）：箱ひげ図・外れ値・ヒストグラム・標準偏差・分散・平均値 */
  statHa: { title: `${NARUHODO}（は行）`, url: "https://www.stat.go.jp/naruhodo/13_yougo/ha-gyo.html", checked: WORDS_CHECKED },
  /** 散布図（相関関係と因果関係のちがい） */
  statSanpu: { title: "総務省統計局「なるほど統計学園」9 グラフの作り方（上級編）散布図", url: "https://www.stat.go.jp/naruhodo/9_graph/jyokyu/sanpu.html", checked: WORDS_CHECKED },
} as const satisfies Record<string, WordSource>;

/** 分野 (4) の用語 */
export const WORDS_AREA4: Word[] = [
  // ---------- A02 箱ひげ図と四分位数 ----------
  {
    slug: "box-plot",
    term: "箱ひげ図",
    reading: "はこひげず",
    en: "Box plot",
    meaning: "最小値・第1四分位数・中央値・第3四分位数・最大値を，長方形とその両側に伸びる線で表したグラフ。データの散らばりを比べやすい。",
    topics: ["A02", "A07"],
    example: "3クラスの小テストの点をクラスごとに並べてかくと，どのクラスの点が広く散らばっているかが一目で比べられる。",
    confusables: ["histogram", "quartile", "scatter-plot"],
    pitfall: "箱の中の線は中央値で，平均値ではない。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }, SRC4.statHa],
  },
  {
    slug: "quartile",
    term: "四分位数",
    reading: "しぶんいすう",
    en: "Quartile",
    meaning: "データを小さい順に並べて個数を4等分したときの3つの区切りの値。小さいほうから第1・第2・第3と呼び，第2は中央値と同じ。",
    topics: ["A02"],
    example: "2，4，5，7，8，10，12，13，15，18 の10個では，前半5個の真ん中の5が第1，全体の中央の9が第2，後半5個の真ん中の13が第3になる。",
    confusables: ["median", "interquartile-range", "first-quartile"],
    pitfall: "データが平均値を中心に4等分されるのではなく，個数で4等分される。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }, SRC4.statSa],
  },
  {
    slug: "first-quartile",
    term: "第1四分位数",
    reading: "だいいちしぶんいすう",
    en: "First quartile (Q1)",
    meaning: "データを小さい順に並べたとき，下から4分の1の位置にくる値。中央値より小さい側の半分のデータの真ん中にあたる。",
    topics: ["A02"],
    example: "通学時間 5，8，10，12，15，18，20，25，40 分の9人では，中央値15より下の4人（5，8，10，12）の真ん中なので (8＋10)÷2＝9 分。",
    confusables: ["median", "quartile", "interquartile-range"],
    pitfall: "箱ひげ図では箱の下（左）の端にあたり，ひげの端（最小値）とは別の値。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }, SRC4.statSa],
  },
  {
    slug: "interquartile-range",
    term: "四分位範囲",
    reading: "しぶんいはんい",
    en: "Interquartile range (IQR)",
    meaning: "第3四分位数から第1四分位数を引いた値。真ん中に集まった約半分のデータがどれだけの幅に散らばっているかを表し，箱ひげ図の箱の長さになる。",
    topics: ["A02", "A07"],
    example: "第1四分位数が9分，第3四分位数が22.5分なら，22.5−9＝13.5分になる。",
    confusables: ["quartile", "variance", "standard-deviation"],
    pitfall: "最大値−最小値（範囲）とはちがい，極端に大きい・小さい値の影響を受けにくい。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }],
  },

  // ---------- A01 散布図と相関係数 ----------
  {
    slug: "scatter-plot",
    term: "散布図",
    reading: "さんぷず",
    en: "Scatter plot",
    meaning: "2つの量の組を，一方を横軸，もう一方を縦軸にとって平面上の点で表したグラフ。2つの量に関係があるかを見るのに使う。",
    topics: ["A01", "A05"],
    example: "クラス全員の身長を横軸，体重を縦軸にとって1人を1つの点で打つと，右上がりに点が並ぶ様子が見える。",
    confusables: ["histogram", "box-plot", "scatter-plot-matrix"],
    sources: [{ ...SRC.mextCh4, page: "p.186" }, SRC4.statSa],
  },
  {
    slug: "correlation-coefficient",
    term: "相関係数",
    reading: "そうかんけいすう",
    en: "Correlation coefficient",
    meaning: "2つの量の直線的な関係の向きと強さを表す−1から1までの数。1に近いほど右上がり，−1に近いほど右下がりに点が直線に近く並ぶ。",
    topics: ["A01", "A13"],
    example: "勉強時間と点数で 0.85 なら強い正の相関，通学時間と点数で −0.05 ならほとんど相関がないと読む。",
    confusables: ["positive-correlation", "negative-correlation", "regression-line"],
    pitfall: "0に近くても，曲線のような関係がかくれていることがある。",
    sources: [{ ...SRC.mextCh4, page: "p.186" }, SRC4.statSa],
  },
  {
    slug: "positive-correlation",
    term: "正の相関",
    reading: "せいのそうかん",
    en: "Positive correlation",
    meaning: "一方の量が増えると，もう一方の量も直線的に増える傾向があること。散布図では点が右上がりに並び，相関係数はプラスになる。",
    topics: ["A01"],
    example: "ある店で，1日の気温が高い日ほどアイスの売上個数が多いなら，気温と売上個数はこの関係にある。",
    confusables: ["negative-correlation", "correlation-coefficient", "causation"],
    pitfall: "右上がりの関係があっても，一方がもう一方の原因だとは限らない。",
    sources: [{ ...SRC.mextCh4, page: "p.186" }, SRC4.statSa],
  },
  {
    slug: "negative-correlation",
    term: "負の相関",
    reading: "ふのそうかん",
    en: "Negative correlation",
    meaning: "一方の量が増えると，もう一方の量は直線的に減る傾向があること。散布図では点が右下がりに並び，相関係数はマイナスになる。",
    topics: ["A01"],
    example: "ある自動販売機で，気温が高い日ほど温かい飲み物の売上本数が少ないなら，気温と売上本数はこの関係にある。",
    confusables: ["positive-correlation", "correlation-coefficient"],
    pitfall: "マイナスは「関係が弱い」という意味ではない。−0.9 は 0.3 より強い関係を表す。",
    sources: [{ ...SRC.mextCh4, page: "p.186" }, SRC4.statSa],
  },

  // ---------- A06 ヒストグラムと分布の形 ----------
  {
    slug: "histogram",
    term: "ヒストグラム",
    reading: "ひすとぐらむ",
    en: "Histogram",
    meaning: "データをいくつかの区間（階級）に分け，それぞれに入る個数（度数）を柱の高さで表して横に並べたグラフ。分布の形を見るのに使う。",
    topics: ["A06"],
    example: "50人の通学時間を「0分以上10分未満」「10分以上20分未満」…と10分ごとに分け，人数を柱にすると，どのあたりに人が多いかが分かる。",
    confusables: ["box-plot", "scatter-plot"],
    pitfall: "棒グラフとちがい，横軸は区切った数値の区間で，柱どうしは隙間なく並べる。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }, SRC4.statHa],
  },

  // ---------- A04 残差 ----------
  {
    slug: "residual",
    term: "残差",
    reading: "ざんさ",
    en: "Residual",
    meaning: "実際の値から，回帰直線で予測した値を引いた差。プラスなら実際の点は直線より上，マイナスなら下にある。",
    topics: ["A04", "A03"],
    example: "直線 y＝2x＋10 で x＝5 のときの予測は20。実際の値が24なら，24−20＝＋4 になる。",
    confusables: ["regression-line", "outlier"],
    pitfall: "絶対値が小さいほど，直線がそのデータによく当てはまっている。",
    sources: [{ ...SRC.mextCh4, page: "p.186" }],
  },

  // ---------- A03 回帰直線で予測する ----------
  {
    slug: "regression-line",
    term: "回帰直線",
    reading: "かいきちょくせん",
    en: "Regression line",
    meaning: "散布図の点の並びに最もよく当てはまるように引いた直線 y＝ax＋b。x の値を代入して y を予測するのに使う。",
    topics: ["A03", "A04"],
    example: "y＝0.5x＋20（x は練習時間，y は点数）なら，練習時間40のときの予測は 0.5×40＋20＝40 点。",
    confusables: ["residual", "correlation-coefficient"],
    pitfall: "データのない範囲（極端に大きい x など）まで当てはめると，予測が大きく外れることがある。",
    sources: [{ ...SRC.mextCh4, page: "p.186" }, { ...SRC.mextCh4, page: "p.189" }],
  },

  // ---------- N01 情報システムのデータを ID で結ぶ ----------
  {
    slug: "relational-database",
    term: "リレーショナルデータベース",
    reading: "りれーしょなるでーたべーす",
    en: "Relational database",
    meaning: "データを行（1件分）と列（項目）からなる表で管理し，共通の ID などの項目で複数の表を結び付けて使うデータベース。関係データベースともいう。",
    topics: ["N01", "N08"],
    example: "「生徒の表」と「部活の表」を部活 ID で結び付けると，生徒の名前と部活の名前を1つの表にして表示できる。",
    confusables: ["cross-tabulation", "open-data"],
    pitfall: "表を分けておくと，名前を直すとき1か所だけ変えればよく，直し忘れが起きにくい。",
    sources: [{ ...SRC.mextCh4, page: "p.176" }],
  },

  // ---------- A05 相関関係と因果関係 ----------
  {
    slug: "causation",
    term: "因果関係",
    reading: "いんがかんけい",
    en: "Causation",
    meaning: "一方が原因となって，もう一方が結果として起こるという関係。散布図や相関係数だけでは，この関係があるとは言い切れない。",
    topics: ["A05", "A01"],
    example: "アイスの売上と水の事故の件数がどちらも多い月があっても，どちらも気温の高さと関係しているだけで，アイスが事故を起こすわけではない。",
    confusables: ["positive-correlation", "correlation-coefficient"],
    pitfall: "相関があっても，第3の要因（交絡因子）が両方に関係しているだけのことがある。",
    sources: [SRC4.statSanpu, { ...SRC.mextCh4, page: "p.189" }],
  },

  // ---------- A07 平均値と中央値の使い分け ----------
  {
    slug: "mean",
    term: "平均値",
    reading: "へいきんち",
    en: "Mean",
    meaning: "データの値をすべて足して，データの個数で割った値。全体をならして同じ大きさにしたときの値で，代表値の1つ。",
    topics: ["A07"],
    example: "4，6，8，10，12 の5個なら，合計40を5で割って8になる。",
    confusables: ["median", "mode"],
    pitfall: "極端に大きい値・小さい値があると，その方向に大きく引っぱられる。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }, SRC4.statHa],
  },
  {
    slug: "median",
    term: "中央値",
    reading: "ちゅうおうち",
    en: "Median",
    meaning: "データを大きさの順に並べたとき，ちょうど真ん中にくる値。個数が偶数なら真ん中の2つの平均をとる。第2四分位数と同じ。",
    topics: ["A07", "A02"],
    example: "5人の年収が 300，350，400，450，2000 万円なら，この値は400万円。平均値は700万円で，ほとんどの人より高くなる。",
    confusables: ["mean", "mode", "quartile"],
    pitfall: "外れ値があっても大きく動かないので，偏った分布の「ふつう」を表すのに向く。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }, SRC4.statTa],
  },
  {
    slug: "mode",
    term: "最頻値",
    reading: "さいひんち",
    en: "Mode",
    meaning: "データの中で最も多く現れる値。区間に分けたデータでは，度数が最も多い階級（の真ん中の値）を使う。代表値の1つ。",
    topics: ["A07", "A06"],
    example: "6人の靴のサイズが 24，25，25，26，25，27 cm なら，3人いる25 cm になる。",
    confusables: ["mean", "median"],
    pitfall: "いちばん大きい値ではなく，いちばん「よく出る」値。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }, SRC4.statSa],
  },
  {
    slug: "outlier",
    term: "外れ値",
    reading: "はずれち",
    en: "Outlier",
    meaning: "ほかの多くのデータから大きく離れた値。箱ひげ図では，箱の端から箱の長さの1.5倍より遠い値を点で示すことがある。",
    topics: ["A07", "A02"],
    example: "クラスのほとんどが通学10〜30分なのに，1人だけ120分なら，その値はほかから大きく離れている。",
    confusables: ["residual", "missing-value"],
    pitfall: "入力のまちがいとは限らない。本当にあった値なら，消さずに理由を考える。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }, SRC4.statHa],
  },

  // ---------- A08 尺度水準 ----------
  {
    slug: "nominal-scale",
    term: "名義尺度",
    reading: "めいぎしゃくど",
    en: "Nominal scale",
    meaning: "区別や分類のためだけに使う尺度。数字が付いていても，大小の順番や足し算・平均には意味がない。",
    topics: ["A08", "A17"],
    example: "血液型や，部活に付けた番号（1＝野球部，2＝吹奏楽部…）。番号の平均を出しても意味がない。",
    confusables: ["ordinal-scale", "qualitative-data"],
    pitfall: "数字で入力されていても，量のデータとして計算してはいけない。",
    sources: [{ ...SRC.mextCh4, page: "p.184" }, { ...SRC.mextCh4, page: "p.194" }],
  },
  {
    slug: "ordinal-scale",
    term: "順序尺度",
    reading: "じゅんじょしゃくど",
    en: "Ordinal scale",
    meaning: "分類に加えて，順番（大小）にも意味がある尺度。ただし，となりどうしの差が等しいとは限らない。",
    topics: ["A08", "A17"],
    example: "マラソン大会の順位や，アンケートの「とても満足・満足・ふつう・不満」。1位と2位の差と，2位と3位の差は同じとは限らない。",
    confusables: ["nominal-scale", "interval-scale"],
    pitfall: "集計してグラフにするときは，カテゴリーの順番を守って並べる。",
    sources: [{ ...SRC.mextCh4, page: "p.184" }],
  },
  {
    slug: "interval-scale",
    term: "間隔尺度",
    reading: "かんかくしゃくど",
    en: "Interval scale",
    meaning: "目盛りの間隔が等しく，差には意味があるが，0が「何もない」ことを表さないため比には意味がない尺度。",
    topics: ["A08", "A17"],
    example: "気温（℃）。15℃と30℃の差は15℃と言えるが，30℃は15℃の「2倍暑い」とは言えない。",
    confusables: ["ratio-scale", "ordinal-scale"],
    pitfall: "差は比べられても，「何倍」という比べ方はできない。",
    sources: [{ ...SRC.mextCh4, page: "p.184" }],
  },
  {
    slug: "ratio-scale",
    term: "比例尺度",
    reading: "ひれいしゃくど",
    en: "Ratio scale",
    meaning: "0が「まったくない」ことを表す原点をもち，目盛りの間隔も等しいため，差にも比にも意味がある尺度。",
    topics: ["A08", "A17"],
    example: "身長・体重・金額。体重60 kg は30 kg の2倍の重さと言える。",
    confusables: ["interval-scale", "quantitative-data"],
    sources: [{ ...SRC.mextCh4, page: "p.184" }],
  },

  // ---------- N08 表の形 ----------
  {
    slug: "cross-tabulation",
    term: "クロス集計表",
    reading: "くろすしゅうけいひょう",
    en: "Cross tabulation",
    meaning: "2つの項目を縦と横に組み合わせ，それぞれの組に当てはまる個数をまとめた表。分割表ともいう。質的データどうしの関係を見るのに使う。",
    topics: ["N08", "A17"],
    example: "縦に学年（1〜3年），横に「部活に入っている・いない」をとり，それぞれの人数を書き込んだ表。",
    confusables: ["relational-database", "scatter-plot"],
    sources: [{ ...SRC.mextCh4, page: "p.203" }],
  },

  // ---------- N02 POS データ ----------
  {
    slug: "pos-system",
    term: "POSシステム",
    reading: "ポスシステム",
    en: "Point of sales system",
    meaning: "お店のレジで商品を売ったその時に，何が・いつ・いくつ売れたかを記録して集めるしくみ。売上の分析や在庫の管理に使う。",
    topics: ["N02", "N01"],
    example: "コンビニのレジでバーコードを読み取ると，商品名・時刻・個数が記録され，よく売れる時間帯に合わせて仕入れを決められる。",
    confusables: ["open-data", "relational-database"],
    pitfall: "記録されるのは「売れたこと」で，買わなかった理由や買った人の気持ちまでは分からない。",
    sources: [{ ...SRC.mextCh4, page: "p.168" }],
  },

  // ---------- A13 散布図行列 ----------
  {
    slug: "scatter-plot-matrix",
    term: "散布図行列",
    reading: "さんぷずぎょうれつ",
    en: "Scatter plot matrix",
    meaning: "いくつもの項目について，2つずつの組の散布図を行と列に対応させてまとめて並べた図。多くの項目の関係を一度に見渡せる。",
    topics: ["A13", "A01"],
    example: "50m 走・立ち幅とび・握力・反復横とびの4項目なら，2つずつの組は 4×3÷2＝6 通りあり，その散布図が並ぶ。",
    confusables: ["scatter-plot", "correlation-coefficient"],
    pitfall: "相関係数を同じように行と列に並べた表は，相関係数行列（相関行列）という。",
    sources: [{ ...SRC.mextCh4, page: "p.188" }],
  },

  // ---------- D15 パリティビット ----------
  {
    slug: "parity-bit",
    term: "パリティビット",
    reading: "ぱりてぃびっと",
    en: "Parity bit",
    meaning: "データの1の個数が偶数（または奇数）になるように付け足す1ビット。受け取った側で個数を数え，1ビットの誤りを見つけるのに使う。",
    topics: ["D15"],
    example: "1の個数を偶数にする決まりで 1011001（1が4個）を送るなら0を付けて 10110010。途中で1ビット変わると1の個数が奇数になり，誤りに気づける。",
    confusables: ["check-digit"],
    pitfall: "2ビット同時に変わると気づけず，どのビットが誤ったかも分からない。",
    sources: [{ ...SRC4.soumuVote, page: "p.12" }],
  },

  // ---------- A16 分散・標準偏差 ----------
  {
    slug: "variance",
    term: "分散",
    reading: "ぶんさん",
    en: "Variance",
    meaning: "各データと平均値の差（偏差）を2乗して平均した値。大きいほどデータが平均から離れて散らばっている。",
    topics: ["A16"],
    example: "3，5，7，9 の平均は6。差は −3，−1，1，3 で，2乗すると 9，1，1，9。合計20を4で割って5になる。",
    confusables: ["standard-deviation", "interquartile-range"],
    pitfall: "2乗しているので，単位も元のデータの2乗（cm なら cm²）になる。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }, SRC4.statHa],
  },
  {
    slug: "standard-deviation",
    term: "標準偏差",
    reading: "ひょうじゅんへんさ",
    en: "Standard deviation",
    meaning: "分散の正の平方根。データが平均値のまわりにどれだけ散らばっているかを，元のデータと同じ単位で表す。",
    topics: ["A16"],
    example: "身長のデータの分散が16（cm²）なら，√16＝4 cm になる。",
    confusables: ["variance", "interquartile-range"],
    pitfall: "平方根をとるのは，単位を元のデータにそろえるため。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }, SRC4.statHa],
  },

  // ---------- S13 デジタル署名 ----------
  {
    slug: "digital-signature",
    term: "デジタル署名",
    reading: "でじたるしょめい",
    en: "Digital signature",
    meaning: "送る人が自分だけの秘密鍵で作り，受け取った人が送り主の公開鍵で確かめるしるし。本人が送ったことと，途中で書き換えられていないことが分かる。",
    topics: ["S13", "S16"],
    example: "学校からの電子の通知に付けて送ると，受け取った家庭で学校の公開鍵を使い，学校が出したもので中身も変わっていないと確かめられる。",
    confusables: ["public-key-cryptography", "common-key-cryptography"],
    pitfall: "中身を読めなくするしくみではない（秘密にしたいときは別に暗号化する）。電子署名ともいう。",
    sources: [{ ...SRC.mextCh4, page: "p.154" }, SRC4.soumuGlossaryTa],
  },

  // ---------- N03 IPv4 と IPv6 ----------
  {
    slug: "ip-address",
    term: "IPアドレス",
    reading: "アイピーアドレス",
    en: "IP address",
    meaning: "ネットワークにつながった機器を区別するために1台ずつに割り当てる番号。データの行き先を示す，世界で通じる住所のようなもの。",
    topics: ["N03", "N04"],
    example: "198.51.100.1 のように，0〜255 の数を点で区切って4つ並べて書く。",
    confusables: ["dns", "ipv4", "ipv6"],
    pitfall: "人が覚えやすい www.〜 のような名前は，これとは別のもの（ドメイン名）。",
    sources: [SRC4.soumuNet, SRC4.soumuGlossaryEn, { ...SRC.mextCh4, page: "p.156" }],
  },
  {
    slug: "ipv4",
    term: "IPv4",
    reading: "アイピーブイフォー",
    en: "Internet Protocol version 4",
    meaning: "0〜255 の数を4つ組み合わせて機器の番号を表す方式。8ビット×4＝32ビットなので，番号は約43億個しかなく足りなくなった。",
    topics: ["N03"],
    example: "2の32乗＝4,294,967,296 なので，用意できる番号は約43億個。世界中のスマートフォンや家電に配るには足りない。",
    confusables: ["ipv6", "ip-address"],
    sources: [SRC4.soumuGlossaryEn, SRC4.soumuIpv6, { ...SRC.mextCh4, page: "p.157" }],
  },
  {
    slug: "ipv6",
    term: "IPv6",
    reading: "アイピーブイシックス",
    en: "Internet Protocol version 6",
    meaning: "番号が足りなくなった古い方式のあとを継ぐ，新しい機器の番号の方式。128ビットで表し，使える番号の数がけた違いに多い。",
    topics: ["N03"],
    example: "使える番号は2の128乗（約3.4×10の38乗）個で，身の回りの多くの機器がインターネットにつながっても足りる。",
    confusables: ["ipv4", "ip-address"],
    pitfall: "数を増やすだけでなく，セキュリティの機能なども改良されている。",
    sources: [SRC4.soumuGlossaryEn, SRC4.soumuIpv6, { ...SRC.mextCh4, page: "p.157" }],
  },

  // ---------- N06 パケット交換 ----------
  {
    slug: "packet",
    term: "パケット",
    reading: "ぱけっと",
    en: "Packet",
    meaning: "ネットワークで送るデータを小さく分けたひとまとまり。それぞれに宛先や順番などの情報が付き，届かなかった分だけ送り直せる。",
    topics: ["N06"],
    example: "写真のファイルを小さく分けて送り，受け取った側で順番どおりにつなげ直す。1つが届かなければ，その1つだけをもう一度送る。",
    confusables: ["protocol"],
    pitfall: "回線を1組で独り占めせず，多くの人の通信が同じ回線を分け合って使える。",
    sources: [SRC4.soumuGlossaryHa, { ...SRC.mextCh4, page: "p.211" }],
  },
  {
    slug: "protocol",
    term: "プロトコル",
    reading: "ぷろとこる",
    en: "Protocol",
    meaning: "コンピュータどうしがネットワークでデータをやり取りするための，データの形や送り方の手順などの決まり。",
    topics: ["N06", "N07"],
    example: "Web ページを見るときの HTTP，メールを送るときの SMTP など。決まりが同じなので，メーカーのちがう機器どうしでも通信できる。",
    confusables: ["packet", "router"],
    pitfall: "インターネットのものは役割ごとに4つの層に分けて考える（TCP/IP の4階層モデル）。",
    sources: [{ ...SRC.mextCh4, page: "p.157" }, SRC4.soumuGlossaryHa],
  },

  // ---------- N09 オープンデータ ----------
  {
    slug: "open-data",
    term: "オープンデータ",
    reading: "おーぷんでーた",
    en: "Open data",
    meaning: "国や自治体などが公開したデータのうち，お金をかせぐ目的でも自由に再利用でき，コンピュータで自動的に読み取り・加工しやすい形のもの。",
    topics: ["N09"],
    example: "市が公開している AED の設置場所の一覧（CSV ファイル）を地図に重ねて，設置が少ない地区を見つける。",
    confusables: ["pos-system", "relational-database"],
    pitfall: "PDF の表や画像のように，プログラムで読みにくい形は使いにくい。",
    sources: [{ ...SRC.mextCh4, page: "p.168" }, { ...SRC.mextCh4, page: "p.169" }],
  },

  // ---------- N04 DNS ----------
  {
    slug: "dns",
    term: "DNS",
    reading: "ディーエヌエス",
    en: "Domain Name System",
    meaning: "人が覚えやすい www.〜 のような名前（ドメイン名）と，機器の番号（IP アドレス）を結び付けて，名前から番号を調べるしくみ。",
    topics: ["N04", "N03"],
    example: "ブラウザに www.example.jp と入力すると，まずこのしくみで番号を調べ，その番号のサーバへつなぐ。",
    confusables: ["ip-address", "router"],
    pitfall: "電話帳のように「名前→番号」を引くもので，データを運ぶのはルータの仕事。",
    sources: [SRC4.soumuNet, SRC4.soumuGlossaryEn],
  },

  // ---------- A15 欠損値の扱い ----------
  {
    slug: "missing-value",
    term: "欠損値",
    reading: "けっそんち",
    en: "Missing value",
    meaning: "調べた項目の一部が記録されておらず，値が抜けているところ。その行ごと除くか，近い値で埋めるなどして扱い，どうしたかを示す。",
    topics: ["A15"],
    example: "アンケートで年齢の欄だけ空白の人がいるとき，空白を0歳として平均を出すと，平均年齢が実際より低くなってしまう。",
    confusables: ["outlier"],
    pitfall: "空白を数値の0として計算しない（教材では「欠測値」と呼んでいる）。",
    sources: [{ ...SRC.mextCh4, page: "p.185" }],
  },

  // ---------- A14 移動平均 ----------
  {
    slug: "moving-average",
    term: "移動平均",
    reading: "いどうへいきん",
    en: "Moving average",
    meaning: "時間の順に並んだデータで，ある時点の前後いくつかの値の平均をとり，それを1つずつずらして並べたもの。細かい変動をならして傾向を見る。",
    topics: ["A14"],
    example: "4日間の来客数が 10，12，14，16 人なら，3日分の平均は2日目が (10＋12＋14)÷3＝12，3日目が (12＋14＋16)÷3＝14。",
    confusables: ["mean"],
    pitfall: "前後5日ずつなら，その日を含めて11日分の平均になる。",
    sources: [SRC4.statA],
  },

  // ---------- N07 LAN とルータ ----------
  {
    slug: "lan",
    term: "LAN",
    reading: "ラン",
    en: "Local Area Network",
    meaning: "家・学校・お店など，同じ建物の中のような近い範囲の機器どうしをつなぐネットワーク。ファイルやプリンタを共有できる。",
    topics: ["N07"],
    example: "学校のコンピュータ室で，40台のパソコンとプリンタをケーブルや無線でつないでいるネットワーク。",
    confusables: ["router", "protocol"],
    pitfall: "無線のものは電波で送るため，暗号化していないと通信を盗み見られやすい。",
    sources: [{ ...SRC.mextCh4, page: "p.156" }, { ...SRC.mextCh4, page: "p.157" }, SRC4.soumuGlossaryEn],
  },
  {
    slug: "router",
    term: "ルータ",
    reading: "るーた",
    en: "Router",
    meaning: "家や学校の中のネットワークと外のネットワーク（インターネット）の境目に置き，データを行き先に向けて中継する機器。",
    topics: ["N07", "N06"],
    example: "家庭の Wi-Fi の機器が，家の中のスマートフォンやテレビをまとめてインターネットにつないでいる。",
    confusables: ["lan", "dns"],
    sources: [{ ...SRC.mextCh4, page: "p.156" }, SRC4.soumuNet],
  },

  // ---------- A17 量的データと質的データ ----------
  {
    slug: "quantitative-data",
    term: "量的データ",
    reading: "りょうてきでーた",
    en: "Quantitative data",
    meaning: "数直線の上の値として表され，大きさや量として計算できるデータ。尺度では間隔尺度と比例尺度にあたる。",
    topics: ["A17", "A08"],
    example: "1日の最高気温，住宅の価格，50m 走のタイム。平均値や標準偏差を求められる。",
    confusables: ["qualitative-data", "ratio-scale"],
    sources: [{ ...SRC.mextCh4, page: "p.184" }],
  },
  {
    slug: "qualitative-data",
    term: "質的データ",
    reading: "しつてきでーた",
    en: "Qualitative data",
    meaning: "分類（カテゴリー）で表されるデータ。尺度では名義尺度と順序尺度にあたり，ふつうは個数を数えて集計する。",
    topics: ["A17", "A08"],
    example: "風向き（北・南…），住宅の構造（木造・鉄骨…），成績の評価（優・良・可）。",
    confusables: ["quantitative-data", "nominal-scale"],
    pitfall: "1・2・3 と数字で記録されていても，量として足したり平均したりできるとは限らない。",
    sources: [{ ...SRC.mextCh4, page: "p.184" }, { ...SRC.mextCh4, page: "p.194" }],
  },

  // ---------- D16 チェックディジット ----------
  {
    slug: "check-digit",
    term: "チェックディジット",
    reading: "ちぇっくでぃじっと",
    en: "Check digit",
    meaning: "番号やコードの入力ミスを見つけるため，ほかの桁から決まった計算で求めて付け足す検算用の1桁の数字。",
    topics: ["D16"],
    example: "架空の決まり「各桁の和の一の位を最後に付ける」なら，358 は 3＋5＋8＝16 で 3586。3596 と打ちまちがえると 3＋5＋9＝17 で最後が7になるはずなので，ミスに気づける。",
    confusables: ["parity-bit"],
    pitfall: "ミスに気づけるだけで，正しい番号を教えてくれるわけではない。",
    sources: [{ ...SRC4.ipaData, page: "p.23" }],
  },

  // ---------- S16 暗号化 ----------
  {
    slug: "common-key-cryptography",
    term: "共通鍵暗号",
    reading: "きょうつうかぎあんごう",
    en: "Common key cryptography",
    meaning: "データを読めない形にする（暗号化）ときと元に戻す（復号）ときに，同じ1つの鍵を使う方式。処理は速いが，鍵を相手に安全に渡す必要がある。",
    topics: ["S16"],
    example: "家の無線 LAN の暗号化キーを知っている機器だけが通信の中身を読める。キーが知られると，盗み見を防げなくなる。",
    confusables: ["public-key-cryptography", "digital-signature"],
    pitfall: "相手ごとに別の鍵を作って管理しなければならない。",
    sources: [{ ...SRC.mextCh4, page: "p.158" }, SRC4.soumuGlossaryKa],
  },
  {
    slug: "public-key-cryptography",
    term: "公開鍵暗号",
    reading: "こうかいかぎあんごう",
    en: "Public key cryptography",
    meaning: "誰にでも見せてよい鍵と，自分だけが持つ秘密鍵の組を使う方式。一方の鍵で暗号化したものは，組になったもう一方の鍵でしか戻せない。",
    topics: ["S16", "S13"],
    example: "お店が公開している鍵で注文の情報を暗号化して送ると，お店の秘密鍵でしか元に戻せないので，途中で見られても読まれない。",
    confusables: ["common-key-cryptography", "digital-signature"],
    pitfall: "秘密鍵は人に渡さない。公開してよいのはもう一方の鍵だけ。",
    sources: [SRC4.soumuGlossaryKa, SRC4.soumuGlossaryHa],
  },
];
