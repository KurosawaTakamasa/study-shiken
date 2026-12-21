/*
  ================================================================
  Claude Duet で作った G検定の問題（1000問）を、このサイトの問題の形（body・key）に変える
  （npm run content:import-duet-gk -w @study-shiken/cert-content）
  ================================================================
  計画：docs/spec/24-duet-import.md の DI-1（変換）。開発者の依頼「この問題も入れてね」（2026-12-21）。

  ■ 読むもの（読むだけ。直さない）
    docs/import/duet-2026-12-21/gk-1000.json
      1問の形：{ id: "01-001", f: "01 人工知能とは", t: テーマ, lv: "標準"|"応用", q: 問題文,
                 c: 選択肢4つ, a: 正解の番号（0 から）, e: 解説の HTML, g: 図（SVG か HTML の表） }

  ■ 書くもの
    apps/gk/content/questions/body/gk-0424.json 〜 … 問題文（status は "draft"。検証は別の担当がする：DI-2）
    apps/gk/content/questions/key/gk-0424.json  〜 … 正解・解説・シラバスの中項目・factCheck
    apps/gk/public/figures/gk/gk-0424.svg       〜 … 図（g が SVG のとき）
    apps/gk/content/batches/gk-b42.json         〜 … バッチ（1つ 30〜40問ほど。分野ごとにまとめる）
    apps/gk/content/verify/duet-import/report.md    … 変換の記録（入れた数・外した数と理由・分野ごとの数・バッチ）
    apps/gk/content/verify/duet-import/id-map.json  … 元の ID と新しい ID の対応（やり直すときに前の出力を消すのにも使う）

  ■ 変換で決めていること（なぜそうするか）
    1. 外す問題（下の EXCLUDE）
       - 今ある gk-0001〜0423 とテーマ・問い方・正解がほぼ同じもの（開発者の決定：24-duet-import.md 1章の2）。
         候補は、問題文の2文字ずつの重なり（バイグラムの Jaccard 係数）と、正解の用語が同じかで機械で拾い、
         1組ずつ人（変換の担当）が読んで決めた。同じ用語が正解でも、問い方や問う点が違うもの（例：今ある問題は
         「最も不適切」で別の誤りを問う）は入れている。
       - シラバス（2024 第1.4版。docs/research/g-kentei/syllabus.md）の範囲の外のもの。
         古いシラバスの項目（RPA・IoT・自動運転・UI/UX・国際会議など）と、1.3・1.4版で削除されたキーワード
         （ENIAC・ロジック・セオリスト・第五世代コンピュータ・AdaBoost・Swin Transformer・ChatGPT・GPT-n）が正解の決め手のもの。
       - 問題文が「テキスト（市販の本）の説明では」を前提にしているもの（本の中身を知らないと答えが決まらないため。
         21-g-kentei.md 3-2「他者の問題を写さない」）。
    2. 分野とシラバスの中項目（syllabusOf）
       元の 10分野は、このサイトの 10分野（packages/cert-core の GK）とほぼ同じ並び。ただし元の分け方は古いテキストの章の分け方なので、
       中項目に当てたときに別の分野になるもの（例：元の分野5 の「転移学習」→ 6-6、元の分野6 の「データ拡張」→ 5-9）は、
       中項目の分野に合わせて domain を変える（形式チェックが「syllabus の分野 ＝ domain」を求めるため）。
    3. 文の書き方（CLAUDE.md・21-g-kentei.md 3-2）
       - 「、」→「，」（問題文・選択肢・解説。形式チェックが「、」を止める）。
       - 問いの終わりを「どれか。」→「どれですか。」のように、このサイトの言い方にする（polite）。
       - 解説の中の「テキストでは…」など、本への言及の文は消す（読む人には、どの本か分からないため）。
    4. 解説（HTML → 部品。htmlToBlocks）
       <p> → p、<ul><li> → ul、<table> → table（列は 4つまで。多い表は向きを変えるか分ける）、「覚えるコツ」の段落 → point。
       太字 <b> → **…**。<sup>・<sub> → 上つき・下つきの文字（²・ᵢ など。ないものは ^(…)・_…）。ほかのタグは残さない。
       選択肢ごとの説明（ふつうは <li> が誤りの選択肢 3つ分）は、文の重なりで選択肢に当てて choiceNotes にする。
    5. 図
       g が SVG なら、script・外部へのリンク・on〜 の属性を取り除いて apps/gk/public/figures/gk/<ID>.svg に書き、
       解説の部品 { t: "figure", src, alt } を足す（画面は <img> で出す。SVG を HTML として流し込まない：CLAUDE.md のルール7）。
       g が HTML の表なら、画像にせず、解説の table の部品にする（文字のまま出せるほうが、読み上げ・拡大・暗い表示に強いため）。
    6. factCheck
       分野9・10 は形式チェックが factCheck を求める。元のデータには出典がないので、中項目ごとの一次資料
       （syllabus.md 11章で 2026-12-12 に確かめた e-Gov・省庁などの URL）を入れ、checkedOn はその確認日にする。
       **問題ごとの事実はまだ確かめていない**。検証（DI-2）で一次資料と照らし、確かめた日に直す（report.md に書く）。

  ■ やり直し
    もう一度動かすと、前回の id-map.json にある ID のファイルを消してから、作り直す（ほかの問題には触らない）。
*/

import fs from "node:fs";
import path from "node:path";

/** リポジトリのいちばん上（このファイルは packages/cert-content/scripts/ にある） */
const ROOT = path.resolve(import.meta.dirname, "../../..");
const SRC = path.join(ROOT, "docs/import/duet-2026-12-21/gk-1000.json");
const APP = path.join(ROOT, "apps/gk");
const BODY_DIR = path.join(APP, "content/questions/body");
const KEY_DIR = path.join(APP, "content/questions/key");
const BATCH_DIR = path.join(APP, "content/batches");
const FIG_DIR = path.join(APP, "public/figures/gk");
const OUT_DIR = path.join(APP, "content/verify/duet-import");
const ID_MAP = path.join(OUT_DIR, "id-map.json");

/** 新しい問題の ID の始まり（今ある問題は gk-0423 まで）と、バッチの番号の始まり（今あるバッチは gk-b41 まで） */
const FIRST_NO = 424;
const FIRST_BATCH_NO = 42;
/** バッチの大きさの上限（依頼：1バッチ 30〜40問ほど） */
const BATCH_MAX = 40;
/** 分野9・10の factCheck の出どころを確かめた日（docs/research/g-kentei/syllabus.md 11章） */
const SOURCES_CHECKED_ON = "2026-12-12";

/** 元のデータの1問 */
type DuetQuestion = { id: string; f: string; t: string; lv: string; q: string; c: string[]; a: number; e: string; g: string };

/* ----------------------------------------------------------------
   外す問題と理由
   ---------------------------------------------------------------- */

