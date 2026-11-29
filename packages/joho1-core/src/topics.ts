/*
  ================================================================
  共通テスト「情報Ⅰ」の論点（90論点＋追加の7論点）と、指導要領の4つの分野
  ================================================================
  問題には、どの論点を問うかを論点の ID（P01・A02 など）で付けます（body の topics）。
  論点の一覧は、開発者の YouTube「30秒でわかる 共通テスト 情報Ⅰ」のロードマップ
  （Dropbox/14_発信/05_共通テスト情報/YouTube/ロードマップ.md の「2. 論点一覧」と「追加論点」。2026-11-24・11-28 作成）
  から写したものです。ID をショート動画と同じにしておくと、「この論点の30秒動画」と「この論点の問題」を
  ID でつなげられます（docs/spec/12-joho1.md 1章・11章）。

  ■ 各項目の意味
    id         … 論点の ID。頭の文字は種類（P＝プログラム、A＝データの分析、M＝モデル化とシミュレーション、
                 C＝コンピュータのしくみ、D＝デジタル・情報デザイン、N＝ネットワークと情報システム、S＝情報社会・セキュリティ）
    name       … 論点の名前（ロードマップの表の名前。※の注は省いた）
    area       … 指導要領「情報Ⅰ」の内容 (1)〜(4) のどれか（ロードマップの「指導要領」の列の最初の項目）
    rank       … ロードマップの重要度の順位（1〜90）。追加の7論点は順位なし（null）
    importance … ロードマップの重要度（出題点＋要領点×2＋30秒点。満点24）

  ■ 論点を足す・名前を変えるとき
    ロードマップを先に直し、ここを同じに直します。ID は一度使ったら変えません（問題・動画・記録が ID でつながるため）。
*/

/** 指導要領「情報Ⅰ」の内容の番号（(1)〜(4)） */
export type AreaId = 1 | 2 | 3 | 4;

/** 4つの分野の名前（高等学校学習指導要領〈平成30年告示〉の「情報Ⅰ」の内容 (1)〜(4) の題名） */
export const AREAS: readonly { id: AreaId; name: string }[] = [
  { id: 1, name: "情報社会の問題解決" },
  { id: 2, name: "コミュニケーションと情報デザイン" },
  { id: 3, name: "コンピュータとプログラミング" },
  { id: 4, name: "情報通信ネットワークとデータの活用" },
];

/**
 * 分野の名前を返す。
 *
 * @param id 分野の番号（1〜4）
 * @returns 分野の名前。知らない番号なら空の文字
 */
export function areaName(id: number): string {
  return AREAS.find((a) => a.id === id)?.name ?? "";
}

/** 論点1つ */
export type Topic = { id: string; name: string; area: AreaId; rank: number | null; importance: number };

