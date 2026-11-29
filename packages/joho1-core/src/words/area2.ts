/*
  ================================================================
  用語のデータ：分野 (2) コミュニケーションと情報デザイン
  ================================================================
  形の説明は src/word-types.ts。並びは、主な論点（topics の先頭）の重要度の順（src/topics.ts の並び）。
  意味は公的な資料で中身を確かめ、文は写さずに自分の言葉で書いています（出典は各用語の sources）。
  分野は、主な論点の分野（src/topics.ts の area）で分けています。
*/

import { SRC, type Word } from "../word-types";

/** 分野 (2) の用語 */
export const WORDS_AREA2: Word[] = [
  // ---- D01 画像・動画のデータ量 ----
  {
    slug: "pixel",
    term: "画素",
    reading: "がそ",
    en: "Pixel",
    meaning: "デジタル画像をつくっている，色の情報を持った1つ1つの小さな点。ピクセルともいう。",
    topics: ["D01", "D03"],
    example: "横800個・縦600個の点でできた画像は，点が48万個。1個を24ビットで表すと，約1.44 MB になる。",
    confusables: ["image-resolution", "gradation"],
    pitfall: "データ量は「点の数 × 1点あたりのビット数」で求める。",
    sources: [{ ...SRC.mextCh2, page: "p.59" }],
  },
  {
    slug: "image-resolution",
    term: "解像度",
    reading: "かいぞうど",
    en: "Resolution",
    meaning: "画像の点がどれくらい細かく並んでいるかを表す度合い。大きいほど画像がなめらかで細かく見える。",
    topics: ["D01"],
    example: "同じ写真でも，点の細かさを2倍にすると縦も横も点の数が2倍になり，データ量はおよそ4倍になる。",
    confusables: ["pixel", "dpi"],
    pitfall: "「横×縦の点の数」で表すこともあれば，「1インチあたりの点の数」で表すこともある。",
    sources: [{ ...SRC.mextCh2, page: "p.59" }],
  },
  {
    slug: "dpi",
    term: "dpi",
    reading: "ディーピーアイ",
    en: "dots per inch",
    meaning: "1インチ（約2.54 cm）の長さに点をいくつ並べるかを表す単位。画像や印刷の細かさを示すのに使う。",
    topics: ["D01"],
    example: "300 の設定で印刷すると，1インチの中に点が300個並ぶ。同じ意味で ppi を使うこともある。",
    confusables: ["image-resolution", "pixel"],
    sources: [{ ...SRC.mextCh2, page: "p.59" }],
  },

  // ---- D12 構造を見せる ----
  /*
    論点 D12 は「見出し・箇条書き・インデント（マークアップ）」。教材にはマークアップの説明がないため，
    同じ考え方を説明している「情報の構造化」（並列は箇条書き，順序は番号付きのリスト）と，
    配置のデザイン原則（近接・整列）を入れた。
  */
  {
    slug: "structuring-information",
    term: "情報の構造化",
    reading: "じょうほうのこうぞうか",
    meaning: "情報をある基準で整理し，整理した情報どうしの関係（並列・順序・分岐・因果・階層）が分かるように結び付けること。",
    topics: ["D12", "D10"],
    example: "同じ重さの項目は箇条書きに，手順は番号付きのリストに，親子関係のある項目は見出しと字下げで表す。",
    confusables: ["latch", "information-design"],
    pitfall: "分岐・因果・階層は文字だけだと長くなりがちなので，図にするとよい。",
    sources: [{ ...SRC.mextCh2, page: "p.82" }],
  },
  {
    slug: "information-design",
    term: "情報デザイン",
    reading: "じょうほうでざいん",
    en: "Information design",
    meaning: "情報を整理し，目的に合わせて受け手に分かりやすく伝えたり，操作しやすくしたりするための考え方や表現の方法。",
    topics: ["D12", "D13"],
    example: "数値を比べるためにグラフにする，関係を図解する，文章の論理の流れを整える，など。",
    confusables: ["structuring-information", "human-centered-design"],
    pitfall: "見た目をきれいにすることだけではなく，問題を解決するための手段。",
    sources: [{ ...SRC.mextCh2, page: "p.81" }],
  },
  {
    slug: "proximity",
    term: "近接",
    reading: "きんせつ",
    en: "Proximity",
    meaning: "レイアウトのデザイン原則の1つ。同じまとまりの情報は近くに置き，ちがうまとまりは離して，関係が目で分かるようにする。",
    topics: ["D12"],
    example: "ポスターで，日時と場所の2行をくっつけて置き，問い合わせ先とは少し間をあける。",
    confusables: ["alignment"],
    pitfall: "人の目は，距離が近いものを1つのまとまりとして見る。",
    sources: [{ ...SRC.mextCh2, page: "p.70" }],
  },
  {
    slug: "alignment",
    term: "整列",
    reading: "せいれつ",
    en: "Alignment",
    meaning: "レイアウトのデザイン原則の1つ。文字や図の端を左・中央・右などでそろえて，画面に安定感とまとまりを出す。",
    topics: ["D12"],
    example: "スライドの見出しと本文と写真の左端を，同じ線にそろえる。",
    confusables: ["proximity"],
    sources: [{ ...SRC.mextCh2, page: "p.70" }],
  },

  // ---- D11 押しやすい画面 ----
  /*
    論点 D11 はフィッツの法則。教材・指導要領で確かめられなかったため，その用語は入れず，
    同じく「操作しやすい画面」を扱うユーザインタフェースとシグニファイアをこの論点に入れた。
  */
  {
    slug: "user-interface",
    term: "ユーザインタフェース",
    reading: "ゆーざいんたふぇーす",
    en: "User interface",
    meaning: "人が機器やソフトウェアを操作するときに触れる部分（画面・ボタン・メニューなど）。迷わず使えるように設計する。",
    topics: ["D11", "D13"],
    example: "スマートフォンで，よく使う機能のアイコンをホーム画面の下にまとめ，指が届きやすくする。",
    confusables: ["signifier", "universal-design"],
    pitfall: "見せ方だけでなく，階層になったメニューのように情報を出す順序も含まれる。",
    sources: [{ ...SRC.mextCh2, page: "p.82" }],
  },
  {
    slug: "signifier",
    term: "シグニファイア",
    reading: "しぐにふぁいあ",
    en: "Signifier",
    meaning: "形や色・表示などで，利用者に「どう操作すればよいか」を気付かせ，適切な行動に導くデザインの手がかり。",
    topics: ["D11"],
    example: "ドアに平らな板が付いていれば「押す」，取っ手が付いていれば「引く」と，見ただけで分かる。",
    confusables: ["user-interface", "pictogram"],
    sources: [{ ...SRC.mextCh2, page: "p.82" }],
  },

  // ---- D02 フレームレート ----
  {
    slug: "frame",
    term: "フレーム",
    reading: "ふれーむ",
    en: "Frame",
    meaning: "動画をつくっている1枚1枚の静止画。少しずつちがう静止画を短い間隔で切り替えると，動いて見える。",
    topics: ["D02", "D01"],
    example: "パラパラ漫画の1ページ1ページにあたる。",
    confusables: ["frame-rate", "pixel"],
    sources: [{ ...SRC.mextCh2, page: "p.60" }],
  },
  {
    slug: "frame-rate",
    term: "フレームレート",
    reading: "ふれーむれーと",
    en: "Frame rate",
    meaning: "動画で，1秒あたりに何枚の静止画を表示するかを表す値。単位は fps。大きいほど動きがなめらかになる。",
    topics: ["D02", "D01"],
    example: "30 fps で10秒の動画は，静止画が 30 × 10 = 300 枚。1枚のデータ量に300をかけると，圧縮しない場合の大きさが分かる。",
    confusables: ["frame", "image-resolution"],
    pitfall: "再生時間（秒）×1秒あたりの枚数＝全体の枚数，で考える。",
    sources: [
      { ...SRC.mextCh2, page: "p.60" },
      { ...SRC.mextCh2, page: "p.65" },
    ],
  },

  // ---- D10 情報の整理の基準 ----
  {
    slug: "latch",
    term: "LATCH",
    reading: "ラッチ",
    en: "LATCH (Location, Alphabet, Time, Category, Hierarchy)",
    meaning: "情報を整理する基準は「位置」「五十音・アルファベット順」「時間」「分類」「連続量（数量の大小）」の5つしかない，という考え方。",
    topics: ["D10"],
    example: "旅行の写真を，撮った県ごと（位置），日付ごと（時間），写っている料理の種類ごと（分類）などに分ける。",
    confusables: ["structuring-information", "infographics"],
    pitfall: "H（Hierarchy）は「階層」ではなく，評価の点数や値段のような数量の順を指す。",
    // 教材では「究極の5個の帽子掛け」（リチャード・ソール・ワーマン）の名で出てくる。頭文字をとった LATCH を用語にした
    sources: [{ ...SRC.mextCh2, page: "p.82" }],
  },
  {
    slug: "infographics",
    term: "インフォグラフィックス",
    reading: "いんふぉぐらふぃっくす",
    en: "Infographics",
    meaning: "数値や情報を，地図・グラフ・図記号などを組み合わせた図にして，ひと目で分かるように表したもの。",
    topics: ["D10", "D13"],
    example: "日本地図の上に，都道府県ごとの年間の雨の量を数字と雨つぶの絵で書きこんだ図。",
    confusables: ["pictogram", "latch"],
    sources: [{ ...SRC.mextCh2, page: "p.81" }],
  },

  // ---- D03 階調と色 ----
  {
    slug: "gradation",
    term: "階調",
    reading: "かいちょう",
    en: "Gradation",
    meaning: "色の濃さや明るさを何段階で表すかという段階のこと。段階の数はビット数で決まり，nビットなら2のn乗段階。",
    topics: ["D03", "D01"],
    example: "1色を4ビットで表すと16段階，8ビットなら256段階。赤・緑・青を8ビットずつで表すと，約1677万色になる。",
    confusables: ["additive-color-mixing", "pixel"],
    pitfall: "ビット数が1増えると，段階の数は2倍になる（1段階増えるのではない）。",
    sources: [{ ...SRC.mextCh2, page: "p.60" }],
  },
  {
    slug: "additive-color-mixing",
    term: "加法混色",
    reading: "かほうこんしょく",
    en: "Additive color mixing",
    meaning: "光の三原色の赤（R）・緑（G）・青（B）を重ねて色を表す方法。全部を重ねると白になる。ディスプレイで使う。",
    topics: ["D03"],
    example: "スマートフォンの画面を拡大鏡で見ると，赤・緑・青の小さな光が並んでいる。",
    confusables: ["subtractive-color-mixing", "gradation"],
    sources: [{ ...SRC.mextCh2, page: "p.59" }],
  },
  {
    slug: "subtractive-color-mixing",
    term: "減法混色",
    reading: "げんぽうこんしょく",
    en: "Subtractive color mixing",
    meaning: "色の三原色のシアン（C）・マゼンタ（M）・イエロー（Y）を混ぜて色を表す方法。全部を混ぜると黒に近づく。印刷で使う。",
    topics: ["D03"],
    example: "家庭用のプリンタのインクは，シアン・マゼンタ・イエローに，くっきりした黒を出すための黒を足した4色が多い。",
    confusables: ["additive-color-mixing"],
    pitfall: "光（画面）は重ねると白，インク（印刷）は混ぜると黒。逆にしない。",
    sources: [{ ...SRC.mextCh2, page: "p.59" }],
  },

  // ---- D08 くり返しを短くする圧縮 ----
  {
    slug: "run-length-encoding",
    term: "ランレングス法",
    reading: "らんれんぐすほう",
    en: "Run-length encoding",
    meaning: "同じデータが続く部分を「データ＋続く個数」に置きかえて短くする圧縮の方法。元どおりに戻せる。",
    topics: ["D08", "D06"],
    example: "「白白白白白白黒黒」を「白6黒2」と表すと，8文字が4文字になる。",
    confusables: ["huffman-coding", "lossless-compression"],
    pitfall: "同じものがほとんど続かないデータでは，個数の分だけかえって長くなる。",
    sources: [{ ...SRC.mextCh2, page: "p.61" }],
  },
  {
    slug: "huffman-coding",
    term: "ハフマン法",
    reading: "はふまんほう",
    en: "Huffman coding",
    meaning: "よく出てくる文字には短い符号を，あまり出てこない文字には長い符号を割り当てて，全体のデータ量を減らす圧縮の方法。",
    topics: ["D08", "D06"],
    example: "文章の中で「e」が多いなら，「e」を2ビット，めったに出ない「z」を5ビットのように割り当てる。",
    confusables: ["run-length-encoding", "lossless-compression"],
    pitfall: "符号の長さがばらばらでも，区切りが一つに決まるように符号を作る（ハフマン木）。",
    sources: [
      { ...SRC.mextCh2, page: "p.61" },
      { ...SRC.mextCh2, page: "p.62" },
    ],
  },

  // ---- D07 動画の圧縮 ----
  /*
    論点 D07 は「差分（フレーム間）圧縮」。教材にはその説明がないため，動画の圧縮の技術として
    教材 p.60 にある「コーデック」を入れた。差分圧縮そのものの用語は入れていない。
  */
  {
    slug: "codec",
    term: "コーデック",
    reading: "こーでっく",
    en: "Codec",
    meaning: "動画や音声のデータを圧縮して記録したり，元に戻して再生したりするための，符号化と復号の技術。",
    topics: ["D07", "D02"],
    example: "同じ mp4 のファイルでも，中で使われている圧縮の方式に機器が対応していないと再生できない。",
    confusables: ["frame-rate", "lossy-compression"],
    pitfall: "ファイルの拡張子（mp4 など）とは別のもの。",
    sources: [{ ...SRC.mextCh2, page: "p.60" }],
  },

  // ---- D05 ラスタ形式とベクタ形式 ----
  // 教材の言い方は「ラスタデータ」「ベクタデータ」。topics.ts の論点名と試験でよく使う「〜形式」にそろえた
  {
    slug: "raster-graphics",
    term: "ラスタ形式",
    reading: "らすたけいしき",
    en: "Raster graphics",
    meaning: "画像を，色の情報を持った点の集まりで表す方法。写真に向くが，拡大すると輪郭がぎざぎざになる。ビットマップともいう。",
    topics: ["D05"],
    example: "デジタルカメラで撮った写真を大きく引きのばすと，四角い点が見えてくる。",
    confusables: ["vector-graphics", "pixel"],
    sources: [
      { ...SRC.mextCh2, page: "p.59" },
      { ...SRC.mextCh2, page: "p.75" },
    ],
  },
  {
    slug: "vector-graphics",
    term: "ベクタ形式",
    reading: "べくたけいしき",
    en: "Vector graphics",
    meaning: "画像を，点の座標とそれを結ぶ線や面の計算で表す方法。拡大・変形しても画質が落ちず，イラストや図面に向く。",
    topics: ["D05"],
    example: "学校のロゴを線と面のデータで作っておけば，名刺にも大きな垂れ幕にも，きれいなまま使える。",
    confusables: ["raster-graphics"],
    pitfall: "表示するたびに計算して描くので，写真のような細かい色の変化は苦手。",
    sources: [
      { ...SRC.mextCh2, page: "p.59" },
      { ...SRC.mextCh2, page: "p.75" },
    ],
  },

  // ---- D06 可逆圧縮と非可逆圧縮 ----
  {
    slug: "lossless-compression",
    term: "可逆圧縮",
    reading: "かぎゃくあっしゅく",
    en: "Lossless compression",
    meaning: "圧縮したデータを，元とまったく同じ状態に戻せる圧縮の方法。文書やプログラムなど，1文字もちがってはいけないデータに使う。",
    topics: ["D06"],
    example: "PNG 形式の画像や ZIP 形式のファイルは，展開すると元のデータに完全に戻る。",
    confusables: ["lossy-compression", "run-length-encoding"],
    sources: [
      { ...SRC.mextCh2, page: "p.60" },
      { ...SRC.mextCh2, page: "p.61" },
    ],
  },
  {
    slug: "lossy-compression",
    term: "非可逆圧縮",
    reading: "ひかぎゃくあっしゅく",
    en: "Lossy compression",
    meaning: "人が気付きにくい部分を省くなどして，完全には元に戻せないかわりにデータ量を大きく減らす圧縮の方法。写真・音声・動画に使う。",
    topics: ["D06"],
    example: "JPEG 形式で保存し直すたびに，写真の細かい部分が少しずつ失われていく。",
    confusables: ["lossless-compression", "codec"],
    pitfall: "一般に，元に戻せる方法より圧縮率を上げやすい。",
    sources: [
      { ...SRC.mextCh2, page: "p.60" },
      { ...SRC.mextCh2, page: "p.61" },
    ],
  },

  // ---- D04 標本化・量子化・符号化 ----
  {
    slug: "digital",
    term: "デジタル",
    reading: "でじたる",
    en: "Digital",
    meaning: "連続して変わる量を一定の間隔で区切り，とびとびの数値で表す方法。雑音が入っても元のデータを復元しやすい。",
    topics: ["D04"],
    example: "針が動き続ける時計に対して，「10:25」と数字だけで時刻を示す時計。",
    confusables: ["sampling", "quantization"],
    pitfall: "連続した量そのものをそのまま表すのはアナログ。",
    sources: [{ ...SRC.mextCh2, page: "p.58" }],
  },
  {
    slug: "sampling",
    term: "標本化",
    reading: "ひょうほんか",
    en: "Sampling",
    meaning: "連続して変わるアナログの量を，一定の時間の間隔で区切って，その時点ごとの値を取り出すこと。",
    topics: ["D04"],
    example: "音の波を1秒間に4万回取り出すと，間隔が細かくなり，元の音に近くなる。",
    confusables: ["quantization", "encoding"],
    pitfall: "時間（横）の方向を区切るのがこれ。値（縦）を段階にするのは次の手順。",
    sources: [{ ...SRC.mextCh2, page: "p.59" }],
  },
  {
    slug: "quantization",
    term: "量子化",
    reading: "りょうしか",
    en: "Quantization",
    meaning: "区切って取り出したそれぞれの値を，あらかじめ決めた段階の値に近づけて整数で表すこと。",
    topics: ["D04", "D03"],
    example: "取り出した音の大きさ 3.7 を，0〜7 の8段階のうちの 4 として扱う。",
    confusables: ["sampling", "encoding"],
    pitfall: "段階の数が少ないと，元の値とのずれ（誤差）が大きくなる。",
    sources: [{ ...SRC.mextCh2, page: "p.59" }],
  },
  {
    slug: "encoding",
    term: "符号化",
    reading: "ふごうか",
    en: "Encoding",
    meaning: "段階の値に置きかえた数値を，0と1の並び（2進法）で表すこと。デジタル化の最後の手順。",
    topics: ["D04"],
    example: "8段階のうちの 4 という値を，3ビットの「100」で表す。",
    confusables: ["quantization", "sampling"],
    sources: [{ ...SRC.mextCh2, page: "p.59" }],
  },

  // ---- D13 ユニバーサルデザイン ----
  {
    slug: "universal-design",
    term: "ユニバーサルデザイン",
    reading: "ゆにばーさるでざいん",
    en: "Universal design",
    meaning: "障がいの有無・年齢・性別・国籍などにかかわらず，はじめからすべての人が使いやすいように工夫するデザインの考え方。",
    topics: ["D13"],
    example: "シャンプーの容器の側面にだけ小さなきざみを付け，目を閉じていても手ざわりでリンスと区別できるようにする。",
    confusables: ["barrier-free", "pictogram"],
    pitfall: "あとからバリアを取り除く考え方とはちがい，最初から全員を対象にする。",
    // 教材では第1章で扱われている（p.50）。主な論点が分野 (2) の D13 なので，このファイルに入れた
    sources: [{ ...SRC.mextCh1, page: "p.50" }],
  },
  {
    slug: "barrier-free",
    term: "バリアフリー",
    reading: "ばりあふりー",
    en: "Barrier-free",
    meaning: "障がい者や高齢者などが生活するうえで障壁になっているものを，取り除こうとする考え方。",
    topics: ["D13"],
    example: "駅の階段の横にスロープを付ける，歩道に点字ブロックを敷く。",
    confusables: ["universal-design"],
    sources: [{ ...SRC.mextCh1, page: "p.50" }],
  },
  {
    slug: "pictogram",
    term: "ピクトグラム",
    reading: "ぴくとぐらむ",
    en: "Pictogram",
    meaning: "伝えたい意味を，単純な形の絵で表した記号。言葉が分からない人にもひと目で伝わるよう，案内表示などに使う。",
    topics: ["D13"],
    example: "非常口を示す，走る人と扉の緑色の標識。",
    confusables: ["infographics", "signifier"],
    pitfall: "文化によっては伝わらない記号もあるので，文字と組み合わせると誤りが減る。",
    sources: [
      { ...SRC.mextCh2, page: "p.81" },
      { ...SRC.mextCh2, page: "p.69" },
    ],
  },
  {
    slug: "human-centered-design",
    term: "人間中心設計",
    reading: "にんげんちゅうしんせっけい",
    en: "Human-centered design",
    meaning: "利用者の必要を調べ，それに合わせてデザインし，利用者に評価してもらって改善する，をくり返す設計の進め方。",
    topics: ["D13", "D11"],
    example: "学校のサイトを作り直すとき，中学生に試しに使ってもらい，迷った所を直してもう一度試してもらう。",
    confusables: ["information-design", "universal-design"],
    pitfall: "作って終わりではなく，評価と改善を利用者の必要が満たされるまでくり返す。",
    sources: [{ ...SRC.mextCh2, page: "p.83" }],
  },
];