/** 今ある問題とほぼ同じもの（元の ID → 今ある問題の ID） */
const DUPLICATE_OF: Record<string, string> = {
  // 分野1
  "01-001": "gk-0363", "01-006": "gk-0007", "01-009": "gk-0201", "01-016": "gk-0202", "01-029": "gk-0020", "01-030": "gk-0296",
  "01-042": "gk-0362", "01-055": "gk-0010", "01-058": "gk-0010", "01-061": "gk-0199", "01-085": "gk-0198",
  // 分野2
  "02-006": "gk-0015", "02-017": "gk-0197", "02-021": "gk-0018", "02-023": "gk-0294", "02-034": "gk-0017", "02-035": "gk-0029",
  "02-047": "gk-0398", "02-059": "gk-0198", "02-062": "gk-0021", "02-070": "gk-0298", "02-080": "gk-0024", "02-096": "gk-0304",
  "02-099": "gk-0399",
  // 分野3
  "03-015": "gk-0033", "03-033": "gk-0252", "03-046": "gk-0041", "03-051": "gk-0034", "03-062": "gk-0260", "03-082": "gk-0268",
  // 分野4
  "04-001": "gk-0050", "04-017": "gk-0052", "04-033": "gk-0283", "04-040": "gk-0060", "04-061": "gk-0284", "04-068": "gk-0286",
  "04-069": "gk-0384", "04-076": "gk-0279", "04-081": "gk-0272", "04-083": "gk-0051", "04-087": "gk-0053", "04-094": "gk-0376",
  // 分野5
  "05-001": "gk-0027", "05-032": "gk-0168", "05-038": "gk-0099", "05-047": "gk-0173", "05-048": "gk-0174", "05-070": "gk-0221",
  "05-079": "gk-0087", "05-091": "gk-0092", "05-093": "gk-0187",
  // 分野6
  "06-012": "gk-0391", "06-022": "gk-0102", "06-027": "gk-0100", "06-032": "gk-0098", "06-033": "gk-0393", "06-039": "gk-0390",
  "06-040": "gk-0103", "06-046": "gk-0115", "06-050": "gk-0116", "06-052": "gk-0105", "06-063": "gk-0396", "06-064": "gk-0397",
  "06-075": "gk-0110", "06-077": "gk-0398", "06-078": "gk-0113", "06-079": "gk-0229", "06-084": "gk-0117", "06-086": "gk-0094",
  "06-089": "gk-0232", "06-091": "gk-0238", "06-093": "gk-0389", "06-094": "gk-0121", "06-095": "gk-0214", "06-096": "gk-0215",
  // 分野7
  "07-013": "gk-0064", "07-020": "gk-0242", "07-051": "gk-0345", "07-072": "gk-0404", "07-084": "gk-0067",
  // 分野8
  "08-033": "gk-0374", "08-034": "gk-0310", "08-060": "gk-0377", "08-070": "gk-0380", "08-074": "gk-0313", "08-096": "gk-0055",
  // 分野9
  "09-001": "gk-0324", "09-003": "gk-0321", "09-005": "gk-0323", "09-046": "gk-0328", "09-049": "gk-0331", "09-052": "gk-0333",
  "09-056": "gk-0332", "09-062": "gk-0140", "09-071": "gk-0338", "09-088": "gk-0337", "09-099": "gk-0412",
  // 分野10
  "10-001": "gk-0414", "10-009": "gk-0417", "10-014": "gk-0423", "10-015": "gk-0422", "10-021": "gk-0416", "10-042": "gk-0345",
  "10-062": "gk-0350", "10-068": "gk-0349", "10-069": "gk-0354", "10-079": "gk-0357",
};

/** 元のデータの中で重なっているもの（元の ID → 残すほうの元の ID） */
const DUPLICATE_IN_SOURCE: Record<string, string> = {
  "02-071": "02-024", // どちらも Cyc プロジェクトを答えさせる
};

/** シラバスの範囲の外・削除されたキーワード・本を前提にした問題（元の ID → 理由） */
const OUT_OF_SCOPE: Record<string, string> = {
  "01-023": "削除されたキーワード（ENIAC）が正解",
  "01-026": "削除されたキーワード（ロジック・セオリスト）が正解",
  "01-032": "削除されたキーワード（第五世代コンピュータ）が正解",
  "01-041": "削除されたキーワード（ENIAC）の性能の計算",
  "01-094": "シラバス 1.4版にない（代表的な国際会議）",
  "01-095": "シラバス 1.4版にない（代表的な国際会議）",
  "01-096": "シラバス 1.4版にない（代表的な国際会議）",
  "01-097": "シラバス 1.4版にない（代表的な国際会議）",
  "01-098": "シラバス 1.4版にない（代表的な国際会議）",
  "01-099": "シラバス 1.4版にない（代表的な国際会議）",
  "01-100": "シラバス 1.4版にない（代表的な国際会議）",
  "02-093": "削除されたキーワード（ChatGPT・GPT-n）が問いの中心",
  "03-032": "削除されたキーワード（AdaBoost。1.3版で削除）が正解",
  "06-041": "削除されたキーワード（Swin Transformer）が問いの中心",
  "06-055": "削除されたキーワード（GPT-n。1.4版で削除）が問いの中心",
  "07-001": "シラバス 1.4版にない（RPA）",
  "07-002": "シラバス 1.4版にない（IoT）",
  "07-003": "シラバス 1.4版にない（ブロックチェーン）",
  "07-004": "シラバス 1.4版にない（RPA）",
  "07-005": "シラバス 1.4版にない（RPA・IoT が正解の決め手）",
  "07-007": "シラバス 1.4版にない（RPA・IoT・ブロックチェーン）",
  "07-039": "シラバス 1.4版にない（UI）",
  "07-040": "シラバス 1.4版にない（UX）",
  "07-041": "シラバス 1.4版にない（CX）",
  "07-042": "シラバス 1.4版にない（UI・UX・CX）",
  "07-058": "シラバス 1.4版にない（マルチスペクトラム画像）",
  "07-059": "シラバス 1.4版にない（マルチスペクトラム画像）",
  "07-083": "シラバス 1.4版にない（define-by-run）",
  "07-085": "シラバス 1.4版にない（フレームワークと開発元）",
  "07-086": "シラバス 1.4版にない（define-and-run・define-by-run）",
  "07-087": "シラバス 1.4版にない（Kaggle）",
  "07-088": "シラバス 1.4版にない（arXiv）",
  "07-089": "シラバス 1.4版にない（技術者向けの Web サービス）",
  "07-090": "シラバス 1.4版にない（OpenAI Gym）",
  "07-096": "シラバス 1.4版にない（自動運転のレベル）",
  "07-097": "シラバス 1.4版にない（自動運転と法律）",
  "07-098": "シラバス 1.4版にない（自動運転）",
  "07-099": "シラバス 1.4版にない（自動運転のレベル）",
  "07-100": "シラバス 1.4版にない（自動運転と法律）",
  "10-094": "シラバス 1.4版にない（ELSI）",
  "10-097": "シラバス 1.4版にない（コーポレートガバナンスと内部統制）",
  "10-098": "シラバス 1.4版にない（ELSI の由来）",
  "10-099": "シラバス 1.4版にない（バリュー・センシティブ・デザイン）",
  "10-100": "シラバス 1.4版にない（シリアス・ゲーム）",
};

/** 問題文が「テキスト（市販の本）の説明」を前提にしているもの（元の ID → 理由） */
const TEXTBOOK_BASED: Record<string, string> = {
  "05-059": "問題文が「テキストの説明に照らして」",
  "05-095": "問題文が「テキストの説明に合うもの」（転移学習とファインチューニングの分け方は本により違う）",
  "07-010": "問題文が「テキストで示されている…全体像」",
  "07-019": "問題文が「テキストの考え方にそって」",
  "07-044": "問題文が「テキストの考え方にそった対策」",
  "07-045": "問題文が「テキストの考え方から予想される結果」",
  "09-039": "問題文が「テキストの説明にもとづく」",
  "09-065": "問題文が「テキストの説明にもとづく」",
  "10-077": "問題文が「テキストで紹介されているおよその値」（モデルの電力量の数値。7章：性能などの数字は問わない）",
};

/** 外す理由（元の ID → 理由の文）。なければ入れる */
function excludeReason(id: string): string | undefined {
  if (DUPLICATE_OF[id]) return `今ある ${DUPLICATE_OF[id]} とテーマ・問い方・正解がほぼ同じ`;
  if (DUPLICATE_IN_SOURCE[id]) return `元のデータの ${DUPLICATE_IN_SOURCE[id]} とほぼ同じ`;
  return OUT_OF_SCOPE[id] ?? TEXTBOOK_BASED[id];
}

/* ----------------------------------------------------------------
   分野とシラバスの中項目
   ---------------------------------------------------------------- */

/**
 * 元の問題を、シラバスの中項目（gk-5-3 の形）に当てる。
 * 元のテーマ t は「大きな題／小さな題」（分野5〜10）か「題」だけ（分野1〜4）の形。題の言葉で決め、
 * 1つの題に色々な中項目がまざるもの（AI研究の歴史など）は、問題文と正解の言葉でも見る。
 *
 * @param x 元の問題
 * @returns 中項目の ID（分野は ID の2つめの数）
 */
