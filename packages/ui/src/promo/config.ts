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

/**
 * 枠を置ける場所（6-2）。
 * 2026-12-07 から、記事の最後（article-end）に加えて、結果の画面のいちばん下（result-below。点数・解説・次のステップより下）にも置く。
 */
export type PromoPlacement = "article-end" | "result-below" | "mypage-bottom";

/** 紹介するものの種類：本・勉強の道具（2026-12-06 に足した）・講座（2026-12-07 に足した）・このサイトの機能（予告など） */
export type PromoKind = "book" | "course" | "goods" | "feature";

/**
 * 本の使い方の種類（2026-12-07。開発者の依頼「より効果的なアフィリエイト広告の出し方」）。
 *   text  … テキスト・教科書（説明を読んで範囲を整理する。「テキスト&問題集」もここ）
 *   drill … 問題集・演習の本（問題をたくさん解いて慣れる）
 *   cram  … 直前対策（試験の前に要点を見直す）
 * 記事の最後では種類ごとに1冊ずつ並べ、結果の画面では点数に合う種類を先に出す（promo/pick.ts の promoGroups）。
 * 書名に「問題集」「演習」「直前」などがあるかで決めた（売り場の説明の言葉は使わない）。
 */
export type PromoRole = "text" | "drill" | "cram";

/**
 * 診断士（sme）の、科目ごとの話題（2026-12-28）。"sme-all" は、科目をしぼらない記事（試験の概要・合格率など）。
 * うしろの部分は、診断士の科目の id（apps/portal/src/lib/sme-catalog.json の subjects）と同じ。
 *
 * packages/roadmap の Tag（試験をまたぐ話題）に足さないのは、Tag が「次のステップ」の練習・記事を選ぶのにも使われ、
 * ほかの試験の画面に影響するためです。ここだけの話題なら、影響するのは紹介の枠だけになります。
 */
export const SME_PROMO_TAGS = [
  "sme-all",
  "sme-keizai",
  "sme-zaimu",
  "sme-keiei",
  "sme-unei",
  "sme-houmu",
  "sme-joho",
  "sme-chusho",
] as const;
export type SmePromoTag = (typeof SME_PROMO_TAGS)[number];

/** 紹介を選ぶのに使う話題：試験をまたぐ話題（Tag）と、診断士の科目 */
export type PromoTag = Tag | SmePromoTag;

/**
 * 診断士の記事の科目から、紹介を選ぶ話題を返す。
 *
 * @param subject 科目の id（"zaimu" など）。科目をしぼらない記事では undefined
 * @returns 話題。科目がないとき・知らない id のときは "sme-all"（全科目の本だけを出す）
 */
export function smePromoTag(subject?: string): SmePromoTag {
  return SME_PROMO_TAGS.find((t) => t === `sme-${subject}`) ?? "sme-all";
}

/** 紹介1件 */
export type Promo = {
  /** 目印（英小文字とハイフン。テストの目印や、選び方の並びに使う） */
  id: string;
  kind: PromoKind;
  /** 本の使い方の種類（本と講座だけ。書かなければ text として扱う） */
  role?: PromoRole;
  /** 出してよい場所 */
  placement: PromoPlacement[];
  /** どの試験のページに出すか */
  exams: readonly ExamId[];
  /** 話題（記事のタグ〈G-4〉と合うものを先に出す）。書かなければ、話題では選ばない */
  tags?: readonly PromoTag[];
  /** 商品・機能の名前（短く正確に） */
  title: string;
  /** だれに向くかの1文（誇張しない） */
  note: string;
  /** 行き先 */
  href: string;
  /**
   * アフィリエイトのリンクなら、そのプログラム（PR の札を出す）。
   *   amazon  … Amazon アソシエイト（決まりの表示も出す）
   *   partner … そのほかの紹介のプログラム（講座のサイトなど。2026-12-07 に足した。リンクが届いたら使う）
   */
  affiliate?: "amazon" | "partner";
  /** 自分のサイトに置いた画像（"/" で始まる道）だけ。なければ文字のカード */
  image?: string;
  /**
   * 商品の画像の URL（外の画像のサーバー。2026-12-07 の開発者の決定「Amazon の画像を出す」）。
   * Amazon の Creators API などで取った、決まった置き場所の画像だけ（isAllowedRemoteImage で確かめる）。
   * 書けば、見せているカードのときだけ、画面に近づいてから読み込む（PromoImage.tsx）。
   */
  remoteImage?: string;
  /** 「AI 弱点分析（準備中）」のような予告 */
  status?: "coming-soon";
};

