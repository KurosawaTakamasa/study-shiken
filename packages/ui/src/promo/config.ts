/*
  ================================================================
  差し込む枠（PromoSlot）の中身の設定（G-5。docs/spec/17-growth.md 6章・docs/design/brand.md 12章）
  ================================================================
  記事の最後などに出す「本・勉強の道具の紹介」や「新しい機能の予告」を、ここに1件ずつ書きます。
  部品（packages/ui/src/PromoSlot.tsx）は、この配列から、そのページに合うものを1件だけ選んで出します。
  配列が空なら、部品は何も出さず、場所も取りません。

  ■ 足すとき・外すときの決まり（6-2）
    - href は、紹介する相手のページの URL。アフィリエイト（紹介した商品が買われると、紹介した側に収入が入るしくみ）の
      リンクには affiliate を書く。部品が「PR」の札と、決まりの表示（Amazon なら「Amazonのアソシエイトとして…」）を付ける。
    - Amazon のリンクは、Amazon が作る短い URL（https://amzn.to/...）のまま書いてよい（アソシエイトの決まりで、amzn.to の短縮 URL は使える）。
    - title は商品の名前を短く、正確に。売り場の名前にある売り文句（「〇〇監修」「最強」など）は、事実として書かない。
    - note は、だれに向くかを1文で。効果を約束しない・「おすすめNo.1」「最安」などと書かない・値段は書かない（変わるため）。
    - image は、自分のサイトに置いた画像（"/" で始まる道）だけ。Amazon などの外の画像は読み込まない
      （外の画像を読むと、ページを開いただけで外のサーバーに通知が行き、「人を追いかけない」という約束が守れなくなるため）。
    - 登録・リンク作り（アソシエイトの管理画面での作業）は、開発者の手作業。

  ■ どれを出すか（promo/pick.ts の promoCandidates・開発者の指示 2026-12-06）
    exams と placement が合うものの中で、記事の話題（tags）に合うものがあれば、それだけが候補。なければ、試験に合うもの全部が候補。
    候補の中から、ページを開くたびに、ブラウザで乱数で1つを選びます（PromoRotator.tsx）。
*/

import { isLive, NODES, type ExamId } from "@study-shiken/roadmap/nodes";
import type { Tag } from "@study-shiken/roadmap/topics";

/** 枠を置ける場所（6-2。今、部品を置いているのは記事の最後だけ） */
export type PromoPlacement = "article-end" | "result-below" | "mypage-bottom";

/** 紹介するものの種類：本・勉強の道具（2026-12-06 に足した）・このサイトの機能（予告など） */
export type PromoKind = "book" | "goods" | "feature";

/** 紹介1件 */
export type Promo = {
  /** 目印（英小文字とハイフン。テストの目印や、選び方の並びに使う） */
  id: string;
  kind: PromoKind;
  /** 出してよい場所 */
  placement: PromoPlacement[];
  /** どの試験のページに出すか */
  exams: readonly ExamId[];
  /** 話題（記事のタグ〈G-4〉と合うものを先に出す）。書かなければ、話題では選ばない */
  tags?: readonly Tag[];
  /** 商品・機能の名前（短く正確に） */
  title: string;
  /** だれに向くかの1文（誇張しない） */
  note: string;
  /** 行き先 */
  href: string;
  /** アフィリエイトのリンクなら、そのプログラム（PR の札と決まりの表示を出す） */
  affiliate?: "amazon";
  /** 自分のサイトに置いた画像（"/" で始まる道）だけ。なければ文字のカード */
  image?: string;
  /** 「AI 弱点分析（準備中）」のような予告 */
  status?: "coming-soon";
};

/**
 * 公開中のすべての試験（勉強の道具は、どの試験の記事にも合うため）。
 * packages/roadmap の試験の一覧から作るので、試験を足すと自動で入ります。
 */
const ALL_LIVE_EXAMS: readonly ExamId[] = NODES.filter(isLive).map((n) => n.id);

/**
 * 紹介の一覧（2026-12-06 に開発者から届いた Amazon アソシエイトのリンク）。
 * 書名・商品名は、それぞれの短い URL の行き先（Amazon の商品ページの名前）で確かめました（2026-12-06）。
 */