function syllabusOf(x: DuetQuestion): string {
  const [group, sub = ""] = x.t.split("／");
  const text = `${x.q} ${x.c[x.a]}`;
  const has = (re: RegExp) => re.test(group) || re.test(sub);
  switch (x.f.slice(0, 2)) {
    case "01":
      if (/AIの定義|大まかな分類|ロボットとAI効果/.test(group)) return "gk-1-1";
      if (/AI研究の歴史/.test(group)) {
        // ブームの歴史は、どの時代の何を問うかで中項目が分かれる（第1次＝探索・推論、第2次＝知識表現、第3次＝機械学習・深層学習）
        if (/エキスパート|MYCIN|マイシン|DENDRAL|知識/.test(text)) return "gk-2-2";
        if (/ディープラーニング|深層学習|ILSVRC|AlexNet|ImageNet|ヒントン/.test(text)) return "gk-2-4";
        if (/機械学習|ビッグデータ|統計/.test(text)) return "gk-2-3";
        if (/探索|推論|迷路|パズル|チェス|ディープ・?ブルー/.test(text)) return "gk-2-1";
        return "gk-1-2";
      }
      return "gk-1-2"; // AIの問題①〜④（トイ・プロブレム・フレーム問題・チューリングテスト など）
    case "02":
      if (/探索木|迷路|ハノイ|行動計画|ボードゲーム|Mini-Max|ゲームAI/.test(group)) return "gk-2-1";
      if (/エキスパート|意味ネットワーク|オントロジー/.test(group)) return "gk-2-2";
      if (/^機械学習$/.test(group)) return "gk-2-3";
      return "gk-2-4"; // 深層学習・大規模言語モデル・生成AIの新しい論点（1.3版で「生成 AI」が 2-4 のキーワードに）
    case "03":
      if (/半教師あり/.test(group)) return "gk-6-6"; // 半教師あり学習は 6-6 のキーワード
      if (/MLOps/.test(group)) return "gk-7-1";
      if (/クラスタリング|次元削減|トピックモデル|協調フィルタリング/.test(group)) return "gk-3-2";
      if (/強化学習/.test(group)) return "gk-3-3";
      if (/モデルの評価/.test(group)) return "gk-3-4";
      if (/過学習と正則化/.test(group)) return /L1|L2|ラッソ|リッジ|正則化/.test(text) ? "gk-4-4" : "gk-3-4";
      return "gk-3-1"; // 学習の種類・線形回帰・ロジスティック回帰・決定木・アンサンブル・SVM・k近傍法・時系列分析
    case "04":
      if (/パーセプトロン|ハードウェア/.test(group)) return "gk-4-1";
      if (/活性化関数/.test(group)) return "gk-4-2";
      if (/誤差関数/.test(group)) return "gk-4-3";
      if (/過学習に対する/.test(group)) return "gk-4-4";
      if (/誤差逆伝播|勾配消失/.test(group)) return "gk-4-5";
      return "gk-4-6"; // 学習データの投入方法・勾配降下法・最適化手法・ハイパーパラメータ・データの正規化と重みの初期値
    case "05":
      if (/転移学習/.test(group)) return "gk-6-6";
      if (has(/CTC/)) return "gk-6-3";
      if (has(/Image Captioning/)) return "gk-6-7";
      if (/正規化層/.test(group)) return "gk-5-3";
      if (/オートエンコーダ/.test(group)) return "gk-5-8";
      if (/時系列|RNN|LSTM|Seq2Seq/.test(group)) return "gk-5-6";
      if (/Attention|Transformer/.test(group)) return "gk-5-7";
      if (/プーリング層・全結合層/.test(group)) return /全結合|平坦化/.test(sub) && !/GAP/.test(sub) ? "gk-5-1" : "gk-5-4";
      if (/スキップ結合/.test(group)) return /スキップ|ResNet/.test(sub) ? "gk-5-5" : "gk-5-2";
      return "gk-5-2"; // CNNの基本用語・畳み込み層・特徴マップのサイズ計算・CNNの特徴・パラメータ数
    case "06":
      if (/データ拡張/.test(group)) return "gk-5-9";
      if (/音声/.test(group)) return "gk-6-3";
      if (/自然言語処理/.test(group)) return "gk-6-2";
      if (/生成AI・LLM/.test(group)) {
        if (/RLHF/.test(sub)) return "gk-6-4";
        if (/LoRA|重みを変える|In-Context/.test(sub)) return "gk-6-6";
        if (/基盤モデル/.test(sub)) return "gk-6-7";
        return "gk-6-2";
      }
      if (/深層強化学習|ゲームAI|ロボット制御/.test(group)) return "gk-6-4";
      if (/生成モデル/.test(group)) return /VAE/.test(sub) ? "gk-5-8" : "gk-6-5";
      if (/マルチモーダル/.test(group)) return "gk-6-7";
      if (/解釈性/.test(group)) return "gk-6-8";
      if (/軽量化/.test(group)) return "gk-6-9";
      return "gk-6-1"; // 物体認識・軽量・自動設計のモデル・物体検出・セグメンテーション・姿勢推定・Transformer と画像
    case "07":
      if (/開発環境/.test(group) && /GPU/.test(sub)) return "gk-4-1";
      if (/データ収集|データの加工|プライバシー保護/.test(group)) return "gk-7-2";
      return "gk-7-1"; // ビジネス活用・進め方・提供方法・MLOps・体制・開発手法・外部連携・開発環境・アセスメント
    case "08":
      return "gk-8-1";
    case "09":
      if (/個人情報/.test(group)) return "gk-9-1";
      if (/著作権/.test(group)) return "gk-9-2";
      if (/特許法・不正競争防止法/.test(group)) return /不正競争|営業秘密|限定提供|侵害/.test(sub) ? "gk-9-4" : "gk-9-3";
      if (/知的財産権/.test(group)) return /秘密保持/.test(sub) ? "gk-9-6" : "gk-9-3";
      if (/独占禁止法/.test(group)) return "gk-9-5";
      if (/AIサービス提供契約/.test(group)) return "gk-9-7";
      return "gk-9-6"; // AI開発委託契約・データ契約に関する雛形
    case "10":
      if (/プライバシー/.test(group)) return "gk-10-2";
      if (/公平性/.test(group)) return "gk-10-3";
      if (/安全性とセキュリティ/.test(group)) return "gk-10-4";
      if (/悪用と民主主義/.test(group)) return /フィルターバブル|エコーチェンバー/.test(sub) ? "gk-10-7" : "gk-10-5";
      if (/説明責任・透明性/.test(group)) return "gk-10-6";
      if (/環境保全と労働政策/.test(group)) return /電力|水/.test(sub) ? "gk-10-8" : "gk-10-9";
      if (/その他の重要な価値/.test(group)) return "gk-10-10";
      if (/AIガバナンス|クライシス/.test(group)) return "gk-10-11";
      return "gk-10-1"; // 国内外のガイドライン・最新のルール・AI倫理とAIガバナンス
  }
  throw new Error(`分野が分かりません：${x.id} ${x.f}`);
}

/* ----------------------------------------------------------------
   分野9・10の出どころ（syllabus.md 11章の一次資料）
   ---------------------------------------------------------------- */

const LAW = {
  appi: "https://laws.e-gov.go.jp/law/415AC0000000057",
  ppc: "https://www.ppc.go.jp/personalinfo/legal/",
  gdpr: "https://eur-lex.europa.eu/eli/reg/2016/679/oj",
  copyright: "https://laws.e-gov.go.jp/law/345AC0000000048",
  bunka: "https://www.bunka.go.jp/seisaku/chosakuken/aiandcopyright.html",
  patent: "https://laws.e-gov.go.jp/law/334AC0000000121",
  unfair: "https://laws.e-gov.go.jp/law/405AC0000000047",
  antimonopoly: "https://laws.e-gov.go.jp/law/322AC0000000054",
  contractAi: "https://www.meti.go.jp/policy/mono_info_service/connected_industries/sharing_and_utilization/20200619002.pdf",
  contractData: "https://www.meti.go.jp/policy/mono_info_service/connected_industries/sharing_and_utilization/20200619001.pdf",
  aiGuideline: "https://www.soumu.go.jp/main_content/001002576.pdf",
  camera: "https://www.soumu.go.jp/menu_news/s-news/01kiban18_01000152.html",
  aiAct: "https://eur-lex.europa.eu/eli/reg/2024/1689/oj",
  aiPromotion: "https://laws.e-gov.go.jp/law/507AC0000000053",
  nistRmf: "https://www.nist.gov/itl/ai-risk-management-framework",
};

