/*
  src/lib/articles.ts（解説記事の一覧）の単体テスト。

  記事の一覧（ARTICLES）は、記事の一覧のページ・トップページ・sitemap.xml・各記事の「ほかの記事」のもとになります。
  ここがまちがっていると、たくさんのページが一度におかしくなるので、次のことを確かめます。
    1. 一覧の形（名前が重ならない、日付の書き方、一覧にある記事のファイルが本当にあること）
    2. 並び（読む順）と、説明文の長さ（検索結果で切れない長さ）
    3. 2026-11-21 に足した6本（過去問・勉強時間・再帰・スタックとキューと連結リスト・クラス・二分木とグラフ）の
       「書かない決まり」と、記事どうしのリンク
    4. 問題のページの「この分野の解説記事」を選ぶ関数（pickArticlesForSubCategory）

  3 は、記事のファイル（page.tsx）を文字として読んで確かめます。画面を開いて確かめる方法（E2E テスト）より
  ずっと速く、「あとで文を直したら、決まりを破っていた」ことに、すぐ気づけるからです
  （画面での確認は tests/e2e/articles.spec.ts が、ARTICLES のすべての記事について行います）。
*/
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { ALGORITHM_SUB_CATEGORIES, SECURITY_SUB_CATEGORIES } from "../../shared/types/question";

import {
  ARTICLE_DESCRIPTION_MAX_LENGTH,
  ARTICLES,
  formatArticleDate,
  getArticle,
  pickArticlesForSubCategory,
  splitRelatedArticles,
} from "./articles";

/** 記事のフォルダ（src/app/articles）。process.cwd() ＝ テストを実行した場所（リポジトリのいちばん上） */
const ARTICLES_DIR = path.join(process.cwd(), "src", "app", "articles");

/**
 * 記事のファイル（page.tsx）を文字として読む。
 *
 * @param slug 記事の名前
 * @returns ファイルの中身
 */
function readArticleSource(slug: string): string {
  return fs.readFileSync(path.join(ARTICLES_DIR, slug, "page.tsx"), "utf8");
}

/**
 * ファイルの先頭のコメント（「書いていないこと」の説明）を取りのぞいて、本文のほうだけにする。
 * コメントには「全○回は書いていません」のように、書かない言葉そのものが出てくるので、
 * そのまま調べると、決まりを守っているのに「書いてある」と判定してしまうためです。
 *
 * @param source ファイルの中身
 * @returns 最初の import の行から後ろ
 */
function bodyOf(source: string): string {
  const start = source.indexOf("\nimport ");
  return start === -1 ? source : source.slice(start);
}

/**
 * ファイルの中にある、サイトの中へのリンクの行き先（href="/..." の中身）を集める。
 *
 * @param source ファイルの中身
 * @returns 行き先の一覧（例：["/mock", "/articles/kamoku-b-trace"]）
 */
function internalLinks(source: string): string[] {
  // matchAll ＝ 正規表現（文字の並びの型）に合うところを、すべて取り出す
  return [...source.matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1]);
}

