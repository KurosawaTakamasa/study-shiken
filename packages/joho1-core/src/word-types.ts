/*
  ================================================================
  用語（単語を覚える機能）の型と、出典の資料
  ================================================================
  共通テスト「情報Ⅰ」でよく使う用語を、カード・4択・間をあけたくり返しで覚えるための「用語のデータ」の形です
  （2026-11-29 開発者の依頼「単語を覚える機能をつける」。docs/spec/12-joho1.md 13-2）。
  データそのものは src/words/area1.ts〜area4.ts（指導要領の分野ごと）にあり、src/words.ts でまとめます。

  ■ 用語はブラウザに送ってよい
    用語の意味は「答えを隠して解かせる」ものではなく、覚えるための学習用の資料です。
    そのため、問題の正解・解説（CLAUDE.md の「絶対に守るルール」1。key のファイル）とは分けて、
    画面のページにそのまま入れます（静的なページにして、検索エンジンにも読んでもらう）。
    ただし、問題の正解・解説を用語のデータに書き写すことはしません（ルール1が守れなくなるため）。

  ■ 意味は自分の言葉で書き、出典を持つ
    意味（meaning）は、文部科学省の教員研修用教材・学習指導要領・大学入試センターの資料・法令などの公的な資料で
    中身を確かめたうえで、文章は写さずに自分の言葉で短く書きます（著作権と、高校生に分かりやすくするため）。
    確かめた資料は sources に URL・ページ・確認日を残します。過去問の文は写しません。
*/

/** 用語の出典1件（中身を確かめた公的な資料） */
export type WordSource = {
  /** 資料の名前（例：文部科学省「高等学校情報科『情報Ⅰ』教員研修用教材（本編）」第1章） */
  title: string;
  /** 資料の URL（https で始まる。公的な機関のページ・PDF） */
  url: string;
  /** 冊子のページなど、資料の中の場所（例："p.24"）。分からなければ省く */
  page?: string;
  /** 確かめた日（"2026-11-29" の形） */
  checked: string;
};

/** 用語1つ */
export type Word = {
  /**
   * URL に使う名前（/words/<slug>）。英小文字・数字・ハイフンだけ（例："confidentiality"、"box-plot"）。
   * 一度公開したら変えない（検索エンジン・端末の記録・ほかの用語からのリンクが、この名前でつながるため）。
   */
  slug: string;
  /** 用語（カードの表。例：「機密性」） */
  term: string;
  /** 読み（ひらがな。英字の略語はカタカナで読み方。例：「きみつせい」「ディーエヌエス」） */
  reading: string;
  /** 英語の表記（あれば。例："Confidentiality"） */
  en?: string;
  /**
   * 意味（短い定義。カードの裏と4択の選択肢に使う）。30〜90字ほど。
   * 用語そのもの（term）を文の中に入れない（「意味から用語を選ぶ」4択で、答えが見えてしまうため）。
   */
  meaning: string;
  /** 論点の ID（src/topics.ts の P01 など）。先頭が主な論点 */
  topics: string[];
  /** 例（具体的な場面や数値。このサイトで作ったもの。過去問の場面は使わない） */
  example: string;
  /** まちがえやすい用語の slug（同じ用語のデータの中にあるもの。4択の誤答の選択肢にも使う） */
  confusables: string[];
  /** まちがえやすい点のひとこと（あれば） */
  pitfall?: string;
  /** 出典（1件以上） */
  sources: WordSource[];
};

/** 用語の出典を確かめた日（このデータを作った日） */
export const WORDS_CHECKED = "2026-11-29";

/*
  よく使う出典。用語のデータからは SRC.mextCh1 のように使い、page だけを足します（例：{ ...SRC.mextCh1, page: "p.24" }）。
  文部科学省の PDF は、2026-11-24 に下の URL から保存した写しの文を読んで、中身を確かめました。
*/
const MEXT_TEXT = "文部科学省「高等学校情報科『情報Ⅰ』教員研修用教材（本編）」";

/** よく使う出典（確認日つき） */
export const SRC = {
  mextIntro: { title: `${MEXT_TEXT} 序章`, url: "https://www.mext.go.jp/content/20200722-mxt_jogai02-100013300_001.pdf", checked: WORDS_CHECKED },
  mextCh1: { title: `${MEXT_TEXT} 第1章 情報社会の問題解決`, url: "https://www.mext.go.jp/content/20200722-mxt_jogai02-100013300_003.pdf", checked: WORDS_CHECKED },
  mextCh2: { title: `${MEXT_TEXT} 第2章 コミュニケーションと情報デザイン`, url: "https://www.mext.go.jp/content/20200928-mxt_jogai01-100013300_001.pdf", checked: WORDS_CHECKED },
  mextCh3: { title: `${MEXT_TEXT} 第3章 コンピュータとプログラミング`, url: "https://www.mext.go.jp/content/20200722-mxt_jogai02-100013300_005.pdf", checked: WORDS_CHECKED },
  mextCh4: { title: `${MEXT_TEXT} 第4章 情報通信ネットワークとデータの活用`, url: "https://www.mext.go.jp/content/20200722-mxt_jogai02-100013300_006.pdf", checked: WORDS_CHECKED },
  yoryo: { title: "文部科学省「高等学校学習指導要領（平成30年告示）」第2章 第10節 情報", url: "https://www.mext.go.jp/content/20230120-mxt_kyoiku02-100002604_03.pdf", checked: WORDS_CHECKED },
  dncNotation: { title: "大学入試センター「令和7年度試験 試作問題『情報』の概要」5. 共通テスト用プログラム表記の例示", url: "https://www.dnc.ac.jp/albums/abm.php?d=744&f=abm00003141.pdf", checked: WORDS_CHECKED },
} as const satisfies Record<string, WordSource>;