/**
 * 分野9・10の問題の factCheck の出どころ（中項目ごとの一次資料。問題の言葉で足すものもある）。
 * @returns URL の並び（技術の分野は空）
 */
function sourcesOf(syllabus: string, x: DuetQuestion): string[] {
  const text = `${x.t} ${x.q} ${x.c.join(" ")}`;
  const out: string[] = [];
  if (syllabus === "gk-9-1") out.push(LAW.appi, LAW.ppc);
  else if (syllabus === "gk-9-2") out.push(LAW.copyright, LAW.bunka);
  else if (syllabus === "gk-9-3") out.push(LAW.patent);
  else if (syllabus === "gk-9-4") out.push(LAW.unfair);
  else if (syllabus === "gk-9-5") out.push(LAW.antimonopoly);
  else if (syllabus === "gk-9-6" || syllabus === "gk-9-7") out.push(/データ契約|データの権利|データ共用|データ提供|データ創出/.test(text) ? LAW.contractData : LAW.contractAi);
  else if (syllabus.startsWith("gk-10-")) {
    out.push(LAW.aiGuideline);
    if (syllabus === "gk-10-2" && /カメラ/.test(text)) out.push(LAW.camera);
    if (/AI推進法/.test(text)) out.push(LAW.aiPromotion);
    if (/NIST/.test(text)) out.push(LAW.nistRmf);
  }
  if (out.length > 0) {
    if (/GDPR/.test(text)) out.push(LAW.gdpr);
    if (/EU ?AI ?法|AI ?Act|欧州.{0,4}AI.{0,4}(法|規則)/.test(text)) out.push(LAW.aiAct);
  }
  return [...new Set(out)];
}

/* ----------------------------------------------------------------
   文の書き方
   ---------------------------------------------------------------- */

/** 「、」→「，」（問題文・解説は「，」「。」。CLAUDE.md の文章の書き方） */
const comma = (s: string) => s.replaceAll("、", "，");

/**
 * 問いの終わりを、このサイトの言い方（です・ます）にする。
 * 例：「最も適切なものはどれか。」→「最も適切なものはどれですか。」、「何というか。」→「何といいますか。」
 * 当てはまらない形は、そのまま残す（形式チェックは問いの終わり方を見ないので、検証のときに直せばよい）。
 */
function politeEnding(q: string): string {
  const m = /^(.*?)か。?(\s*)$/s.exec(q);
  if (!m) return q;
  const stem = m[1];
  const rules: [RegExp, string][] = [
    [/時代だった$/, "時代でした"],
    [/という$/, "といいます"],
    [/と呼ぶ$/, "と呼びます"],
    [/と呼ばれる$/, "と呼ばれます"],
    [/どうなりやすい$/, "どうなりやすいです"],
    [/すればよい$/, "すればよいです"],
    [/考えられた$/, "考えられました"],
    [/なる$/, "なります"],
    [/される$/, "されます"],
    [/いえる$/, "いえます"],
    [/増える$/, "増えます"],
    [/合う$/, "合います"],
    [/する$/, "します"],
    [/(どれ|だれ|どこ|いくつ|いくら|いつまで|何[^をがはにでとの、，。\s]{0,5}|大会|説明|略)$/, "$1です"],
  ];
  for (const [re, to] of rules) if (re.test(stem)) return `${stem.replace(re, to)}か。`;
  return q;
}

/** 本（市販のテキスト）に触れている言い方。この言い方を含む文は解説から消す */
const TEXTBOOK_REF =
  /テキスト(では|でも[「、，]|も\d|の(言い方|例|例題|図|説明|定義|キーワード|ポイント|言葉|まとめ|「|とおり|対策|考え方|ように)|に(も|は)|にある|によると|どおり|とのつながり|（\d|で(扱う|使われ|示され|紹介|いう|も「))/;
/** 「テキスト」が「文章のデータ」の意味でだけ使われていて、本への言及の文を消してはいけない問題 */
const TEXT_DATA_ONLY = new Set(["06-007"]);

/** 上つき・下つきに変えられる文字 */
const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "−": "⁻", "-": "⁻", "+": "⁺", n: "ⁿ", i: "ⁱ", k: "ᵏ", t: "ᵗ", x: "ˣ", T: "ᵀ" };
const SUB: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", i: "ᵢ", j: "ⱼ", k: "ₖ", n: "ₙ", t: "ₜ", x: "ₓ" };

/**
 * <sup>・<sub> の中身を、上つき・下つきの文字にする。全部の文字が変えられないときは ^(…)・_… の形にする
 * （21-g-kentei.md 8章 Q6：式は本文の文字だけで書く）。
 */
function scriptText(inner: string, map: Record<string, string>, mark: "^" | "_"): string {
  const chars = [...inner];
  if (chars.every((ch) => map[ch])) return chars.map((ch) => map[ch]).join("");
  return /^[A-Za-z0-9]+$/.test(inner) && mark === "_" ? `_${inner}` : `${mark}(${inner})`;
}

/** HTML の文字参照（&lt; など）を文字にもどす */
function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&");
}

/**
 * HTML の切れはしを、文字だけにする（太字は **…** にする。ほかのタグは消す）。
 * @param html HTML の切れはし
 * @param opts.bold 太字を ** で残すか（表のマスなどでは残さない）
 * @param opts.br <br> を何に変えるか
 */
function inlineText(html: string, opts: { bold?: boolean; br?: string } = {}): string {
  let s = html
    .replace(/<sup>(.*?)<\/sup>/gs, (_, t) => scriptText(decodeEntities(t.replace(/<[^>]+>/g, "")), SUP, "^"))
    .replace(/<sub>(.*?)<\/sub>/gs, (_, t) => scriptText(decodeEntities(t.replace(/<[^>]+>/g, "")), SUB, "_"))
    .replace(/<br\s*\/?>/gi, opts.br ?? " ")
    .replace(/<\/?(b|strong)>/gi, opts.bold === false ? "" : "**")
    .replace(/<[^>]+>/g, "");
  s = decodeEntities(s);
  // 太字が並んでできた「****」は、つながった1つの太字にする。中身が空の太字（** **）は消す
  s = s.replace(/\*\*\*\*/g, "").replace(/\*\*\s*\*\*/g, " ");
  return s.replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").trim();
}

/**
 * 本への言及の文を消す。かっこの中だけのものは、かっこごと消す。
 * @returns 消したあとの文（全部消えたら空）
 */
function dropTextbookRefs(s: string, srcId: string, counter: { n: number }): string {
  if (TEXT_DATA_ONLY.has(srcId) || !s.includes("テキスト")) return s;
  let out = s.replace(/[（(][^（）()]*テキスト[^（）()]*[）)]/g, (m) => (TEXTBOOK_REF.test(m) || /テキスト(の例|では|も|に)/.test(m) ? (counter.n++, "") : m));
  // 文（「。」までのかたまり）ごとに見る。太字の印が文をまたぐと壊れるので、消した文に ** があれば数をそろえる
  const sentences = out.match(/[^。]*(。|$)/g) ?? [out];
  out = sentences
    .filter((t) => {
      if (t && TEXTBOOK_REF.test(t)) {
        counter.n++;
        return false;
      }
      return true;
    })
    .join("");
  if ((out.match(/\*\*/g) ?? []).length % 2 === 1) out = out.replace(/\*\*(?!.*\*\*)/s, "");
  return out.trim();
}