/** 論点の一覧（重要度の順。最後の7つは 2026-11-28 に足した論点） */
export const TOPICS: readonly Topic[] = [
  { id: "P01", name: "配列と添字（0始まり・1始まり、配列名は大文字）", area: 3, rank: 1, importance: 23 },
  { id: "A02", name: "箱ひげ図と四分位数", area: 4, rank: 2, importance: 20 },
  { id: "A01", name: "散布図と相関係数（正・負・強さ）", area: 4, rank: 3, importance: 19 },
  { id: "P04", name: "条件分岐と比較演算子（もし〜ならば／そうでなければ、== != < <=、ブロックの｜と⎿）", area: 3, rank: 4, importance: 19 },
  { id: "P02", name: "代入と更新（x = x + 1 の意味）", area: 3, rank: 5, importance: 19 },
  { id: "P03", name: "for型の繰り返し（開始値・終了値・増やす／減らす）", area: 3, rank: 6, importance: 17 },
  { id: "M01", name: "シミュレーションで見積もる（乱数・試行を重ねる）", area: 3, rank: 7, importance: 16 },
  { id: "P05", name: "トレース（変数の値を表にして手で追う）", area: 3, rank: 8, importance: 16 },
  { id: "A06", name: "ヒストグラムと分布の形（右に裾を引く）", area: 4, rank: 9, importance: 16 },
  { id: "A04", name: "残差（回帰直線より上か下か、標準化した残差）", area: 4, rank: 10, importance: 15 },
  { id: "C01", name: "nビットで表せるのは2のn乗通り（組合せ数）", area: 3, rank: 11, importance: 15 },
  { id: "P07", name: "合計を求める（累積の和）", area: 3, rank: 12, importance: 15 },
  { id: "A03", name: "回帰直線で予測する（式に代入）", area: 4, rank: 13, importance: 15 },
  { id: "M02", name: "待ち行列（開始＝前の人の終了と到着の遅いほう、待ち時間）", area: 3, rank: 14, importance: 14 },
  { id: "P06", name: "最小値・最大値を更新しながら探す", area: 3, rank: 15, importance: 14 },
  { id: "M04", name: "試行結果のヒストグラムを読む（何割で足りるか）", area: 3, rank: 16, importance: 14 },
  { id: "P09", name: "関数（値を返す関数、要素数・最大値、その場で説明される関数）", area: 3, rank: 17, importance: 14 },
  { id: "N01", name: "情報システムのデータの流れをIDで結ぶ", area: 4, rank: 18, importance: 13 },
  { id: "P10", name: "表示する(…) で文字列と値をつなぐ", area: 3, rank: 19, importance: 13 },
  { id: "S08", name: "SNSの危険（投稿の組合せで特定、写真の指紋、不審なDM）", area: 1, rank: 20, importance: 13 },
  { id: "C02", name: "必要なビット数を求める（0〜59は6ビット）", area: 3, rank: 21, importance: 13 },
  { id: "C03", name: "2進数と16進数の変換（4ビット＝16進1桁）", area: 3, rank: 22, importance: 13 },
  { id: "C04", name: "論理演算 AND・OR・NOT（真理値表）", area: 3, rank: 23, importance: 13 },
  { id: "A05", name: "相関関係と因果関係の違い", area: 4, rank: 24, importance: 13 },
  { id: "M03", name: "乱数で確率を作る（1〜10で3以下→30%、累積相対度数）", area: 3, rank: 25, importance: 13 },
  { id: "A07", name: "平均値と中央値の使い分け（外れ値・偏り、中央値は差の合計を最小にする）", area: 4, rank: 26, importance: 13 },
  { id: "A10", name: "グラフの使い分け（棒・帯・折れ線）", area: 4, rank: 27, importance: 13 },
  { id: "A08", name: "尺度水準（名義・順序・間隔・比例）", area: 4, rank: 28, importance: 13 },
  { id: "P15", name: "貪欲法（そのとき一番よいものを選ぶ）", area: 3, rank: 29, importance: 12 },
  { id: "P14", name: "配列をカウンタ・集計表に使う（Goukei[s] = Goukei[s] + …、使用済みフラグ）", area: 3, rank: 30, importance: 12 },
  { id: "A09", name: "「人口あたり」など割合の指標に直して比べる", area: 4, rank: 31, importance: 12 },
  { id: "N08", name: "表の形（クロス表と縦長の表）とリレーショナルデータベース", area: 4, rank: 32, importance: 12 },
  { id: "D01", name: "画像・動画のデータ量（画素数×ビット数×フレーム数）", area: 2, rank: 33, importance: 12 },
  { id: "A11", name: "データで確かめられる仮説・確かめられない仮説", area: 4, rank: 34, importance: 12 },
  { id: "S01", name: "情報セキュリティの3要素（機密性・完全性・可用性）", area: 1, rank: 35, importance: 12 },
  { id: "P08", name: "÷（整数の商）と％（余り）", area: 3, rank: 36, importance: 12 },
  { id: "D12", name: "見出し・箇条書き・インデントで構造を見せる（マークアップ）", area: 2, rank: 37, importance: 12 },
  { id: "P13", name: "二重の繰り返し（外側×内側）", area: 3, rank: 38, importance: 11 },
  { id: "S03", name: "パスワードの組合せ数（文字の種類の文字数乗）", area: 1, rank: 39, importance: 11 },
  { id: "P18", name: "植木算のずれ（終了日＝開始日＋日数−1、0始まりなら終わりは要素数−1）", area: 3, rank: 40, importance: 11 },
  { id: "N02", name: "POSデータでわかること・わからないこと（レコメンド）", area: 4, rank: 41, importance: 11 },
  { id: "D11", name: "画面の隅のボタンが押しやすい理由（フィッツの法則）", area: 2, rank: 42, importance: 11 },
  { id: "D02", name: "フレームレート（fps）と再生時間", area: 2, rank: 43, importance: 11 },
  { id: "D10", name: "情報の整理の5つの基準（LATCH）", area: 2, rank: 44, importance: 11 },
  { id: "S02", name: "認証の3要素と多要素認証", area: 1, rank: 45, importance: 11 },
  { id: "S07", name: "フィッシングと不正アクセス禁止法", area: 1, rank: 46, importance: 11 },
  { id: "D03", name: "階調とビット数（4ビットで16階調、8ビットで256階調）", area: 2, rank: 47, importance: 11 },
  { id: "S04", name: "著作権（私的使用・保護期間）", area: 1, rank: 48, importance: 11 },
  { id: "S05", name: "肖像権（写り込んだ人の権利）", area: 1, rank: 49, importance: 11 },
  { id: "S06", name: "知的財産権と産業財産権（特許）", area: 1, rank: 50, importance: 11 },
  { id: "S09", name: "ソーシャルエンジニアリング（のぞき見など）とファイアウォール", area: 1, rank: 51, importance: 11 },
  { id: "A12", name: "グループに分けて比べる（四分位・中央値で分ける）", area: 4, rank: 52, importance: 10 },
  { id: "A13", name: "散布図行列と相関行列", area: 4, rank: 53, importance: 10 },
  { id: "D15", name: "パリティビット（1ビットの誤りを見つける）", area: 4, rank: 54, importance: 10 },
  { id: "N05", name: "メールが届かないとき、どのサーバが気づく？", area: 4, rank: 55, importance: 10 },
  { id: "P16", name: "線形探索（文字列を配列から探して番号にする）", area: 3, rank: 56, importance: 10 },
  { id: "C05", name: "論理回路と多数決回路", area: 3, rank: 57, importance: 10 },
  { id: "D08", name: "くり返しを記号に置き換えて短くする圧縮", area: 2, rank: 58, importance: 10 },
  { id: "A16", name: "分散・標準偏差（散らばりの大きさ）", area: 4, rank: 59, importance: 10 },
  { id: "D07", name: "差分（フレーム間）圧縮のしくみ", area: 2, rank: 60, importance: 10 },
  { id: "S11", name: "プライバシーポリシーと目的外利用", area: 1, rank: 61, importance: 10 },
  { id: "C07", name: "主記憶装置と補助記憶装置の違い", area: 3, rank: 62, importance: 10 },
  { id: "D05", name: "ラスタ形式とベクタ形式", area: 2, rank: 63, importance: 10 },
  { id: "D06", name: "可逆圧縮と非可逆圧縮", area: 2, rank: 64, importance: 10 },
  { id: "S10", name: "情報の信ぴょう性（複数の情報源で確かめる）", area: 1, rank: 65, importance: 10 },
  { id: "S12", name: "匿名化（住所を市まで、年齢を年代に）", area: 1, rank: 66, importance: 10 },
  { id: "S13", name: "デジタル署名でわかる2つのこと", area: 4, rank: 67, importance: 10 },
  { id: "N03", name: "IPv4とIPv6（ビット数と導入の理由）", area: 4, rank: 68, importance: 10 },
  { id: "N06", name: "TCPの再送とパケット交換", area: 4, rank: 69, importance: 10 },
  { id: "N09", name: "オープンデータ（誰でも使える公開データ）", area: 4, rank: 70, importance: 10 },
  { id: "N04", name: "DNS（ドメイン名→IPアドレス）", area: 4, rank: 71, importance: 10 },
  { id: "A15", name: "欠損値の扱い", area: 4, rank: 72, importance: 10 },
  { id: "D14", name: "二次元コードの誤り訂正と位置検出", area: 2, rank: 73, importance: 9 },
  { id: "C06", name: "ビット演算で画像を重ねる（マスク）", area: 3, rank: 74, importance: 9 },
  { id: "A14", name: "移動平均（幅±5日は11日分）と、ずらした相関", area: 4, rank: 75, importance: 9 },
  { id: "P12", name: "while型（〜の間繰り返す）への書き換え", area: 3, rank: 76, importance: 9 },
  { id: "D09", name: "地図タイル（レベルが1上がると枚数4倍）", area: 2, rank: 77, importance: 9 },
  { id: "P11", name: "論理演算子 and / or / not を条件に使う", area: 3, rank: 78, importance: 9 },
  { id: "P17", name: "入力【外部からの入力】と変数の初期化", area: 3, rank: 79, importance: 9 },
  { id: "D04", name: "標本化・量子化・符号化（音のデジタル化）", area: 2, rank: 80, importance: 9 },
  { id: "N07", name: "LANとルータ（小規模なネットワーク）", area: 4, rank: 81, importance: 9 },
  { id: "M05", name: "確定モデルと確率モデルの違い", area: 3, rank: 82, importance: 9 },
  { id: "C09", name: "センサとアクチュエータ（計測・制御）", area: 3, rank: 83, importance: 9 },
  { id: "D13", name: "ユニバーサルデザイン（誰にでも使いやすくする工夫）", area: 2, rank: 84, importance: 9 },
  { id: "S15", name: "問題解決の進め方（発見→明確化→計画→実行→評価）", area: 1, rank: 85, importance: 9 },
  { id: "A17", name: "量的データと質的データ", area: 4, rank: 86, importance: 9 },
  { id: "D16", name: "チェックディジット（入力ミスを見つける）", area: 4, rank: 87, importance: 8 },
  { id: "P20", name: "二分探索と整列（ソート）", area: 3, rank: 88, importance: 8 },
  { id: "C08", name: "計算誤差（コンピュータの計算の限界）", area: 3, rank: 89, importance: 8 },
  { id: "S16", name: "暗号化（盗み見られても読めなくする）", area: 4, rank: 90, importance: 8 },
  { id: "M06", name: "途中でいちばん不足した数＝はじめに用意する数（増減を順に足し、その最小を見る）", area: 3, rank: null, importance: 11 },
  { id: "P21", name: "条件に合うものの個数を数える（合うときだけ1を足す）", area: 3, rank: null, importance: 10 },
  { id: "C10", name: "1・2・4・8 と番号を付けると、足しても組合せを区別できる（2のべき乗）", area: 3, rank: null, importance: 9 },
  { id: "A18", name: "散布図の y = x の線（線より上は縦軸の項目のほうが大きい）", area: 4, rank: null, importance: 9 },
  { id: "A23", name: "ずれは絶対値で比べる（どちらの予想が近いか）", area: 4, rank: null, importance: 9 },
  { id: "P22", name: "2つの変数の値を入れ替える（3つ目の変数に取っておく）", area: 3, rank: null, importance: 7 },
  { id: "P23", name: "1つ前の要素を見る（[i − 1]）と、2から始める繰り返し", area: 3, rank: null, importance: 9 },
];

/** 論点の ID → 論点（探すのを速くするため、最初に1回だけ作る） */
const TOPIC_MAP = new Map(TOPICS.map((t) => [t.id, t]));

/**
 * 論点を ID で探す。
 *
 * @param id 論点の ID（"P01" など）
 * @returns 論点。一覧にない ID なら undefined
 */
export function findTopic(id: string): Topic | undefined {
  return TOPIC_MAP.get(id);
}

/**
 * 論点の名前を返す（画面の見出しなどに使う）。
 *
 * @param id 論点の ID
 * @returns 名前。一覧にない ID なら ID をそのまま返す（画面が空にならないように）
 */
export function topicName(id: string): string {
  return TOPIC_MAP.get(id)?.name ?? id;
}