/**
 * 読み込んでよい、外の画像の置き場所（2026-12-07）。
 *   Amazon … m.media-amazon.com/images/I/〜（Creators API が返す商品の画像）
 *   楽天   … thumbnail.image.rakuten.co.jp/〜（楽天ウェブサービスの API が返す商品の画像。楽天アフィリエイトを使うとき）
 * ほかの場所の画像は、設定に書いても出しません（知らないサーバーへ、ページを見た人の情報が行かないように）。
 */
const REMOTE_IMAGE_PATTERNS: readonly RegExp[] = [
  /^https:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9._%+-]+\.(jpg|png)$/,
  /^https:\/\/thumbnail\.image\.rakuten\.co\.jp\/[A-Za-z0-9._%/?=&@-]+$/,
];

/**
 * 外の画像の URL が、読み込んでよい置き場所のものかを調べる。
 *
 * @param url 画像の URL
 * @returns 読み込んでよければ true
 */
export function isAllowedRemoteImage(url: string | undefined): url is string {
  return url !== undefined && REMOTE_IMAGE_PATTERNS.some((re) => re.test(url));
}

/**
 * 紹介（PR）を出さない試験。
 * 共通テストの情報Ⅰ・生物は、使う人に高校生（未成年）が多いため、紹介のリンクを置きません
 * （開発者の決定。2026-12-06「情報Ⅰ・生物 ここにはなしで」）。
 * 設定にまちがって入れても出ないように、候補を集める pick.ts の promoCandidates でも、この一覧で外します。
 */
export const NO_PROMO_EXAMS: readonly ExamId[] = ["joho1", "bio"];

/**
 * 紹介を出してよい、公開中のすべての試験（勉強の道具は、どの試験の記事にも合うため）。
 * packages/roadmap の試験の一覧から作るので、試験を足すと自動で入ります（NO_PROMO_EXAMS は除く）。
 */
const ALL_LIVE_EXAMS: readonly ExamId[] = NODES.filter(isLive)
  .map((n) => n.id)
  .filter((id) => !NO_PROMO_EXAMS.includes(id));

/**
 * 紹介の一覧（2026-12-06 に開発者から届いた Amazon アソシエイトのリンク）。
 * 書名・商品名は、それぞれの短い URL の行き先（Amazon の商品ページの名前）で確かめました（2026-12-06）。
 *
 * 2026-12-06 の開発者の決定（「足して、『ネスペR4』と HTML の本は削除」）：
 *   - 調査 docs/research/promo/amazon-books-2026-12-06.md の「新規」の本（19冊）を足した。
 *     href は、日本の紙の本の ASIN（Amazon の商品番号）が ISBN-10 と同じことを使って、
 *     https://www.amazon.co.jp/dp/<ISBN-10>?tag=kurosawataka0-22 の形で作った（ISBN-10 のチェック数字は確かめた）。
 *   - 『ネスペR4』（別の試験〈ネットワークスペシャリスト〉の、令和4年度の過去問の本）と、
 *     『HTML&CSS、JavaScriptのきほんのきほん』（2017年の Web 入門の本で、試験対策の本ではない）は外した。
 */
