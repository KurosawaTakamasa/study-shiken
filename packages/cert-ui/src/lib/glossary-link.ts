/*
  ================================================================
  解説の文の中から「用語集の語」を探して、用語のページへのリンクにする場所を決める（2026-12-06。情報処理安全確保支援士 SC）
  ================================================================
  開発者の依頼（2026-12-06）：「情報処理安全確保支援士の解説で、出てくる用語の詳細な解説ページを別で作成して
  リンクで見られるようにして下さい。用語集的な使い方ができるように。問題解説ではその用語にリンクを貼る」。

  このファイルは、画面を持たない「純粋な関数」だけを置きます（同じ入力なら、いつも同じ結果を返す関数。単体テストがしやすい）。
  画面の部品（ExplanationView）は、ここで決めた「どこをリンクにするか」の結果を、そのまま描くだけです。

  ■ 用語の一覧を渡したときだけリンクする
    この部品（packages/cert-ui）は、AWS 認定（CLF・SAA・AIB）のサイトとも共有しています。
    用語集があるのは今は SC だけなので、用語の一覧（GlossaryLink の並び）を渡したときだけリンクにし、
    渡さなければ今までとまったく同じ表示になるようにしています（ほかの試験の画面を変えないため）。

  ■ リンクにする決まり
    1. 前提知識の箱（terms）の言葉（term）は、用語集の語（term か aliases）と同じなら、その語のページへのリンクにする。
    2. 本文（段落 p・箇条書き ul・表のセル・ポイント point）の中の用語集の語は、1つの解説の中で、その用語の「最初の1回」だけリンクにする。
       同じ語が何度もリンクになると、文が青い下線だらけになって読みにくいためです（Wikipedia などの「初出だけリンク」と同じ考え方）。
       前提知識の箱のリンクは、この「1回」には数えません。箱は解説のはじめに別に置かれる部品で、本文を読み進めた先でも
       「この語の詳しい説明はここ」と分かるほうが、初めて学ぶ人の役に立つためです。
    3. 長い語から先に合わせる（「公開鍵暗号方式」があれば、その中の「公開鍵暗号」は別にリンクしない）。
       左から順に読み、同じ位置で合う語のうち、いちばん長いものを使います（「最左最長一致」という、字句解析でよく使う決まり）。
       すでにリンクにした用語の語に合ったときは、リンクにはしませんが、その文字は読み飛ばします
       （長い語の中の短い語だけが、あとからリンクになるのを防ぐため）。
    4. 誤って短い語の一部に合わないように、英字・数字の語は「語の境目」を見る。
       例：「DH」は「ECDHE」の中では合わせない。「SHA-2」は「SHA-256」の中では合わせない（後ろが数字のため）。
       カタカナの語も同じく、前後がカタカナなら合わせない（「トークン」を「アクセストークン」の中で合わせない）。
    5. 1文字の語と、記号だけの語（「⊕」など）は使わない（文のあちこちに合ってしまうため）。

  ■ 太字（**…**）との関係
    解説の文は **…** で太字を書きます（splitBold）。先に太字で分けてから、その中で語を探します。
    語が太字の境目をまたぐことはありません（またぐ語は、リンクにしない）。

  ■ コード（`…`）との関係（2026-12-15。Python 3 実践試験 PY-4）
    Python の試験の解説では、コードを `…` で書きます（例：`**辞書`）。今は太字とコードを一緒に分ける splitInline を使います。
    バッククォートのない文では、splitInline は splitBold と同じ結果になります（ほかの試験の表示は変わりません）。
    コードの切れの中は、用語のリンクにしません（コードの文字は、そのまま見せたいため）。
*/

import { splitInline, type CertExplBlock } from "@study-shiken/cert-core/explanation";

/** 用語集の1語（リンクに要るものだけ。意味や本文は入れない＝ブラウザに送る量を小さくするため） */
export type GlossaryLink = {
  /** 用語のページの URL の名前（/glossary/<slug>） */
  slug: string;
  /** 用語の見出しの語（例：「AES」） */
  term: string;
  /** 別名・表記ゆれ（例：「ディジタル署名」「電子署名」） */
  aliases?: readonly string[];
};

/** 探すための1つの語（どの用語の語か） */
type Pattern = { text: string; slug: string };

/**
 * 語を探すための下ごしらえ（用語の一覧から1回だけ作り、何度も使う）。
 * 先頭の1文字ごとに語をまとめておくと、文の各位置で「その文字で始まる語」だけを試せばよく、速く探せる。
 */