export const PROMOS: readonly Promo[] = [
  {
    id: "book-nespe-r4",
    kind: "book",
    placement: ["article-end"],
    // ネットワークの分野が出る試験：支援士（科目A-2 にネットワークの分野）・基本情報（ネットワークの知識が前提）
    exams: ["sc", "fe"],
    tags: ["network"],
    title: "ネスペR4 本物のネットワークスペシャリストになるための最も詳しい過去問解説",
    note: "ネットワークスペシャリスト試験の過去問を解説した本です。ネットワークの問題を深く学びたい人に。",
    href: "https://amzn.to/499wwsz",
    affiliate: "amazon",
  },
  {
    id: "book-html-css-js-kihon",
    kind: "book",
    placement: ["article-end"],
    // プログラミング・Web の入門：基本情報（科目B はプログラムを読む試験）・情報Ⅰ（プログラミングと Web の単元）
    exams: ["fe", "joho1"],
    tags: ["programming"],
    title: "これからWebをはじめる人のHTML&CSS、JavaScriptのきほんのきほん",
    note: "HTML・CSS・JavaScript の入門書です。Web ページを作りながら、プログラムにふれてみたい人に。",
    href: "https://amzn.to/4AtTyXf",
    affiliate: "amazon",
  },
  {
    id: "book-aif-dokugaku",
    kind: "book",
    placement: ["article-end"],
    // AWS 認定 AI プラクティショナー（AIF）の対策の本なので、AIF の記事だけ。
    // AIF の記事はどれも話題に "ai" があるため、AIF の記事ではこの本が（道具より先に）出ます。
    exams: ["aif"],
    tags: ["ai"],
    // 書名は国立国会図書館サーチ（ISBN 9784046073136）で確かめました（2026-12-06。KADOKAWA・2025年7月）
    title: "独学合格 AWS認定 AIプラクティショナー テキスト&問題集",
    note: "AWS 認定 AI プラクティショナーの対策の本です。説明と問題の両方で準備したい人に。",
    // 開発者から届いたのは https://link.amazon/B06guLC6B（Amazon のアプリの共有のリンク）。
    // これは amzlinks.in という別の名前のドメインを通ってから Amazon へ移るので、
    // 押した人が通る先を Amazon だけにするため、行き先の商品ページにアソシエイトの tag を付けた URL を直接使います。
    href: "https://www.amazon.co.jp/dp/4046073136?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-aif-saitan",
    kind: "book",
    placement: ["article-end"],
    exams: ["aif"],
    tags: ["ai"],
    // 書名は国立国会図書館サーチ・openBD で確かめました（2026-12-06。技術評論社・2025年4月）。開発者から届いたリンク https://link.amazon/B0dJg39w4
    title: "最短突破 AWS認定 AIプラクティショナー 合格対策テキスト+問題集",
    note: "AWS 認定 AI プラクティショナーの対策の本です。説明と問題の両方で準備したい人に。",
    href: "https://www.amazon.co.jp/dp/4297147726?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-aif-sbcr",
    kind: "book",
    placement: ["article-end"],
    exams: ["aif"],
    tags: ["ai"],
    // 書名は国立国会図書館サーチ・openBD で確かめました（2026-12-06。SBクリエイティブ・2025年9月）。開発者から届いたリンク https://link.amazon/B0hdWqu0H
    title: "AWS認定AIプラクティショナー",
    note: "AWS 認定 AI プラクティショナーの対策の本です。試験の範囲を本で整理したい人に。",
    href: "https://www.amazon.co.jp/dp/4815631506?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-aif-ric",
    kind: "book",
    placement: ["article-end"],
    exams: ["aif"],
    tags: ["ai"],
    // 書名は国立国会図書館サーチ・openBD で確かめました（2026-12-06。リックテレコム・2026年4月）。開発者から届いたリンク https://link.amazon/B0dKOmQ0Y
    title: "AWS認定AIプラクティショナー 合格テキスト&演習問題",
    note: "AWS 認定 AI プラクティショナーの対策の本です。説明と演習問題で準備したい人に。",
    href: "https://www.amazon.co.jp/dp/4865944745?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-clf-sbcr",
    kind: "book",
    placement: ["article-end"],
    exams: ["clf"],
    tags: ["cloud"],
    // 書名は国立国会図書館サーチ・openBD で確かめました（2026-12-06。SBクリエイティブ・2024年4月）。開発者から届いたリンク https://link.amazon/B01PPTnuG
    title: "AWS認定クラウドプラクティショナー",
    note: "AWS 認定クラウドプラクティショナーの対策の本です。試験の範囲を本で整理したい人に。",
    href: "https://www.amazon.co.jp/dp/4815625387?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-saa-sbcr",
    kind: "book",
    placement: ["article-end"],
    exams: ["saa"],
    tags: ["cloud"],
    // 書名は国立国会図書館サーチ・openBD で確かめました（2026-12-06。SBクリエイティブ・2023年10月）。開発者から届いたリンク https://link.amazon/B0fQqua8t
    title: "AWS認定ソリューションアーキテクト〈アソシエイト〉",
    note: "AWS 認定ソリューションアーキテクト アソシエイトの対策の本です。試験の範囲を本で整理したい人に。",
    href: "https://www.amazon.co.jp/dp/4815617945?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "goods-crimp-tool",
    kind: "goods",
    placement: ["article-end"],
    exams: ["sc", "fe"],
    tags: ["network"],
    // 売り場の名前の「現役工事担任者監修」は売り文句なので書かない（中立の名前にする）
    title: "LAN ケーブル用 かしめペンチ（RJ45 コネクター付き）",
    note: "LAN ケーブルを自分で作る道具です。ケーブルの中の線の並びを、手を動かして確かめたい人に。",
    href: "https://amzn.to/3XTj3Tf",
    affiliate: "amazon",
  },
  {
    id: "goods-anker-charger",
    kind: "goods",
    placement: ["article-end"],
    exams: ALL_LIVE_EXAMS,
    title: "Anker USB 急速充電器（USB PD 対応・折りたたみ式プラグ）",
    note: "ノートPC やスマホを充電する充電器です。外で勉強するときの持ち物に。",
    href: "https://amzn.to/49DYHQr",
    affiliate: "amazon",
  },
  {
    id: "goods-logicool-keyboard",
    kind: "goods",
    placement: ["article-end"],
    exams: ALL_LIVE_EXAMS,
    title: "ロジクール ワイヤレスキーボード iK1043（Easy-Switch）",
    note: "パソコンやタブレットを切りかえて使える、ワイヤレスのキーボードです。ノートPC での勉強に。",
    href: "https://amzn.to/4Ap75ix",
    affiliate: "amazon",
  },
];