describe("ARTICLES（記事の一覧）の形", () => {
  it("名前（slug）は英小文字とハイフンだけで、重なりがない", () => {
    const slugs = ARTICLES.map((a) => a.slug);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    // Set ＝ 同じ値を1つにまとめる入れ物。数が減らなければ、重なりがない
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("題名にも重なりがない（検索結果で、別の記事が同じ題名にならないように）", () => {
    const titles = ARTICLES.map((a) => a.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("日付は 2026-11-15 の形で、更新日は公開日より前にならない", () => {
    for (const a of ARTICLES) {
      expect(a.published, a.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.updated, a.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      // この形の日付は、文字として比べると、そのまま日付の前後になる
      expect(a.updated >= a.published, a.slug).toBe(true);
    }
  });

  it("一覧にある記事には、同じ名前のファイルがある（足し忘れ・名前の打ちまちがいに気づくため）", () => {
    for (const a of ARTICLES) {
      expect(readArticleSource(a.slug), a.slug).toContain(`const SLUG = "${a.slug}";`);
    }
  });

  it("記事のフォルダにあるファイルは、すべて一覧に載っている", () => {
    // withFileTypes: true ＝ 名前だけでなく、フォルダかどうかも一緒に受け取る
    const folders = fs
      .readdirSync(ARTICLES_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    expect(folders.sort()).toEqual(ARTICLES.map((a) => a.slug).sort());
  });

  it("getArticle は、一覧にない名前でエラーにする", () => {
    expect(getArticle("kamoku-b-overview").slug).toBe("kamoku-b-overview");
    expect(() => getArticle("no-such-article")).toThrow();
  });

  it("formatArticleDate は、日付を日本語の形にする", () => {
    expect(formatArticleDate("2026-11-21")).toBe("2026年11月21日");
    expect(formatArticleDate("2027-01-05")).toBe("2027年1月5日");
  });
});

describe("並びと説明文", () => {
  it("読む順に並んでいる（過去問は合格点のすぐあと、勉強時間は勉強法のすぐあと、探索・整列・再帰・スタックとキュー・クラス・二分木とグラフはアルゴリズムのすぐあと）", () => {
    expect(ARTICLES.map((a) => a.slug)).toEqual([
      "kamoku-b-overview",
      "kamoku-b-passing-score",
      "kamoku-b-past-questions",
      "kamoku-b-study-method",
      "kamoku-b-study-time",
      "kamoku-b-pseudocode",
      "kamoku-b-trace",
      "kamoku-b-algorithm",
      "kamoku-b-search",
      "kamoku-b-sort",
      "kamoku-b-recursion",
      "kamoku-b-data-structures",
      "kamoku-b-class",
      "kamoku-b-tree-graph",
      "kamoku-b-security",
      "kamoku-b-time-management",
      "kamoku-b-cbt-suspension",
    ]);
  });

  it(`2026-11-21 より後に公開した記事の説明文は、${ARTICLE_DESCRIPTION_MAX_LENGTH} 文字以内`, () => {
    // それより前の8本には、これより長い説明文がある。今回の作業では直していないので、対象から外している
    const targets = ARTICLES.filter((a) => a.published >= "2026-11-21");
    expect(targets.map((a) => a.slug)).toEqual(
      expect.arrayContaining([
        "kamoku-b-past-questions",
        "kamoku-b-study-time",
        "kamoku-b-recursion",
        "kamoku-b-data-structures",
        "kamoku-b-class",
        "kamoku-b-tree-graph",
        "kamoku-b-search",
        "kamoku-b-sort",
        "kamoku-b-cbt-suspension",
      ]),
    );
    for (const a of targets) {
      expect([a.slug, a.description.length <= ARTICLE_DESCRIPTION_MAX_LENGTH], a.description).toEqual([a.slug, true]);
    }
  });

  it("新しい2本の説明文には、題名にない言葉が入っている（題名のくり返しにしないため）", () => {
    const past = getArticle("kamoku-b-past-questions");
    for (const word of ["令和5〜8年度", "20問セット", "解説の有無"]) {
      expect(past.description).toContain(word);
      expect(past.title).not.toContain(word);
    }
    const time = getArticle("kamoku-b-study-time");
    for (const word of ["1か月・3か月", "受験日から逆算"]) {
      expect(time.description).toContain(word);
      expect(time.title).not.toContain(word);
    }
  });

  it("再帰・スタックとキューの記事の説明文にも、題名にない言葉が入っている", () => {
    const recursion = getArticle("kamoku-b-recursion");
    for (const word of ["字下げ", "出力の順", "終わる条件"]) {
      expect(recursion.description).toContain(word);
      expect(recursion.title).not.toContain(word);
    }
    const ds = getArticle("kamoku-b-data-structures");
    for (const word of ["空の条件", "参照の付け替え", "例題2問"]) {
      expect(ds.description).toContain(word);
      expect(ds.title).not.toContain(word);
    }
  });

  it("クラス・二分木とグラフの記事の説明文にも、題名にない言葉が入っている", () => {
    const cls = getArticle("kamoku-b-class");
    for (const word of ["コンストラクタ", "インスタンス", "未定義の参照"]) {
      expect(cls.description).toContain(word);
      expect(cls.title).not.toContain(word);
    }
    const tg = getArticle("kamoku-b-tree-graph");
    for (const word of ["左右の子", "二次元配列", "行と列の取り違え"]) {
      expect(tg.description).toContain(word);
      expect(tg.title).not.toContain(word);
    }
  });

  it("探索・整列の記事の説明文にも、題名にない言葉が入っている", () => {
    const search = getArticle("kamoku-b-search");
    for (const word of ["例題2問", "low・high・mid", "÷ 2 の商", "比べる回数"]) {
      expect(search.description).toContain(word);
      expect(search.title).not.toContain(word);
    }
    const sort = getArticle("kamoku-b-sort");
    for (const word of ["1周ごと", "2つの配列", "よくある間違い"]) {
      expect(sort.description).toContain(word);
      expect(sort.title).not.toContain(word);
    }
  });

  it("2026-11-21 より後に足した記事の題名は、後ろに付くサイト名と合わせて60文字以内", () => {
    // 後ろに付く文字（src/app/layout.tsx の title.template「%s｜基本情報技術者試験｜スタディしけん」）
    const suffix = "｜基本情報技術者試験｜スタディしけん";
    for (const slug of [
      "kamoku-b-class",
      "kamoku-b-tree-graph",
      "kamoku-b-search",
      "kamoku-b-sort",
      "kamoku-b-cbt-suspension",
    ]) {
      // [...文字列] ＝ 1文字ずつに分ける（length より、見た目の文字数に近い数え方）
      expect([slug, [...(getArticle(slug).title + suffix)].length <= 60]).toEqual([slug, true]);
    }
  });

  it("記事の一覧のページの説明文は 120 文字以内で、新しい話題が入っている", () => {
    const source = fs.readFileSync(path.join(ARTICLES_DIR, "page.tsx"), "utf8");
    // 定数 ARTICLES_DESCRIPTION の中身（"..." の中）を取り出す。[\s\S] ＝ 改行も含めた、どんな文字でも
    const description = /const ARTICLES_DESCRIPTION =\s*"([\s\S]*?)";/.exec(source)?.[1] ?? "";
    expect(description.length).toBeGreaterThan(0);
    expect(description.length).toBeLessThanOrEqual(ARTICLE_DESCRIPTION_MAX_LENGTH);
    expect(description).toContain("過去問");
    expect(description).toContain("勉強時間");
    expect(description).toContain("再帰");
    expect(description).toContain("スタック・キュー・連結リスト");
    expect(description).toContain("クラス");
    expect(description).toContain("木・グラフ");
    expect(description).toContain("探索・整列");
    expect(description).toContain("CBT休止");
  });
});

describe("記事「科目Bの過去問はどこにある？」の決まり", () => {
  const body = bodyOf(readArticleSource("kamoku-b-past-questions"));

  it("模擬試験の回の数（全○回）を書いていない（回が増えるたびに古くなるため）", () => {
    expect(body).not.toMatch(/全\s*[0-9０-９]+\s*回/);
  });

  it("このサイトの問題が IPA の過去問ではないことを書いている", () => {
    expect(body).toContain("IPA の過去問（公開問題・サンプル問題）ではありません");
  });

  it("IPA のページへのリンクは ipa.go.jp だけで、PDF（問題・解答そのもの）には直接リンクしていない", () => {
    const urls = [...body.matchAll(/"(https:\/\/[^"]+)"/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(url).toMatch(/^https:\/\/www\.ipa\.go\.jp\//);
    // 本文のリンク（定数 IPA の中の URL）は、PDF ではなく、PDF が載っているページを指す。
    // PDF の URL は IPA が差し替えると変わることがあり、ページのほうが長く使えるため
    const ipaBlock = /const IPA = \{([\s\S]*?)\} as const;/.exec(body)?.[1] ?? "";
    expect(ipaBlock).toContain("https://");
    expect(ipaBlock).not.toContain(".pdf");
  });

  it("模擬試験 第1回・練習セット・今日の1問・擬似言語を動かすページへのリンクがある", () => {
    expect(internalLinks(body)).toEqual(expect.arrayContaining(["/sets/mock-01", "/practice", "/q", "/playground"]));
  });
});

describe("記事「科目Bの勉強時間の目安」の決まり", () => {
  const body = bodyOf(readArticleSource("kamoku-b-study-time"));

  it("根拠のない時間数（「200時間」のような、2けた以上の時間）を書いていない", () => {
    // 「1時間」（たとえ話）は書いてよいので、2けた以上だけを調べる
    expect(body).not.toMatch(/[0-9０-９]{2,}\s*時間/);
  });

  it("模擬試験の回の数（全○回）を書いていない", () => {
    expect(body).not.toMatch(/全\s*[0-9０-９]+\s*回/);
  });

  it("模擬試験の点数が IPA の評価点に換算したものではないことを書いている", () => {
    expect(body).toContain("IPA の評価点に換算したものではありません");
  });

  it("勉強法・時間配分・合格点の記事と、1問ずつの演習・擬似言語を動かすページへのリンクがある", () => {
    expect(internalLinks(body)).toEqual(
      expect.arrayContaining([
        "/articles/kamoku-b-study-method",
        "/articles/kamoku-b-time-management",
        "/articles/kamoku-b-passing-score",
        "/single",
        "/playground",
        "/sets/mock-01",
      ]),
    );
  });
});

/*
  再帰・スタックとキューと連結リストの2本（2026-11-21）に共通の決まり。
  どちらも記事専用の例題をのせ、/playground で動かして確かめる流れの記事です。
  例題の答えそのものは、src/lib/article-programs.test.ts で実行して確かめています。
*/
for (const slug of ["kamoku-b-recursion", "kamoku-b-data-structures"]) {
  describe(`記事 ${slug} の決まり`, () => {
    const source = readArticleSource(slug);
    const body = bodyOf(source);

    it("例題のプログラムは src/lib/article-programs.ts から読んでいる（テストで実行して確かめたものと同じにするため）", () => {
      expect(body).toContain('from "@/lib/article-programs"');
    });

    it("配列の要素番号は「多くの問題で、問題文に『1から始まる』と書かれている」と書き、記述形式の決まりだとは書いていない", () => {
      expect(body).toContain("要素番号がいくつから始まるかの決まりがなく");
      expect(body).toContain("「配列の要素番号は1から始まる」のように書かれています");
    });

    it("模擬試験の回の数（全○回）を書いていない（回が増えるたびに古くなるため）", () => {
      expect(body).not.toMatch(/全\s*[0-9０-９]+\s*回/);
    });

    it("出典に、試験要綱と擬似言語の記述形式がある", () => {
      expect(body).toContain("youkou_ver5_6.pdf");
      expect(body).toContain("shiken_yougo_ver5_1.pdf");
    });

    it("先頭のコメントに、問題プールと形で比べたことと、runPseudo で確かめたことを書いている", () => {
      const header = source.slice(0, source.indexOf("\nimport "));
      expect(header).toContain("プログラムの形でも調べました");
      expect(header).toContain("runPseudo");
    });

    it("擬似言語を動かすページ・今日の1問・1問ずつ・模擬試験 第1回へのリンクがある", () => {
      expect(internalLinks(body)).toEqual(expect.arrayContaining(["/playground", "/q", "/single", "/sets/mock-01"]));
    });
  });
}

/*
  クラス・二分木とグラフの2本（2026-11-21）の決まり。
  上の再帰・スタックとキューの2本と同じく、記事専用の例題をのせ、/playground で動かして確かめる流れの記事です。
  例題の答えそのものは、src/lib/article-programs.test.ts で実行して確かめています。
*/
for (const slug of ["kamoku-b-class", "kamoku-b-tree-graph"]) {
  describe(`記事 ${slug} の決まり`, () => {
    const source = readArticleSource(slug);
    const body = bodyOf(source);

    it("例題のプログラムは src/lib/article-programs.ts から読んでいる", () => {
      expect(body).toContain('from "@/lib/article-programs"');
    });

    it("模擬試験の回の数（全○回）を書いていない", () => {
      expect(body).not.toMatch(/全\s*[0-9０-９]+\s*回/);
    });

    it("出典に、試験要綱と擬似言語の記述形式がある", () => {
      expect(body).toContain("youkou_ver5_6.pdf");
      expect(body).toContain("shiken_yougo_ver5_1.pdf");
    });

    it("先頭のコメントに、問題プールと形で比べたこと、実装の最後に調べ直したこと、runPseudo で確かめたことを書いている", () => {
      const header = source.slice(0, source.indexOf("\nimport "));
      expect(header).toContain("プログラムの形でも調べました");
      expect(header).toContain("実装の最後");
      expect(header).toContain("runPseudo");
    });

    it("擬似言語を動かすページ・今日の1問・1問ずつ・模擬試験 第1回へのリンクがある", () => {
      expect(internalLinks(body)).toEqual(expect.arrayContaining(["/playground", "/q", "/single", "/sets/mock-01"]));
    });
  });
}

/*
  探索・整列の2本（2026-11-24）の決まり。
  上の4本と同じく、記事専用の例題をのせ、/playground で動かして確かめる流れの記事です。
  例題の答え・表の値・記事に書いた /playground の引数は、src/lib/article-programs.test.ts で実行して確かめています。
  この2本は、問題プールに同じ分野の問題が多く、基本の型（挿入ソート・番兵・挿入位置の二分探索など）が空欄の答えになっているので、
  「書かないこと」もここで確かめます。
*/
for (const slug of ["kamoku-b-search", "kamoku-b-sort"]) {
  describe(`記事 ${slug} の決まり`, () => {
    const source = readArticleSource(slug);
    const body = bodyOf(source);

    it("例題のプログラムは src/lib/article-programs.ts から読んでいる", () => {
      expect(body).toContain('from "@/lib/article-programs"');
    });

    it("配列の要素番号は「多くの問題で、問題文に『1から始まる』と書かれている」と書き、記述形式の決まりだとは書いていない", () => {
      expect(body).toContain("要素番号がいくつから始まるかの決まりがなく");
      expect(body).toContain("「配列の要素番号は1から始まる」のように書かれています");
    });

    it("模擬試験の回の数（全○回）を書いていない", () => {
      expect(body).not.toMatch(/全\s*[0-9０-９]+\s*回/);
    });

    it("出典に、試験要綱と擬似言語の記述形式がある", () => {
      expect(body).toContain("youkou_ver5_6.pdf");
      expect(body).toContain("shiken_yougo_ver5_1.pdf");
    });

    it("先頭のコメントに、問題プールと比べたこと（空欄の答えになっている形）と、runPseudo で確かめたことを書いている", () => {
      const header = source.slice(0, source.indexOf("\nimport "));
      expect(header).toContain("問題プールと重ならないことの確かめ方");
      expect(header).toContain("空欄");
      expect(header).toContain("runPseudo");
    });

    it("擬似言語を動かすページ・今日の1問・1問ずつ・模擬試験 第1回・アルゴリズムの記事へのリンクがあり、2本どうしもリンクしている", () => {
      const other = slug === "kamoku-b-search" ? "/articles/kamoku-b-sort" : "/articles/kamoku-b-search";
      expect(internalLinks(body)).toEqual(
        expect.arrayContaining(["/playground", "/q", "/single", "/sets/mock-01", "/articles/kamoku-b-algorithm", other]),
      );
    });
  });
}

describe("記事「科目Bの探索」の決まり", () => {
  const body = bodyOf(readArticleSource("kamoku-b-search"));

  it("番兵・後ろから探す形・範囲の片方を mid のままにする二分探索を説明していない（問題の空欄の答えのため）", () => {
    expect(body).not.toContain("番兵");
    expect(body).not.toContain("後ろから");
    expect(body).not.toMatch(/high ← mid[^ ＋－]/);
    expect(body).not.toMatch(/low ← mid[^ ＋－]/);
  });

  it("試験要綱の出題範囲に「探索」が挙がっているとは書かず、ないことを書いている", () => {
    expect(body).toContain("「探索」という言葉はこの中にはありません");
  });
});

describe("記事「科目Bの整列（ソート）」の決まり", () => {
  const source = readArticleSource("kamoku-b-sort");
  const body = bodyOf(source);

  it("のせるプログラムは例題（DEADLINE_SORT_PROGRAM）だけで、挿入ソート・選択ソートのプログラムはのせない", () => {
    expect(body).toContain("DEADLINE_SORT_PROGRAM");
    expect([...body.matchAll(/<Program /g)].length).toBe(1);
  });

  it("安定な整列かどうかを扱っていない（同じ値の記録の順を問う問題があるため）", () => {
    expect(body).not.toContain("安定");
  });
});

describe("記事「科目Bのクラスの読み方」の決まり", () => {
  const body = bodyOf(readArticleSource("kamoku-b-class"));

  it("記述形式にクラスの宣言の決まりがないことと、「クラス: 名前」がこのサイトの書き方であることを書いている", () => {
    expect(body).toContain("クラスを宣言する書き方の決まりはありません");
    expect(body).toContain("このサイトが決めたもので、IPA の記述形式にはありません");
  });

  it("継承は、擬似言語を動かすページで実行できないことを書いている", () => {
    expect(body).toContain("継承");
    expect(body).toContain("このページでは実行できません");
  });

  it("試験要綱の出題範囲に「クラス」があるとは書いていない（要綱の一覧にない言葉なので）", () => {
    expect(body).toContain("試験要綱の出題範囲に「クラス」という言葉そのものはありません");
  });
});

describe("記事「科目Bの二分木・グラフの読み方」の決まり", () => {
  const body = bodyOf(readArticleSource("kamoku-b-tree-graph"));

  it("配列の要素番号は「多くの問題で、問題文に『1から始まる』と書かれている」と書き、記述形式の決まりだとは書いていない", () => {
    expect(body).toContain("要素番号がいくつから始まるかの決まりがなく");
    expect(body).toContain("「配列の要素番号は1から始まる」のように書かれています");
  });

  it("木を配列に入れる決まり（2k・2k ＋ 1）は、問題ごとに問題文で決められると書いている", () => {
    expect(body).toContain("問題ごとに問題文で決められる");
  });

  it("子から親の要素番号を求める式を書いていない（配信専用の問題の空欄の答えになっているため）", () => {
    expect(body).not.toMatch(/÷\s*2/);
    expect(body).not.toContain("親の要素番号");
  });

  it("画像を使わず、表と文字で表している（新しい画像を足さない）", () => {
    expect(body).not.toMatch(/<img|<Image|<svg/);
  });
});

describe("記事どうしのリンク", () => {
  it("本文の中の記事へのリンクは、どれも一覧にある記事を指している（リンク切れがない）", () => {
    const slugs = new Set(ARTICLES.map((a) => a.slug));
    for (const a of ARTICLES) {
      const links = internalLinks(readArticleSource(a.slug)).filter((href) => href.startsWith("/articles/"));
      for (const href of links) {
        expect([a.slug, href, slugs.has(href.replace("/articles/", ""))]).toEqual([a.slug, href, true]);
      }
    }
  });

  it("アルゴリズムの記事から再帰・スタックとキューの記事へ、トレースの記事から再帰の記事へリンクしている", () => {
    expect(internalLinks(readArticleSource("kamoku-b-algorithm"))).toEqual(
      expect.arrayContaining(["/articles/kamoku-b-recursion", "/articles/kamoku-b-data-structures"]),
    );
    expect(internalLinks(readArticleSource("kamoku-b-trace"))).toContain("/articles/kamoku-b-recursion");
    // 新しい2本どうしも、たがいにリンクしている
    expect(internalLinks(readArticleSource("kamoku-b-recursion"))).toContain("/articles/kamoku-b-data-structures");
    expect(internalLinks(readArticleSource("kamoku-b-data-structures"))).toContain("/articles/kamoku-b-recursion");
  });

  it("アルゴリズムの記事・擬似言語の記事から、クラス・二分木とグラフの記事へリンクし、2本どうしもたがいにリンクしている", () => {
    for (const from of ["kamoku-b-algorithm", "kamoku-b-pseudocode"]) {
      expect(internalLinks(readArticleSource(from)), from).toEqual(
        expect.arrayContaining(["/articles/kamoku-b-class", "/articles/kamoku-b-tree-graph"]),
      );
    }
    expect(internalLinks(readArticleSource("kamoku-b-class"))).toContain("/articles/kamoku-b-tree-graph");
    expect(internalLinks(readArticleSource("kamoku-b-tree-graph"))).toContain("/articles/kamoku-b-class");
  });

  it("アルゴリズムの記事と勉強法の記事から、探索・整列の記事へリンクしている", () => {
    for (const from of ["kamoku-b-algorithm", "kamoku-b-study-method"]) {
      expect(internalLinks(readArticleSource(from)), from).toEqual(
        expect.arrayContaining(["/articles/kamoku-b-search", "/articles/kamoku-b-sort"]),
      );
    }
  });

  it("「科目Bとは」と「勉強法」の記事から、新しい2本へリンクしている", () => {
    for (const from of ["kamoku-b-overview", "kamoku-b-study-method"]) {
      expect(internalLinks(readArticleSource(from)), from).toEqual(
        expect.arrayContaining(["/articles/kamoku-b-past-questions", "/articles/kamoku-b-study-time"]),
      );
    }
  });
});

describe("記事どうしのリンク（2026-11-25 の見直し：入口の記事から分野ごとの記事へ）", () => {
  it("「科目Bとは」の記事から、分野ごとの6本の記事へリンクしている（大きな語の入口から、分野の記事へつなぐ）", () => {
    expect(internalLinks(readArticleSource("kamoku-b-overview"))).toEqual(
      expect.arrayContaining([
        "/articles/kamoku-b-search",
        "/articles/kamoku-b-sort",
        "/articles/kamoku-b-recursion",
        "/articles/kamoku-b-data-structures",
        "/articles/kamoku-b-tree-graph",
        "/articles/kamoku-b-class",
      ]),
    );
  });

  it("擬似言語の読み方の記事から、探索・整列・再帰・スタックとキューの記事へリンクしている", () => {
    expect(internalLinks(readArticleSource("kamoku-b-pseudocode"))).toEqual(
      expect.arrayContaining([
        "/articles/kamoku-b-search",
        "/articles/kamoku-b-sort",
        "/articles/kamoku-b-recursion",
        "/articles/kamoku-b-data-structures",
      ]),
    );
  });

  it("トレースのやり方の記事から、探索・整列の記事へリンクしている", () => {
    expect(internalLinks(readArticleSource("kamoku-b-trace"))).toEqual(
      expect.arrayContaining(["/articles/kamoku-b-search", "/articles/kamoku-b-sort"]),
    );
  });

  it("リンクの文字に、ただ「探索の記事」「クラスの読み方の記事」とだけ書いた所がない（検索語を入れる）", () => {
    for (const a of ARTICLES) {
      const src = readArticleSource(a.slug);
      expect([a.slug, />\s*探索の記事\s*</.test(src)]).toEqual([a.slug, false]);
      expect([a.slug, />\s*クラスの読み方の記事\s*</.test(src)]).toEqual([a.slug, false]);
    }
  });
});

describe("splitRelatedArticles（記事の最後の「関連する記事」と「ほかの記事」）", () => {
  it("どの記事でも、関連する記事とほかの記事を合わせると、今の記事以外の全部の記事が1回ずつ入る", () => {
    for (const a of ARTICLES) {
      const { related, others } = splitRelatedArticles(a.slug);
      const slugs = [...related, ...others].map((x) => x.slug).sort();
      expect(slugs, a.slug).toEqual(ARTICLES.filter((x) => x.slug !== a.slug).map((x) => x.slug).sort());
    }
  });

  it("探索の記事では、分野（search）が重なるアルゴリズムの記事が関連する記事に入り、セキュリティの記事は入らない", () => {
    const { related, others } = splitRelatedArticles("kamoku-b-search");
    expect(related.map((a) => a.slug)).toContain("kamoku-b-algorithm");
    expect(others.map((a) => a.slug)).toContain("kamoku-b-security");
  });

  it("重なる分野の数が多い記事が先に来る（トレースの記事では、勉強法〈2つ重なる〉が再帰〈1つ〉より先）", () => {
    const slugs = splitRelatedArticles("kamoku-b-trace").related.map((a) => a.slug);
    expect(slugs.indexOf("kamoku-b-study-method")).toBeLessThan(slugs.indexOf("kamoku-b-recursion"));
  });

  it("分野を持たない記事（試験の全体の話）どうしは、たがいに関連する記事になる", () => {
    const slugs = splitRelatedArticles("kamoku-b-overview").related.map((a) => a.slug);
    expect(slugs).toEqual(
      expect.arrayContaining(["kamoku-b-passing-score", "kamoku-b-past-questions", "kamoku-b-time-management"]),
    );
  });

  it("どの記事とも分野が重ならない情報セキュリティの記事は、関連する記事が空になる", () => {
    expect(splitRelatedArticles("kamoku-b-security").related).toEqual([]);
  });
});

describe("pickArticlesForSubCategory（問題の分野に合う記事を選ぶ）", () => {
  /** 返った記事の名前だけを並べる（比べやすくするため） */
  const slugsOf = (subCategory: Parameters<typeof pickArticlesForSubCategory>[0], category: "algorithm" | "security", max?: number) =>
    pickArticlesForSubCategory(subCategory, category, max).map((a) => a.slug);

  it("分野が合う記事を、分野の解説の記事 → 勉強の進め方の記事の順で選ぶ", () => {
    // 配列（array）は、勉強法・勉強時間・擬似言語・トレースの記事に入っている。
    // 分野の解説（擬似言語・トレース）が先なので、勉強法・勉強時間は選ばれない
    expect(slugsOf("array", "algorithm")).toEqual(["kamoku-b-pseudocode", "kamoku-b-trace"]);
    // 基礎（basic）は、分野の解説が擬似言語の記事だけなので、2本目は勉強の進め方の記事（勉強法）になる
    expect(slugsOf("basic", "algorithm")).toEqual(["kamoku-b-pseudocode", "kamoku-b-study-method"]);
    // 再帰（recursion）は、再帰だけを扱う記事が先で、次がトレースの記事（分野の数が同じなら ARTICLES の順）
    expect(slugsOf("recursion", "algorithm")).toEqual(["kamoku-b-recursion", "kamoku-b-trace"]);
    expect(slugsOf("recursion", "algorithm", 3)).toEqual(["kamoku-b-recursion", "kamoku-b-trace", "kamoku-b-algorithm"]);
    // スタック・キュー（stack-queue）とリスト（list）は、スタック・キュー・連結リストの記事だけ
    expect(slugsOf("stack-queue", "algorithm")).toEqual(["kamoku-b-data-structures"]);
    expect(slugsOf("list", "algorithm")).toEqual(["kamoku-b-data-structures"]);
    // クラス・オブジェクト（oop）と木・グラフ（tree-graph）は、それぞれの記事だけ（2026-11-21 までは、代わりのアルゴリズムの記事だった）
    expect(slugsOf("oop", "algorithm")).toEqual(["kamoku-b-class"]);
    expect(slugsOf("tree-graph", "algorithm")).toEqual(["kamoku-b-tree-graph"]);
    // 探索（search）と整列（sort）は、それぞれの記事が先で、次が3つの分野を扱うアルゴリズムの記事（2026-11-24 から）
    expect(slugsOf("search", "algorithm")).toEqual(["kamoku-b-search", "kamoku-b-algorithm"]);
    expect(slugsOf("sort", "algorithm")).toEqual(["kamoku-b-sort", "kamoku-b-algorithm"]);
    // 認証（auth）は、セキュリティの記事だけ
    expect(slugsOf("auth", "security")).toEqual(["kamoku-b-security"]);
  });

  it("合う記事がないときは、分野ごとの代わりの記事を返す", () => {
    // 文字列処理（string）・暗号（crypto）は、どの記事の relatedSubCategories にも入っていない
    expect(slugsOf("string", "algorithm")).toEqual(["kamoku-b-algorithm"]);
    expect(slugsOf("crypto", "security")).toEqual(["kamoku-b-security"]);
  });

  it("max を超えない（max を変えると、その数まで返す）", () => {
    expect(slugsOf("array", "algorithm", 1)).toEqual(["kamoku-b-pseudocode"]);
    expect(slugsOf("array", "algorithm", 3)).toHaveLength(3);
    for (const sub of ALGORITHM_SUB_CATEGORIES) {
      expect(slugsOf(sub, "algorithm").length, sub).toBeLessThanOrEqual(2);
    }
  });

  it("どの分野でも1本以上を返し、返した記事は必ず ARTICLES にある（リンク切れにならない）", () => {
    const slugs = new Set(ARTICLES.map((a) => a.slug));
    const cases = [
      ...ALGORITHM_SUB_CATEGORIES.map((sub) => [sub, "algorithm"] as const),
      ...SECURITY_SUB_CATEGORIES.map((sub) => [sub, "security"] as const),
    ];
    for (const [sub, category] of cases) {
      const picked = slugsOf(sub, category);
      expect(picked.length, sub).toBeGreaterThan(0);
      for (const slug of picked) expect([sub, slug, slugs.has(slug)]).toEqual([sub, slug, true]);
    }
  });
});

/*
  検索語の受け持ち（2026-11-23。docs/spec/03-features.md 9-1、docs/research/seo-gsc-2026-11-23.md）。
  「CBT」の当日の流れ・時間の使い方は時間配分の記事に寄せ、概要の記事からそこへリンクします。
  同じ話を2つの記事にくわしく書くと、検索で同じ語を取り合って、どちらも上がりにくくなるためです。
*/
describe("検索語の受け持ち（科目Bの概要と時間配分）", () => {
  it("概要の記事から、時間配分の記事へのリンクがある", () => {
    expect(internalLinks(bodyOf(readArticleSource("kamoku-b-overview")))).toContain("/articles/kamoku-b-time-management");
  });

  it("時間配分の記事は、説明文に「時間配分」と「CBT」の両方を書き、模擬試験の一覧（/mock）へのリンクがある", () => {
    const article = getArticle("kamoku-b-time-management");
    expect(article.description).toContain("時間配分");
    expect(article.description).toContain("CBT");
    expect(internalLinks(bodyOf(readArticleSource("kamoku-b-time-management")))).toContain("/mock");
  });
});

describe("記事「CBT休止期間の受験計画と対策」と FAQ 構造化データ", () => {
  const body = bodyOf(readArticleSource("kamoku-b-cbt-suspension"));

  it("根拠のない勉強時間（2けた以上の時間）や模擬試験の回数（全○回）を書いていない", () => {
    expect(body).not.toMatch(/[0-9０-９]{2,}\s*時間/);
    expect(body).not.toMatch(/全\s*[0-9０-９]+\s*回/);
  });

  it("出典に IPA の実施予定ページ（cbt-202701-yotei.html）と試験要綱がある", () => {
    expect(body).toContain("cbt-202701-yotei.html");
    expect(body).toContain("youkou_ver5_6.pdf");
  });

  it("概要・勉強時間・時間配分の記事から CBT 休止の記事へリンクし、この記事からも関連ページへリンクしている", () => {
    for (const from of ["kamoku-b-overview", "kamoku-b-study-time", "kamoku-b-time-management"]) {
      expect(internalLinks(bodyOf(readArticleSource(from))), from).toContain("/articles/kamoku-b-cbt-suspension");
    }
    expect(internalLinks(body)).toEqual(
      expect.arrayContaining([
        "/articles/kamoku-b-overview",
        "/articles/kamoku-b-study-time",
        "/articles/kamoku-b-time-management",
        "/sets/mock-01",
        "/practice",
        "/playground",
        "/q",
      ]),
    );
  });

  it("よくある質問を持つ記事は ArticleFaq（FAQPage 構造化データ）を使っている", () => {
    for (const slug of ["kamoku-b-passing-score", "kamoku-b-past-questions", "kamoku-b-study-time", "kamoku-b-cbt-suspension"]) {
      expect(bodyOf(readArticleSource(slug)), slug).toContain("<ArticleFaq ");
    }
  });
});