export type GlossaryMatcher = {
  /** 先頭の1文字 → その文字で始まる語（長い順） */
  byFirst: ReadonlyMap<string, readonly Pattern[]>;
  /** そろえた語（normalizeTerm）→ 用語の slug（前提知識の箱の言葉と比べるため） */
  exact: ReadonlyMap<string, string>;
};

/** 文の一切れ（ふつうの文字・太字・コード・リンク）。code は `…` で書いたコードの切れのときだけ true */
export type LinkedPiece = { text: string; bold: boolean; code?: boolean; slug?: string };

/**
 * 語をそろえる（比べるときだけ使う）。NFKC（全角の英数字を半角に、などの Unicode の決まった直し方）・
 * カタカナをひらがなに・英字を小文字に・空白を消す。
 *
 * 例：「ＡＥＳ」「aes」→「aes」、「デジタル署名」→「でじたる署名」
 *
 * @param s 語
 * @returns そろえた語
 */
export function normalizeTerm(s: string): string {
  return (
    s
      .normalize("NFKC")
      // カタカナ（ァ〜ヶ。U+30A1〜U+30F6）を、同じ音のひらがな（U+3041〜）に。文字の番号の差は 0x60
      .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
      .toLowerCase()
      .replace(/\s+/g, "")
  );
}

/** 英字・数字か（語の境目を見るため） */
const isAlnum = (c: string | undefined) => c !== undefined && /[A-Za-z0-9]/.test(c);
/** カタカナ（長音の「ー」を含む）か */
const isKatakana = (c: string | undefined) => c !== undefined && /[ァ-ヺー]/.test(c);
/** 文字（英字・数字・かな・漢字）を1つでも含むか（記号だけの語を除くため） */
const hasLetter = (s: string) => /[\p{L}\p{N}]/u.test(s);

/**
 * 用語の一覧から、語を探すための下ごしらえを作る。
 *
 * @param links 用語の一覧
 * @returns 下ごしらえ（GlossaryMatcher）
 */
export function buildGlossaryMatcher(links: readonly GlossaryLink[]): GlossaryMatcher {
  const byFirst = new Map<string, Pattern[]>();
  const exact = new Map<string, string>();
  const seen = new Set<string>();
  for (const l of links) {
    for (const raw of [l.term, ...(l.aliases ?? [])]) {
      const text = raw.trim();
      // 1文字の語・記号だけの語は使わない（上の説明の5）
      if ([...text].length < 2 || !hasLetter(text)) continue;
      // 同じ語が2つの用語にあれば、先に書いた用語を使う（一覧の並びで決まるように）
      if (seen.has(text)) continue;
      seen.add(text);
      const first = text[0];
      const list = byFirst.get(first) ?? [];
      list.push({ text, slug: l.slug });
      byFirst.set(first, list);
      const key = normalizeTerm(text);
      if (!exact.has(key)) exact.set(key, l.slug);
    }
  }
  // それぞれの先頭の文字の中で、長い語から試すように並べる（上の説明の3）
  for (const list of byFirst.values()) list.sort((a, b) => b.text.length - a.text.length);
  return { byFirst, exact };
}

/**
 * 文の i 文字めから、語 p が「語の境目を守って」合うか（上の説明の4）。
 *
 * @param text 文
 * @param i 合わせ始める位置
 * @param p 語
 */
function matchesAt(text: string, i: number, p: string): boolean {
  if (!text.startsWith(p, i)) return false;
  const before = text[i - 1];
  const after = text[i + p.length];
  if (isAlnum(p[0]) && isAlnum(before)) return false;
  if (isAlnum(p[p.length - 1]) && isAlnum(after)) return false;
  if (isKatakana(p[0]) && isKatakana(before)) return false;
  if (isKatakana(p[p.length - 1]) && isKatakana(after)) return false;
  return true;
}

/**
 * 太字のない1切れの文から、リンクにする語を探して、切れに分ける。
 *
 * @param text 文
 * @param bold この切れが太字か
 * @param matcher 下ごしらえ
 * @param used もうリンクにした用語の slug（この関数が、新しくリンクにした slug を足す）
 * @returns 切れの並び
 */