/* ----------------------------------------------------------------
   解説の HTML → 部品
   ---------------------------------------------------------------- */

type Block =
  | { t: "p" | "h" | "point"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "table"; head: string[]; rows: string[][]; caption?: string }
  | { t: "figure"; src: string; alt: string };

/** 表の列の数の上限（packages/aif-core の TABLE_COLS） */
const TABLE_MAX_COLS = 4;

/**
 * HTML の表を、解説の table の部品にする（列が多いときは、向きを変えるか、1列めを残して分ける）。
 * @returns 表の部品の並び（ふつうは1つ）
 */
function tableBlocks(html: string): Block[] {
  const caption = /<caption>(.*?)<\/caption>/s.exec(html)?.[1];
  const rows = [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map((m) =>
    [...m[1].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map((c) => comma(inlineText(c[1], { bold: false, br: " " }))),
  );
  if (rows.length < 2) return [];
  const width = Math.max(...rows.map((r) => r.length));
  const grid = rows.map((r) => [...r, ...Array<string>(width - r.length).fill("")]);
  const make = (g: string[][], cap?: string): Block => ({
    t: "table",
    head: g[0].map((h, i) => (h.trim() ? h : i === 0 ? "項目" : "－")),
    rows: g.slice(1),
    ...(cap ? { caption: cap } : {}),
  });
  const cap = caption ? comma(inlineText(caption, { bold: false })) : undefined;
  if (width <= TABLE_MAX_COLS) return [make(grid, cap)];
  // 行が少なければ、向きを変える（行と列を入れかえる）と 4列におさまる
  if (grid.length <= TABLE_MAX_COLS) return [make(grid[0].map((_, j) => grid.map((r) => r[j])), cap)];
  // それでも多いときは、1列め（見出しの列）を残して、3列ずつに分ける
  const out: Block[] = [];
  for (let j = 1; j < width; j += TABLE_MAX_COLS - 1) out.push(make(grid.map((r) => [r[0], ...r.slice(j, j + TABLE_MAX_COLS - 1)]), cap));
  return out;
}

/** 「覚えるコツ」などの段落（point にする）の頭の言葉 */
const POINT_HEAD = /^\*\*(覚えるコツ|コツ|ポイント|覚え方)[：:]?\*\*[：:]?\s*/;

/**
 * 解説の HTML を部品の並びにする。
 * @returns 部品の並び（図の部品は、呼び出す側が足す）
 */
function htmlToBlocks(html: string, srcId: string, counter: { n: number }): Block[] {
  const blocks: Block[] = [];
  const re = /<p>(.*?)<\/p>|<ul>(.*?)<\/ul>|(?:<div[^>]*>\s*)?(<table.*?<\/table>)(?:\s*<\/div>)?/gs;
  let last = 0;
  const pushText = (raw: string) => {
    // <br> で分けた行は、それぞれ別の段落にする（段落の中の改行は画面でつながってしまうため）
    for (const line of inlineText(raw, { br: "\n" }).split("\n")) {
      const t = dropTextbookRefs(line.trim(), srcId, counter);
      if (!t || t === "**" || /^\*\*\s*\*\*$/.test(t)) continue;
      const head = /^\*\*(ほかの選択肢|他の選択肢)\*\*[：:]?$/.exec(t);
      if (head) blocks.push({ t: "h", text: head[1] });
      else if (POINT_HEAD.test(t)) {
        const rest = t.replace(POINT_HEAD, "").trim();
        if (rest) blocks.push({ t: "point", text: rest });
      } else blocks.push({ t: "p", text: t });
    }
  };
  for (const m of html.matchAll(re)) {
    const between = html.slice(last, m.index).replace(/<[^>]+>/g, "").trim();
    if (between) pushText(between);
    last = m.index + m[0].length;
    if (m[1] !== undefined) pushText(m[1]);
    else if (m[2] !== undefined) {
      const items = [...m[2].matchAll(/<li>(.*?)<\/li>/gs)]
        .map((li) => dropTextbookRefs(inlineText(li[1], { br: " " }), srcId, counter))
        .filter((t) => t && t !== "**");
      if (items.length > 0) blocks.push({ t: "ul", items });
    } else if (m[3] !== undefined) blocks.push(...tableBlocks(m[3]));
  }
  const tail = html.slice(last).replace(/<[^>]+>/g, "").trim();
  if (tail) pushText(html.slice(last));
  return blocks.map((b) => commaBlock(b));
}

/** 部品の中の文の「、」を「，」にする */
function commaBlock(b: Block): Block {
  if (b.t === "ul") return { ...b, items: b.items.map(comma) };
  if (b.t === "table" || b.t === "figure") return b;
  return { ...b, text: comma(b.text) };
}

/* ----------------------------------------------------------------
   選択肢ごとの説明（choiceNotes）
   ---------------------------------------------------------------- */

const LABELS = ["A", "B", "C", "D"] as const;

/** 2文字ずつのかたまりの集まり（文の似ている度合いを見るため） */
function bigrams(s: string): Set<string> {
  const t = s.replace(/[\s，、。．.,「」（）()？?：:・/／*―－-]/g, "");
  const out = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
}

/** 選択肢の文が、説明の文にどれだけ含まれているか（選択肢の側から見た重なりの割合） */
function coverage(choice: string, note: string): number {
  const a = bigrams(choice);
  if (a.size === 0) return note.includes(choice) ? 1 : 0;
  const b = bigrams(note);
  let n = 0;
  for (const g of a) if (b.has(g)) n++;
  return n / a.size;
}

/** 並びの順列（4つまでなので全部ためしてよい） */
function permutations<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}

/** 箇条書きの項目を、ある選択肢の説明とみなす重なりの下限（選択肢の文の 2文字のかたまりのうち、項目に出てくる割合） */
const MIN_COVERAGE = 0.25;

/** 問いが「適切でないもの・誤っているもの」を選ばせる形か */
const NEGATIVE_Q = /適切でない|不適切|誤って|含まれない|あたらない|当たらない|ふさわしくない|正しくない|適していない|適さない|でないもの/;

/**
 * 選択肢ごとの説明を作る。
 *   正解 … 解説の最初の段落（「正解は…です。」の文を除いた最初の2文）
 *   ほか … 選択肢ごとの箇条書き（<li>）を、文の重なりで選択肢に当てる。当てられない選択肢は、決まった文で補う
 * @returns choiceNotes と、決まった文で補った数
 */
function choiceNotesOf(x: DuetQuestion, blocks: Block[]): { notes: [string, string][]; filled: number } {
  const plain = (s: string) => s.replaceAll("**", "").trim();
  const firstSentences = (s: string, n: number) => (plain(s).match(/[^。]+。?/g) ?? []).slice(0, n).join("").trim();
  const notes: Record<number, string> = {};

  // 正解：最初の段落から「正解は…です。」「正解の理由：」などの頭を除く
  const ps = blocks.filter((b): b is { t: "p"; text: string } => b.t === "p");
  for (const p of ps) {
    // 「正解の理由：…」は頭の言葉だけ、「正解は「…」です。」は文ごと除く（選択肢の文のくり返しなので）
    const head = plain(p.text);
    const t = (/^(正解の理由|解説)[^：:。]{0,20}[：:]/.test(head)
      ? head.replace(/^(正解の理由|解説)[^：:。]{0,20}[：:]\s*/, "")
      : head.replace(/^正解(は|：|:|（)[^。]{0,120}?。/, "")
    ).trim();
    if (t.length >= 8) {
      notes[x.a] = firstSentences(t, 2);
      break;
    }
  }

  // ほかの選択肢：最初の箇条書きの項目を当てる
  const ul = blocks.find((b): b is { t: "ul"; items: string[] } => b.t === "ul");
  const others = x.c.map((_, i) => i).filter((i) => i !== x.a);
  if (ul) {
    const items = ul.items.map(plain);
    const targets = items.length >= 4 ? x.c.map((_, i) => i) : others;
    // 選択肢の数と項目の数のうち、少ないほうに合わせて、重なりの合計が最大になる組を選ぶ（順番が合うものを少し優先する）
    let best: { score: number; pairs: [number, number][] } = { score: -1, pairs: [] };
    const k = Math.min(items.length, targets.length);
    const pickSets = (arr: number[], size: number): number[][] =>
      size === 0 ? [[]] : arr.flatMap((v, i) => pickSets(arr.slice(i + 1), size - 1).map((r) => [v, ...r]));
    for (const itemSet of pickSets(items.map((_, i) => i), k))
      for (const perm of permutations(pickSets(targets, k).flat().length ? targets : []).map((p) => p.slice(0, k))) {
        let score = 0;
        const pairs: [number, number][] = [];
        itemSet.forEach((it, j) => {
          score += coverage(x.c[perm[j]], items[it]) + (perm[j] === targets[it] ? 0.05 : 0);
          pairs.push([it, perm[j]]);
        });
        if (score > best.score) best = { score, pairs };
      }
    // 組にしても、項目がその選択肢のことを書いていなければ使わない（計算の途中の式を並べた箇条書きなどがあるため）。
    // 選択肢の文が項目に十分含まれているか、項目が「…」でくくって引いた言葉が選択肢の中にあれば、その選択肢の説明とみなす
    // ほかに、項目の中の「…」の言葉が選択肢とよく重なるとき（言い方を縮めて引いているもの）や、
    // ほかの選択肢よりはっきりこの選択肢に近いとき（2倍以上）も、その選択肢の説明とみなす
    const quotes = (s: string) => [...s.matchAll(/「([^「」]{2,})」/g)].map((m) => m[1]);
    const about = (ci: number, item: string) => {
      const cov = coverage(x.c[ci], item);
      if (cov >= MIN_COVERAGE) return true;
      if (quotes(item).some((q) => coverage(q, x.c[ci]) >= 0.6)) return true;
      const rival = Math.max(...x.c.map((c, j) => (j === ci ? 0 : coverage(c, item))));
      return cov >= 0.12 && cov >= rival * 2;
    };
    for (const [it, ci] of best.pairs) if (about(ci, items[it]) && (notes[ci] === undefined || ci !== x.a)) notes[ci] = items[it];
  }

  // 当てられなかった選択肢は、問いの向きに合わせた決まった文で補う
  let filled = 0;
  const negative = NEGATIVE_Q.test(x.q);
  x.c.forEach((c, i) => {
    if (notes[i]) return;
    filled++;
    // 数の選択肢（計算の問題）は「計算の結果と合うか」で書く
    const numeric = /^[\d.,，\s％%万円人件個回通り倍ビット点年秒枚日℃−\-+×÷/()（）≒約およそ]+$/.test(c);
    if (i === x.a) notes[i] = numeric ? "計算の結果と合うので，これが正解です。" : negative ? "この選択肢の内容が誤っているので，これが正解です。" : "問いの条件に合う説明なので，これが正解です。";
    else if (numeric) notes[i] = "計算の結果と合わないので，正解ではありません。";
    else notes[i] = negative ? "正しい内容なので，問いの「適切でないもの」にはあたりません。" : "問いの条件に合わないので，正解ではありません。";
  });
  return { notes: x.c.map((_, i) => [LABELS[i], comma(notes[i])] as [string, string]), filled };
}

/* ----------------------------------------------------------------
   図（SVG）
   ---------------------------------------------------------------- */

/**
 * SVG から、画像として読むときに要らないもの・危ないものを取り除く。
 * <img> で読んだ SVG はブラウザがプログラムを動かさないが、ファイルを直接開かれたときのためにも消しておく。
 * @returns きれいにした SVG と、取り除いたものの数
 */
function sanitizeSvg(svg: string): { svg: string; removed: number } {
  let removed = 0;
  const count = (re: RegExp, s: string) => (s.match(re) ?? []).length;
  let s = svg.trim();
  for (const re of [/<script\b[\s\S]*?<\/script\s*>/gi, /<foreignObject\b[\s\S]*?<\/foreignObject\s*>/gi, /<(iframe|object|embed)\b[\s\S]*?(<\/\1\s*>|\/>)/gi]) {
    removed += count(re, s);
    s = s.replace(re, "");
  }
  // on〜 の属性（onclick・onload など。読み込んだときなどにプログラムを動かす）
  removed += count(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, s);
  s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "");
  // 外へのリンク（href・xlink:href の値が # で始まらないもの）と、外を指す url(…)
  removed += count(/\s(xlink:)?href\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, s);
  s = s.replace(/\s(xlink:)?href\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, "");
  removed += count(/url\(\s*['"]?(?!#)[^)]*\)/gi, s);
  s = s.replace(/url\(\s*['"]?(?!#)[^)]*\)/gi, "none");
  // いちばん外の <svg> の style（ページに埋めこむための幅の指定）を外し、viewBox の大きさを width・height にする
  // （<img> で出すとき、画像の本来の大きさと縦横の比が分かるように）
  s = s.replace(/<svg\b[^>]*>/, (tag) => {
    let t = tag.replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/, "");
    if (!/\sxmlns=/.test(t)) t = t.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    const vb = /viewBox\s*=\s*"\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/.exec(t);
    if (vb && !/\swidth=/.test(t)) t = t.replace("<svg", `<svg width="${vb[1]}" height="${vb[2]}"`);
    return t;
  });
  return { svg: `${s}\n`, removed };
}

/** SVG の代わりの文（aria-label。なければ <title>。どちらもなければテーマから作る） */
function svgAlt(svg: string, topic: string): string {
  const label = /<svg\b[^>]*\saria-label\s*=\s*"([^"]+)"/.exec(svg)?.[1] ?? /<title>(.*?)<\/title>/s.exec(svg)?.[1];
  return comma(decodeEntities(label ?? `${topic}の図`).trim());
}

/* ----------------------------------------------------------------
   本体
   ---------------------------------------------------------------- */

type Converted = { src: DuetQuestion; domain: number; syllabus: string; body: Record<string, unknown>; key: Record<string, unknown>; svg?: string };

function main(): void {
  const source = JSON.parse(fs.readFileSync(SRC, "utf8")) as DuetQuestion[];
  const byId = new Map(source.map((x) => [x.id, x]));
  // 外す一覧に書いた ID が本当にあるか（打ちまちがいで、外したつもりの問題が入るのを防ぐ）
  for (const id of [...Object.keys(DUPLICATE_OF), ...Object.keys(DUPLICATE_IN_SOURCE), ...Object.keys(OUT_OF_SCOPE), ...Object.keys(TEXTBOOK_BASED)])
    if (!byId.has(id)) throw new Error(`外す一覧の ID が元のデータにありません：${id}`);
  for (const [id, eid] of Object.entries(DUPLICATE_OF))
    if (!fs.existsSync(path.join(BODY_DIR, `${eid}.json`))) throw new Error(`${id} の重なりの相手 ${eid} がありません`);

  // 前回の出力を消す（id-map.json にある新しい ID のファイルとバッチだけ）
  if (fs.existsSync(ID_MAP)) {
    const prev = JSON.parse(fs.readFileSync(ID_MAP, "utf8")) as { questions: Record<string, string>; batches: string[] };
    for (const id of Object.values(prev.questions)) {
      for (const f of [path.join(BODY_DIR, `${id}.json`), path.join(KEY_DIR, `${id}.json`), path.join(FIG_DIR, `${id}.svg`)]) fs.rmSync(f, { force: true });
    }
    for (const b of prev.batches) fs.rmSync(path.join(BATCH_DIR, `${b}.json`), { force: true });
  }
  // 新しい ID が今ある問題とぶつからないか（ほかの担当が先に gk-0424 などを作っていたら止める）
  const taken = fs.readdirSync(BODY_DIR).filter((f) => /^gk-\d{4}\.json$/.test(f) && Number(f.slice(3, 7)) >= FIRST_NO);
  if (taken.length > 0) throw new Error(`gk-${FIRST_NO} 以降の問題がすでにあります：${taken.slice(0, 5).join("・")}`);

  const excluded: { id: string; reason: string }[] = [];
  const converted: Converted[] = [];
  const stats = { textbookRefs: { n: 0 }, filledNotes: 0, filledQuestions: [] as string[], svgRemoved: 0, svg: 0, tables: 0, splitTables: 0, codeQuestions: [] as string[] };

  for (const x of source) {
    const reason = excludeReason(x.id);
    if (reason) {
      excluded.push({ id: x.id, reason });
      continue;
    }
    const syllabus = syllabusOf(x);
    const domain = Number(syllabus.split("-")[1]);
    const topic = comma((x.t.split("／")[1] ?? x.t).trim());

    // 問題文：<br> は改行に、ほかのタグは消す。問いの終わりを「です・ます」に
    // 問いの文は、組み合わせの問題などでは (a)〜(c) の行の前にあるので、行ごとに見る
    // 問題の中身として HTML の記述を見せる行（例：<div property="author">…</div>）は、文ではなくコードのかたまり（code）にする。
    // 文の中にタグの形の文字を残さないためと、等幅でそのまま見せるため
    const lines = inlineText(x.q, { bold: false, br: "\n" }).split("\n");
    const codeLines = lines.filter((l) => /^<[a-z][^>]*>.*<\/[a-z]+>$/i.test(l.trim()));
    const question = comma(
      lines
        .filter((l) => !codeLines.includes(l))
        .map((line) => (/か。?$/.test(line) ? politeEnding(line) : line))
        .join("\n"),
    );
    if (codeLines.length > 0) stats.codeQuestions.push(x.id);
    const choices = x.c.map((c) => comma(inlineText(c, { bold: false })));

    // 解説
    const blocks = htmlToBlocks(x.e, x.id, stats.textbookRefs);
    const { notes, filled } = choiceNotesOf(x, blocks);
    if (filled > 0) {
      stats.filledNotes += filled;
      stats.filledQuestions.push(x.id);
    }
    // 図：SVG は画像のファイル、表は table の部品。解説の最初の段落（正解の説明）のすぐあとに置く
    let svg: string | undefined;
    const figBlocks: Block[] = [];
    const g = x.g.trim();
    if (g.startsWith("<svg")) {
      const r = sanitizeSvg(g);
      svg = r.svg;
      stats.svgRemoved += r.removed;
      stats.svg++;
      figBlocks.push({ t: "figure", src: "", alt: svgAlt(g, topic) }); // src は ID が決まってから入れる
    } else if (/^(<div[^>]*>\s*)?<table/.test(g)) {
      const t = tableBlocks(g);
      stats.tables++;
      if (t.length > 1) stats.splitTables++;
      figBlocks.push(...t);
    } else if (g) throw new Error(`${x.id}：図の形が分かりません：${g.slice(0, 40)}`);
    const firstP = blocks.findIndex((b) => b.t === "p");
    blocks.splice(firstP + 1, 0, ...figBlocks);

    const explanation = blocks
      .flatMap((b) => (b.t === "p" || b.t === "point" ? [b.text] : b.t === "ul" ? b.items : []))
      .join("\n")
      .replaceAll("**", "");
    const sources = sourcesOf(syllabus, x);
    converted.push({
      src: x,
      domain,
      syllabus,
      svg,
      body: {
        id: "",
        exam: "gk",
        domain,
        topic,
        level: x.lv === "標準" ? "basic" : "advanced",
        status: "draft",
        question,
        ...(codeLines.length > 0 ? { code: { lang: "text", text: codeLines.join("\n") } } : {}),
        choices,
        answerCount: 1,
      },
      key: {
        id: "",
        answer: [LABELS[x.a]],
        explanation,
        expl: blocks,
        choiceNotes: notes,
        syllabus,
        ...(sources.length > 0 ? { factCheck: { checkedOn: SOURCES_CHECKED_ON, sources } } : {}),
      },
    });
  }

  // 並べ方：分野の順 → 中項目の順 → 元の ID の順。分野ごとにバッチに分ける
  const synNo = (s: string) => s.split("-").slice(1).map(Number);
  converted.sort((a, b) => {
    const [ad, ai] = synNo(a.syllabus);
    const [bd, bi] = synNo(b.syllabus);
    return ad - bd || ai - bi || a.src.id.localeCompare(b.src.id);
  });
  const idMap: Record<string, string> = {};
  converted.forEach((c, i) => {
    const id = `gk-${String(FIRST_NO + i).padStart(4, "0")}`;
    idMap[c.src.id] = id;
    c.body.id = id;
    c.key.id = id;
    for (const b of c.key.expl as Block[]) if (b.t === "figure") b.src = `/figures/gk/${id}.svg`;
  });

  // バッチ：分野ごとに、BATCH_MAX を超えない大きさで均等に分ける
  const batches: { name: string; domain: number; ids: string[] }[] = [];
  let batchNo = FIRST_BATCH_NO;
  for (let d = 1; d <= 10; d++) {
    const ids = converted.filter((c) => c.domain === d).map((c) => c.body.id as string);
    if (ids.length === 0) continue;
    // 40問を超えないいちばん少ない数に分ける（85問なら 3つ＝28〜29問ずつ）
    const k = Math.max(1, Math.ceil(ids.length / BATCH_MAX));
    for (let j = 0; j < k; j++) {
      const part = ids.slice(Math.round((ids.length * j) / k), Math.round((ids.length * (j + 1)) / k));
      batches.push({ name: `gk-b${batchNo++}`, domain: d, ids: part });
    }
  }

  // 書き出し
  fs.mkdirSync(FIG_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
  for (const c of converted) {
    const id = c.body.id as string;
    fs.writeFileSync(path.join(BODY_DIR, `${id}.json`), json(c.body));
    fs.writeFileSync(path.join(KEY_DIR, `${id}.json`), json(c.key));
    if (c.svg) fs.writeFileSync(path.join(FIG_DIR, `${id}.svg`), c.svg);
  }
  for (const b of batches) fs.writeFileSync(path.join(BATCH_DIR, `${b.name}.json`), json({ name: b.name, questionIds: b.ids }));
  fs.writeFileSync(ID_MAP, json({ source: "docs/import/duet-2026-12-21/gk-1000.json", questions: idMap, batches: batches.map((b) => b.name) }));
  fs.writeFileSync(path.join(OUT_DIR, "report.md"), report(source.length, converted, excluded, batches, idMap, stats));

  console.log(`入れた：${converted.length}問（${converted[0]?.body.id}〜${converted.at(-1)?.body.id}）、外した：${excluded.length}問、バッチ：${batches.length}（${batches[0]?.name}〜${batches.at(-1)?.name}）`);
  console.log(`図：SVG ${stats.svg}（取り除いたもの ${stats.svgRemoved}）・表 ${stats.tables}（分けた表 ${stats.splitTables}）。本への言及を消した文：${stats.textbookRefs.n}。決まった文で補った選択肢の説明：${stats.filledNotes}（${stats.filledQuestions.length}問）`);
}

/* ----------------------------------------------------------------
   変換の記録（report.md）
   ---------------------------------------------------------------- */

const DOMAIN_NAMES = ["", "人工知能とは", "人工知能をめぐる動向", "機械学習の概要", "ディープラーニングの概要", "ディープラーニングの要素技術", "ディープラーニングの応用例", "AIの社会実装に向けて", "AIに必要な数理・統計知識", "AIに関する法律と契約", "AI倫理・AIガバナンス"];

function report(
  total: number,
  converted: Converted[],
  excluded: { id: string; reason: string }[],
  batches: { name: string; domain: number; ids: string[] }[],
  idMap: Record<string, string>,
  stats: { textbookRefs: { n: number }; filledNotes: number; filledQuestions: string[]; svgRemoved: number; svg: number; tables: number; splitTables: number; codeQuestions: string[] },
): string {
  const L: string[] = [];
  const dupN = excluded.filter((e) => e.reason.startsWith("今ある") || e.reason.startsWith("元のデータの")).length;
  const scopeN = excluded.filter((e) => e.reason.startsWith("シラバス") || e.reason.startsWith("削除された")).length;
  const bookN = excluded.length - dupN - scopeN;
  L.push("# Claude Duet の G検定 1000問の取り込み（DI-1 変換）の記録", "");
  L.push("- 計画：docs/spec/24-duet-import.md（DI-1）。元のデータ：docs/import/duet-2026-12-21/gk-1000.json（読むだけ）");
  L.push("- 変換のスクリプト：packages/cert-content/scripts/import-duet-gk.ts（`npm run content:import-duet-gk -w @study-shiken/cert-content`。やり直すと前回の出力を消して作り直す）");
  L.push("- 元の ID と新しい ID の対応：id-map.json（このフォルダ）");
  L.push(`- 状態：すべて **draft**。検証（DI-2：別の担当が body だけで解いて照らす）はまだ`, "");
  L.push("## 1. 数", "");
  L.push("| | 数 |", "| --- | --- |");
  L.push(`| 元のデータ | ${total} |`, `| **入れた** | **${converted.length}**（${converted[0]?.body.id}〜${converted.at(-1)?.body.id}） |`);
  L.push(`| 外した（計） | ${excluded.length} |`, `| 　うち 今ある問題・元のデータの中で重なる | ${dupN} |`, `| 　うち シラバス 1.4版の範囲外・削除されたキーワード | ${scopeN} |`, `| 　うち 問題文が本（テキスト）の説明を前提 | ${bookN} |`, "");
  L.push(`- 図：SVG ${stats.svg} 個を apps/gk/public/figures/gk/<ID>.svg に書き出した（script・外部リンク・on〜 属性は ${stats.svgRemoved} 個。元のデータにはなかった）。HTML の表 ${stats.tables} 個は画像にせず解説の table の部品にした（4列を超える表 ${stats.splitTables} 個は分けた）。`);
  L.push(`- 解説の中の本（「テキストでは…」）への言及の文・かっこを ${stats.textbookRefs.n} か所消した。`);
  if (stats.codeQuestions.length > 0)
    L.push(`- 問題文の中の HTML の記述（問題の中身として見せるもの）は、コードのかたまり（code。text）にした：${stats.codeQuestions.map((id) => idMap[id]).join("・")}`);
  L.push(`- 選択肢ごとの説明（choiceNotes）は解説の箇条書きを選択肢に当てて作った。当てられず決まった文で補った選択肢：${stats.filledNotes}（${stats.filledQuestions.length}問：${stats.filledQuestions.map((id) => idMap[id]).sort().join("・")}）。検証のときに中身のある文に直す。`, "");

  L.push("## 2. 分野ごとの数（入れた問題）", "");
  L.push("| 分野 | 中項目ごと | basic | advanced | 計 |", "| --- | --- | --- | --- | --- |");
  for (let d = 1; d <= 10; d++) {
    const inD = converted.filter((c) => c.domain === d);
    const bySyl = new Map<string, number>();
    for (const c of inD) bySyl.set(c.syllabus, (bySyl.get(c.syllabus) ?? 0) + 1);
    const syl = [...bySyl].sort(([a], [b]) => Number(a.split("-")[2]) - Number(b.split("-")[2])).map(([s, n]) => `${s}：${n}`).join("、");
    const basic = inD.filter((c) => c.body.level === "basic").length;
    L.push(`| ${d} ${DOMAIN_NAMES[d]} | ${syl} | ${basic} | ${inD.length - basic} | ${inD.length} |`);
  }
  const moved = converted.filter((c) => Number(c.src.f.slice(0, 2)) !== c.domain);
  L.push("", `- 元の分野と違う分野に入れた問題：${moved.length}問（中項目の分野に合わせた。例：元の分野5 の転移学習 → 6-6、元の分野6 のデータ拡張 → 5-9）。`);
  L.push(`  - ${moved.map((c) => `${c.body.id}（元 ${c.src.id} → ${c.syllabus}）`).join("・")}`, "");

  L.push("## 3. バッチ", "");
  L.push("| バッチ | 分野 | 数 | 問題 |", "| --- | --- | --- | --- |");
  for (const b of batches) L.push(`| ${b.name} | ${b.domain} | ${b.ids.length} | ${b.ids[0]}〜${b.ids.at(-1)} |`);
  L.push("");

  L.push("## 4. 外した問題と理由", "");
  L.push("重なりは、問題文の2文字ずつの重なりと正解の用語の一致で候補を機械で拾い（各問で最も似ている今の問題 2問）、1組ずつ読んで決めた。同じ用語が正解でも、問い方や問う点が違うもの（今の問題が「最も不適切」で別の誤りを問う、など）は入れた。", "");
  L.push("| 元の ID | テーマ | 理由 |", "| --- | --- | --- |");
  for (const e of excluded) L.push(`| ${e.id} | ${topicOf(e.id)} | ${e.reason} |`);
  L.push("");

  L.push("## 5. 気になった点（検証の担当・開発者へ）", "");
  for (const n of NOTES) L.push(`- ${n}`);
  L.push("");
  return L.join("\n");
}

/** 外した問題のテーマ（記録用。main で読んだ元のデータから引く） */
let topicLookup: Map<string, string> = new Map();
const topicOf = (id: string) => topicLookup.get(id) ?? "";

/** 記録の「気になった点」 */
const NOTES = [
  "**元のデータは市販の公式テキストをもとに作られている**。解説に「テキストでは…」「テキストの例題（8×18 …）」の言及が百か所以上あった（文は消したが、例の数値・言い回しが本に近いものが残っているかもしれない）。21-g-kentei.md 3-2「他者の問題を写さない」に照らして、検証のときに「本の例そのまま」のものがないかも見てほしい。",
  "**分野9・10の factCheck は仮**。出どころは中項目ごとの一次資料（syllabus.md 11章、2026-12-12 に確かめたもの）を機械で入れ、checkedOn もその日にした。問題ごとの事実（条文・年・機関の名前）はまだ確かめていない。DI-2 で一次資料と照らし、確かめた日に直す。meti.go.jp の契約ガイドラインの PDF は機械の取得を断るので、ブラウザで確かめる。",
  "技術の分野（1〜8）の人名・年・数値（例：ILSVRC の年、論文の年）には factCheck を付けていない（元のデータに出典がない）。検証のときに原論文で確かめ、必要なら足す。",
  "形式チェックの警告：「正解だけが目立って長い」が 116問ある（元のデータの作り方のくせ。正解の選択肢だけ説明がていねい）。検証のときに選択肢の長さをそろえる（gk-0363 などの直しと同じ。開発者の依頼「選択肢の長さは調整して」）。問題文が 200字を超えるものが 1問（gk-0528）。",
  "難易度は「標準」を basic、「応用」を advanced にした（このサイトの値は basic・advanced。依頼の standard は今の型にないため）。",
  "問いの終わりは「どれか。」→「どれですか。」などに機械で直した。「最も適切なもの」の言い方（「正しいものはどれですか」など）は元のまま。",
  "図の SVG は文字の色に currentColor を使っている。<img> で出すと currentColor は黒になるので、暗い表示では読みにくい。画面の側で図の下に明るい背景を敷くなどの対応が要る（cert-ui の担当へ）。",
  "元のデータの「AI研究の歴史（ブーム）」は、時代ごとの中身で 1-2・2-1〜2-4 に分けた。分野8（数理・統計）はすべて gk-8-1。",
  "シラバス 1.4版にない古いテーマ（RPA・IoT・自動運転・UI/UX・国際会議・Kaggle など）と、削除されたキーワードが正解のものは外した。消さずに残した境目のもの：メタ学習（6-6）・k近傍法（3-1）・アソシエーション分析（3-2）・クライシス対応（10-11）・KAIST の事例（10-10）。",
];

// 外した問題のテーマを引けるように、元のデータを先に読んでおく
topicLookup = new Map((JSON.parse(fs.readFileSync(SRC, "utf8")) as DuetQuestion[]).map((x) => [x.id, x.t]));
main();