export const PROMOS: readonly Promo[] = [
  {
    id: "book-aif-dokugaku",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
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
    role: "text",
    placement: ["article-end", "result-below"],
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
    role: "text",
    placement: ["article-end", "result-below"],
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
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["aif"],
    tags: ["ai"],
    // 書名は国立国会図書館サーチ・openBD で確かめました（2026-12-06。リックテレコム・2026年4月）。開発者から届いたリンク https://link.amazon/B0dKOmQ0Y
    title: "AWS認定AIプラクティショナー 合格テキスト&演習問題",
    note: "AWS 認定 AI プラクティショナーの対策の本です。説明と演習問題で準備したい人に。",
    href: "https://www.amazon.co.jp/dp/4865944745?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-aif-ichiyazuke",
    kind: "book",
    role: "cram",
    placement: ["article-end", "result-below"],
    exams: ["aif"],
    tags: ["ai"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。秀和システム新社・2025年9月）
    title: "一夜漬け AWS認定 AIプラクティショナー 直前対策テキスト",
    note: "AWS 認定 AI プラクティショナーの対策の本です。試験の前に要点を見直したい人に。",
    href: "https://www.amazon.co.jp/dp/4798076171?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-clf-sbcr",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["clf"],
    tags: ["cloud"],
    // 書名は国立国会図書館サーチ・openBD で確かめました（2026-12-06。SBクリエイティブ・2024年4月）。開発者から届いたリンク https://link.amazon/B01PPTnuG
    title: "AWS認定クラウドプラクティショナー",
    note: "AWS 認定クラウドプラクティショナーの対策の本です。試験の範囲を本で整理したい人に。",
    href: "https://www.amazon.co.jp/dp/4815625387?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-clf-shoeisha",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["clf"],
    tags: ["cloud"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。翔泳社・2026年2月）
    title: "AWS教科書 AWS認定クラウドプラクティショナー テキスト&問題集 第2版",
    note: "AWS 認定クラウドプラクティショナーの対策の本です。説明と問題の両方で準備したい人に。",
    href: "https://www.amazon.co.jp/dp/4798194913?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-clf-socius",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["clf"],
    tags: ["cloud"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。ソキウス・ジャパン・2026年1月）
    title: "AWS認定クラウドプラクティショナー教本［CLF-C02］対応 改訂新版",
    note: "AWS 認定クラウドプラクティショナーの対策の本です。試験ガイドの分野の順に学びたい人に。",
    href: "https://www.amazon.co.jp/dp/4902787024?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-clf-mynavi",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["clf"],
    tags: ["cloud"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。マイナビ出版・2025年7月）
    title: "要点整理から攻略する『AWS認定 クラウドプラクティショナー』",
    note: "AWS 認定クラウドプラクティショナーの対策の本です。AWS を使ったことがなく、要点から学びたい人に。",
    href: "https://www.amazon.co.jp/dp/4839984263?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-clf-saitan",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["clf"],
    tags: ["cloud"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。技術評論社・2024年7月）
    title: "最短突破 AWS認定クラウドプラクティショナー 合格対策テキスト+問題集",
    note: "AWS 認定クラウドプラクティショナーの対策の本です。説明と問題の両方で準備したい人に。",
    href: "https://www.amazon.co.jp/dp/4297142775?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-clf-impress",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["clf"],
    tags: ["cloud"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。インプレス・2024年7月）
    title: "徹底攻略 AWS認定クラウドプラクティショナー教科書",
    note: "AWS 認定クラウドプラクティショナーの対策の本です。教科書の形で通して学びたい人に。",
    href: "https://www.amazon.co.jp/dp/4295019801?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-clf-dokugaku",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["clf"],
    tags: ["cloud"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。KADOKAWA・2024年1月）
    title: "独学合格 AWS認定クラウドプラクティショナー テキスト&問題集",
    note: "AWS 認定クラウドプラクティショナーの対策の本です。説明と問題の両方で準備したい人に。",
    href: "https://www.amazon.co.jp/dp/4046047119?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-saa-sbcr",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["saa"],
    tags: ["cloud"],
    // 書名は国立国会図書館サーチ・openBD で確かめました（2026-12-06。SBクリエイティブ・2023年10月）。開発者から届いたリンク https://link.amazon/B0fQqua8t
    title: "AWS認定ソリューションアーキテクト〈アソシエイト〉",
    note: "AWS 認定ソリューションアーキテクト アソシエイトの対策の本です。試験の範囲を本で整理したい人に。",
    href: "https://www.amazon.co.jp/dp/4815617945?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-saa-impress",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["saa"],
    tags: ["cloud"],
    // 書名は openBD・国立国会図書館サーチで確かめました（2026-12-06。インプレス・2023年3月）。開発者から届いたリンク https://link.amazon/B089RVXLm
    title: "AWS認定ソリューションアーキテクト-アソシエイト教科書（SAA-C03）",
    note: "AWS 認定ソリューションアーキテクト アソシエイトの対策の本です。試験の範囲を本で整理したい人に。",
    href: "https://www.amazon.co.jp/dp/4295016098?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-saa-shoeisha",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["saa"],
    tags: ["cloud"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。翔泳社・2026年1月）
    title: "AWS教科書 AWS認定ソリューションアーキテクト アソシエイト テキスト&問題集 第2版",
    note: "AWS 認定ソリューションアーキテクト アソシエイトの対策の本です。説明と問題の両方で準備したい人に。",
    href: "https://www.amazon.co.jp/dp/4798194921?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-saa-ric",
    kind: "book",
    role: "drill",
    placement: ["article-end", "result-below"],
    exams: ["saa"],
    tags: ["cloud"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。リックテレコム・2023年9月）
    title: "AWS認定ソリューションアーキテクト-アソシエイト問題集",
    note: "AWS 認定ソリューションアーキテクト アソシエイトの問題集です。問題演習を中心に準備したい人に。",
    href: "https://www.amazon.co.jp/dp/4865943471?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-saa-mynavi",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["saa"],
    tags: ["cloud"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。マイナビ出版・2023年1月）
    title: "要点整理から攻略する『AWS認定 ソリューションアーキテクト-アソシエイト』",
    note: "AWS 認定ソリューションアーキテクト アソシエイトの対策の本です。要点を整理しながら学びたい人に。",
    href: "https://www.amazon.co.jp/dp/4839979448?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-derutoko-text",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    tags: ["algorithm", "programming"],
    // 書名は openBD・国立国会図書館サーチで確かめました（2026-12-06。翔泳社）。開発者から届いたリンク https://link.amazon/B08gjkS28
    title: "出るとこだけ！基本情報技術者［科目B］テキスト 第5版",
    note: "基本情報技術者試験の科目B の対策の本です。説明を読んで解き方を整理したい人に。",
    href: "https://www.amazon.co.jp/dp/4798195685?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-derutoko-mondai",
    kind: "book",
    role: "drill",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    tags: ["algorithm", "programming"],
    // 書名は openBD・国立国会図書館サーチで確かめました（2026-12-06。翔泳社）。開発者から届いたリンク https://link.amazon/B0atsLSgt
    title: "出るとこだけ！基本情報技術者［科目B］予想＋過去問題集 第2版",
    note: "基本情報技術者試験の科目B の問題集です。問題をたくさん解いて慣れたい人に。",
    href: "https://www.amazon.co.jp/dp/4798195707?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-algo-training",
    kind: "book",
    role: "drill",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    tags: ["algorithm", "programming"],
    // 書名は openBD・国立国会図書館サーチで確かめました（2026-12-06。技術評論社・2024年9月）。開発者から届いたリンク https://link.amazon/B0bK6QmLZ
    title: "基本情報技術者〈科目B〉アルゴリズム×擬似言語トレーニングブック",
    note: "基本情報技術者試験の科目B の、アルゴリズムと擬似言語の練習の本です。プログラムを読む力をつけたい人に。",
    href: "https://www.amazon.co.jp/dp/4297142716?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-jutentaisaku",
    kind: "book",
    role: "drill",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    tags: ["algorithm", "programming"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。アイテック・2026年12月）
    title: "2027-2028 基本情報技術者 科目Bの重点対策",
    note: "基本情報技術者試験の科目B の問題演習の本です。2027〜2028年に受ける予定の人に。",
    href: "https://www.amazon.co.jp/dp/4865753583?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-shoshinsha-b",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    tags: ["algorithm", "programming"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。SBクリエイティブ・2026年8月）
    title: "初心者が合格できる知識と実力がしっかり身につく 基本情報技術者［科目B］テキスト&問題集 第2版",
    note: "基本情報技術者試験の科目B のテキストと問題集です。初めて科目B を学ぶ人に。",
    href: "https://www.amazon.co.jp/dp/481563663X?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-tettei-b",
    kind: "book",
    role: "drill",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    tags: ["algorithm", "programming"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。インプレス・2026年6月）
    title: "徹底攻略 基本情報技術者 科目Bの実践対策",
    note: "基本情報技術者試験の科目B の対策の本です。問題演習を重ねたい人に。",
    href: "https://www.amazon.co.jp/dp/4295024481?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-kayanoki-algo",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    tags: ["algorithm", "programming"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。技術評論社・2026年5月）
    title: "かやのき先生の基本情報技術者 科目B アルゴリズム教室",
    note: "基本情報技術者試験の科目B の、アルゴリズムの本です。アルゴリズムを基礎から順に学びたい人に。",
    href: "https://www.amazon.co.jp/dp/4297155753?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-saitan-b",
    kind: "book",
    role: "drill",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    tags: ["algorithm", "programming"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。技術評論社・2025年9月）
    title: "最短合格 基本情報技術者 学べる【科目B】問題集",
    note: "基本情報技術者試験の科目B の問題集です。問題を解きながら考え方を学びたい人に。",
    href: "https://www.amazon.co.jp/dp/4297151286?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-zero-algo",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    tags: ["algorithm", "programming"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。技術評論社・2025年2月）
    title: "［改訂新版］基本情報技術者【科目B】ゼロからわかるアルゴリズムと擬似言語",
    note: "基本情報技術者試験の科目B の、アルゴリズムと擬似言語の本です。擬似言語の読み方をゼロから学びたい人に。",
    href: "https://www.amazon.co.jp/dp/4297147548?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-derutoko-ab-2027",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    // 科目A・B の両方の本なので、科目A の話題（security）の記事にも合う
    tags: ["security", "algorithm", "programming"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。翔泳社・2026年11月）
    title: "出るとこだけ！基本情報技術者［科目A］［科目B］2027年版",
    note: "基本情報技術者試験の科目A・科目B の対策の本です。両方を1冊で学びたい人に。",
    href: "https://www.amazon.co.jp/dp/4798199427?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-fe-imozuru-a",
    kind: "book",
    role: "drill",
    placement: ["article-end", "result-below"],
    exams: ["fe"],
    // 科目A の本。科目A の範囲はセキュリティ・アルゴリズム・プログラミングも含むので、科目A／A＋B の本と同じ話題にする
    tags: ["security", "algorithm", "programming"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。インプレス・2026年4月）
    title: "イモヅル式 基本情報技術者 科目A コンパクト演習",
    note: "基本情報技術者試験の科目A の問題演習の本です。科目A の問題に慣れたい人に。",
    href: "https://www.amazon.co.jp/dp/4295024244?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-sc-kyokasho-2027",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["sc"],
    tags: ["security"],
    // 書名は openBD・国立国会図書館サーチで確かめました（2026-12-06。翔泳社・2026年11月）。開発者から届いたリンク https://link.amazon/B0gVAp2Qt
    title: "情報処理教科書 情報処理安全確保支援士 2027年版",
    note: "情報処理安全確保支援士試験の対策の本です。2027年度からの新しい試験に向けて準備したい人に。",
    href: "https://www.amazon.co.jp/dp/4798199737?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-sc-security-gijutsu",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["sc"],
    tags: ["security"],
    // 出典：国立国会図書館サーチ（2026-12-06 に確認。アイテック・2026年4月）
    title: "セキュリティ技術の教科書 第4版",
    note: "情報処理安全確保支援士試験の範囲の、セキュリティ技術の本です。技術を深く学びたい人に。",
    href: "https://www.amazon.co.jp/dp/4865753516?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  /*
    中小企業診断士 第1次試験の本（2026-12-28。開発者が承認した収益化の第1段階）。
    書名・ISBN・日付は出版社の公式ページで確かめた。調べた記録は docs/research/promo/amazon-books-sme-2026-12-28.md。
    年度版の本なので、2028年度版が出たら（例年、夏から冬に順に出る）入れかえる。
    「最速合格のための」は、正式な書名の一部なので、そのまま書く。
    Amazon の番号が検索結果でも一致した4冊だけを載せる（開発者の決定）。残りの6冊は、リンク先を確かめてから足す。
  */
  {
    id: "book-sme-ippo-2027",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["sme"],
    // 全科目を扱う入門の本なので、その科目だけの本をまだ載せていない4科目の記事にも出す
    tags: ["sme-all", "sme-keizai", "sme-joho", "sme-houmu", "sme-chusho"],
    // 出典：出版社の公式ページ（2026-12-28 に確認。TAC出版 112356・奥付 2026-08-09）
    title: "2027年度版 みんなが欲しかった！ 中小企業診断士合格へのはじめの一歩",
    note: "中小企業診断士試験の入門の本です。試験の概要と、科目ごとの代表的な論点を先に見ておきたい人に。",
    href: "https://www.amazon.co.jp/dp/430012356X?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-sme-kyokasho-jo-2027",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["sme"],
    tags: ["sme-all", "sme-keiei", "sme-zaimu", "sme-unei"],
    // 出典：出版社の公式ページ（2026-12-28 に確認。TAC出版 112357・奥付 2026-10-23）
    title: "2027年度版 みんなが欲しかった！ 中小企業診断士の教科書（上）",
    note: "企業経営理論、財務・会計、運営管理の3科目の教科書です。3科目を1冊で学びたい人に。",
    href: "https://www.amazon.co.jp/dp/4300123578?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-sme-speed-text-keiei-2027",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["sme"],
    tags: ["sme-keiei"],
    // 出典：出版社の公式ページ（2026-12-28 に確認。TAC出版 112361・奥付 2026-09-20）
    title: "中小企業診断士 2027年度版 最速合格のためのスピードテキスト 1 企業経営理論",
    note: "企業経営理論だけのテキストです。この科目の要点を1冊で整理したい人に。",
    href: "https://www.amazon.co.jp/dp/4300123616?tag=kurosawataka0-22",
    affiliate: "amazon",
  },
  {
    id: "book-sme-speed-text-zaimu-2027",
    kind: "book",
    role: "text",
    placement: ["article-end", "result-below"],
    exams: ["sme"],
    tags: ["sme-zaimu"],
    // 出典：出版社の公式ページ（2026-12-28 に確認。TAC出版 112362・奥付 2026-09-20）
    title: "中小企業診断士 2027年度版 最速合格のためのスピードテキスト 2 財務・会計",
    note: "財務・会計だけのテキストです。この科目の要点を1冊で整理したい人に。",
    href: "https://www.amazon.co.jp/dp/4300123624?tag=kurosawataka0-22",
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

/**
 * 外の画像（商品の画像）を1つでも使っているか（2026-12-07）。
 * プライバシーポリシーの5章は、これが true のときだけ「商品の画像を Amazon などのサーバーから読み込む」と書く文に変わる
 * （画像を使っていないのに書いたり、使っているのに「送られることはありません」と書いたりして、事実と食い違わないように）。
 */
export const PROMO_USES_REMOTE_IMAGES: boolean = PROMOS.some((p) => isAllowedRemoteImage(p.remoteImage));