function linkPlain(text: string, bold: boolean, matcher: GlossaryMatcher, used: Set<string>): LinkedPiece[] {
  const out: LinkedPiece[] = [];
  let buf = "";
  let i = 0;
  while (i < text.length) {
    const hit = (matcher.byFirst.get(text[i]) ?? []).find((p) => matchesAt(text, i, p.text));
    if (!hit) {
      buf += text[i];
      i += 1;
      continue;
    }
    if (used.has(hit.slug)) {
      // もうリンクにした用語：リンクにはせず、語の分だけ読み飛ばす（中の短い語をリンクにしないため）
      buf += hit.text;
    } else {
      if (buf) out.push({ text: buf, bold });
      buf = "";
      out.push({ text: hit.text, bold, slug: hit.slug });
      used.add(hit.slug);
    }
    i += hit.text.length;
  }
  if (buf) out.push({ text: buf, bold });
  return out;
}

/**
 * 1つの文（**太字**・`コード` を含んでよい）を、ふつう・太字・コード・リンクの切れに分ける。
 * コードの切れは、リンクにせず、そのまま1切れで返す。
 *
 * @param text 文
 * @param matcher 下ごしらえ
 * @param used もうリンクにした用語の slug（新しくリンクにしたものを足す）
 * @returns 切れの並び
 */
export function linkText(text: string, matcher: GlossaryMatcher, used: Set<string>): LinkedPiece[] {
  return splitInline(text).flatMap((part) =>
    part.code ? [{ text: part.text, bold: part.bold, code: true }] : linkPlain(part.text, part.bold, matcher, used),
  );
}

/**
 * 前提知識の箱の言葉が、用語集のどの語か（同じ語のときだけ。部分一致はしない）。
 *
 * 前提知識の言葉は「鍵交換（鍵共有）」のように、かっこで別の言い方を添えることがあるので、
 * まず全体で比べ、合わなければ、かっこの前の部分でも比べる。
 *
 * @param term 前提知識の箱の言葉（**…** を含んでよい）
 * @param matcher 下ごしらえ
 * @returns 用語の slug（用語集にない言葉なら undefined）
 */
export function findTermSlug(term: string, matcher: GlossaryMatcher): string | undefined {
  const plain = term.replaceAll("**", "");
  const whole = matcher.exact.get(normalizeTerm(plain));
  if (whole) return whole;
  const head = plain.split(/[（(]/)[0];
  return head && head !== plain ? matcher.exact.get(normalizeTerm(head)) : undefined;
}

/**
 * 解説の中で、どの文をどう切るか（リンクの場所）を決めた結果。
 * キーは「部品の番号.場所」（例："3.p"・"4.items.1"・"5.rows.0.2"・"0.terms.1"）。
 * 表は、スマホではカード・PC では表と2回描くので、文ごとに先に決めておき、どちらの描き方でも同じ結果を使う。
 */
export type ExplLinkPlan = ReadonlyMap<string, LinkedPiece[]>;

/**
 * 解説の部品の並びから、リンクの場所を決める（上の説明の1〜3。部品の並びの順に読む）。
 *
 * @param expl 解説の部品の並び
 * @param matcher 下ごしらえ
 * @returns リンクの場所（ExplLinkPlan）
 */
export function planExplLinks(expl: readonly CertExplBlock[], matcher: GlossaryMatcher): ExplLinkPlan {
  const plan = new Map<string, LinkedPiece[]>();
  // 本文で、もうリンクにした用語（1つの解説の中で共有する）
  const used = new Set<string>();
  expl.forEach((b, i) => {
    switch (b.t) {
      case "terms":
        // 前提知識の箱：言葉全体を1つのリンクにする（本文の「1回」には数えない）
        b.items.forEach((it, j) => {
          const slug = findTermSlug(it.term, matcher);
          if (slug) plan.set(`${i}.terms.${j}`, [{ text: it.term.replaceAll("**", ""), bold: false, slug }]);
        });
        break;
      case "p":
      case "point":
        plan.set(`${i}.p`, linkText(b.text, matcher, used));
        break;
      case "ul":
        b.items.forEach((item, j) => plan.set(`${i}.items.${j}`, linkText(item, matcher, used)));
        break;
      case "table":
        // 表の見出し（head）はリンクにしない（列の名前なので）。セルは行ごとに、左から順に
        b.rows.forEach((row, r) => row.forEach((cell, c) => plan.set(`${i}.rows.${r}.${c}`, linkText(cell, matcher, used))));
        break;
      default:
        // 見出し（h）・図（flow・nest・seq）・コード（code）はリンクにしない（図の枠の中の文字は短く、リンクにすると押しにくいため）
        break;
    }
  });
  return plan;
}
