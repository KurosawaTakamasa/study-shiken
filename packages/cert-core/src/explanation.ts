/*
  ================================================================
  AWS 認定（CLF・SAA）の「読みやすい解説」の形
  ================================================================
  解説の部品（段落・見出し・箇条書き・表・覚えるポイント・流れの図・入れ子の図）は、
  AWS AI と同じものを使います（packages/aif-core/src/explanation.ts。部品の意味と決まりはそちらの説明）。
  同じ形にしておくと、画面の部品（このあと packages/cert-ui に移す ExplanationView）が
  AWS AI・CLF・SAA の解説を1つの部品で描けるためです（開発者の決定 Q10：画面は部品を共有する）。

  CLF・SAA ではそれに、コードのかたまりの部品（code）を1つ足します（開発者の決定 Q9）。
  SAA の解説で、ポリシーの JSON のどの行が効いているかを示すときなどに使います。

  aif-core のファイルは変えません（公開中の AWS AI の動きを変えないため）。
  aif-core の関数を「部品を足した形」に合わせて包んで使います。
*/

import {
  checkExpl as checkAifExpl,
  explPlainText as aifExplPlainText,
  type ExplBlock,
} from "@study-shiken/aif-core/explanation";

import { checkCode, CODE_LANGS, type CodeLang } from "./types";

export { splitBold } from "@study-shiken/aif-core/explanation";
export type { ExplBlock } from "@study-shiken/aif-core/explanation";

/** コードのかたまりの部品（中身の決まりは問題文の code と同じ。types.ts の checkCode） */
export type CodeExplBlock = { t: "code"; lang: CodeLang; text: string; caption?: string };

/*
  ■ 前提知識の箱（terms）と、やりとりの図（seq）（2026-12-06。情報処理安全確保支援士 SC）
    開発者の依頼「解説をより詳しく。初学者でもわかるように前提となる知識も解説。図解や表を使ってみやすく」。
    ・terms … 解説の初めに置く「この問題を解くのに要る言葉」の箱。言葉（term）と、ひとことの説明（desc）の組を並べる。
    ・seq   … シーケンス図（だれが、だれに、何を送るかを、上から時間の順に並べた図）。
              TLS のハンドシェイク・OAuth・Kerberos のように、登場する人（actors）の間でやりとりする仕組みを見せる。
              steps の from・to は actors の何番め（0 から数える）か。from と to が同じなら「自分の中の処理」。
              actors の名前は短く（6文字まで）する。4人並ぶとスマホでは1人の幅が 80px ほどしかなく、長い名前は言葉の途中で折れるため。
    どちらも AWS 認定の解説では使っていないが、同じ画面の部品（packages/cert-ui の ExplanationView）で描けるように、ここに置く。
*/

/** 前提知識の箱（言葉とひとことの説明の組） */
export type TermsExplBlock = { t: "terms"; title?: string; items: { term: string; desc: string }[] };

/** やりとりの図（シーケンス図）の1つのやりとり */
export type SeqStep = { from: number; to: number; text: string };

/** やりとりの図（シーケンス図） */
export type SeqExplBlock = { t: "seq"; actors: string[]; steps: SeqStep[]; caption?: string };

/** 前提知識の箱の言葉の数・やりとりの図の人の数・やりとりの数の範囲（多すぎると、スマホで読みにくくなるため） */
export const TERMS_ITEMS = { min: 1, max: 6 } as const;
export const SEQ_ACTORS = { min: 2, max: 4 } as const;
export const SEQ_STEPS = { min: 2, max: 10 } as const;

/*
  ■ 画像の図（figure）（2026-12-21。Claude Duet で作った問題の取り込み。docs/spec/24-duet-import.md 3）
    取り込む問題の解説には、SVG の図（G検定）や、ノードと矢印の図（AWS）があります。
    それらを画像のファイルにして、サイトの public/figures/<試験ID>/ に置き、解説の中で <img> として出します。
    SVG の文字を HTML としてそのまま流し込まないのは、SVG の中に <script> などが入っていても動かないようにするためです
    （<img> で読んだ SVG は、ブラウザが「ただの絵」として扱い、中のプログラムを動かさない。CLAUDE.md のルール7の考え方）。

    ・src … 画像の場所。"/figures/<試験ID>/<名前>.svg" か ".png" の形だけを許す（FIGURE_SRC）。
            形をしぼるのは、ほかのサイトの画像（https://…）や、フォルダをさかのぼる道（../）を書けないようにするため。
            住所の頭（basePath。例 /gkentei）は付けずに書く。画面の部品が付ける（packages/ui/src/base-path.ts）。
    ・alt … 代わりの文（必須）。画像が見えない人の読み上げソフト、画像が読めなかったときのために、図の中身を文で書く。
    ・caption … 図の下の説明（なくてもよい）。
*/

/** 画像の図の部品 */
export type FigureExplBlock = { t: "figure"; src: string; alt: string; caption?: string };

/**
 * 図の src の形。"/figures/<試験ID>/<名前>.svg|png" だけ。
 * 試験ID は英小文字と数字（gk・saa など）、名前は英小文字・数字・ハイフン（gk-1001・gk-1001-2 など）。
 * 「.」や「/」を名前に使えないので、"../" でフォルダをさかのぼる道は書けない。
 * () で囲んだ1つめが試験ID（match の [1]）。問題の試験と同じフォルダかを確かめるのに使う。
 */
export const FIGURE_SRC = /^\/figures\/([a-z0-9]+)\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:svg|png)$/;

/** CLF・SAA・SC の解説の部品1つ（AWS AI の部品 ＋ コード ＋ 前提知識の箱 ＋ やりとりの図 ＋ 画像の図） */
export type CertExplBlock = ExplBlock | CodeExplBlock | TermsExplBlock | SeqExplBlock | FigureExplBlock;

/** 空でない文字か */
const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

/**
 * 図の src が決まりの形かを確かめる（画面の部品が、出す前にも使う）。
 *
 * @param src 図の場所（JSON から読んだ値）
 * @param exam 試験の ID（渡すと、src の試験ID のフォルダがこの試験と同じかも確かめる。省略すると形だけ）
 * @returns 決まりの形なら true
 */
export function isFigureSrc(src: unknown, exam?: string): src is string {
  if (typeof src !== "string") return false;
  const m = FIGURE_SRC.exec(src);
  return m !== null && (exam === undefined || m[1] === exam);
}

/**
 * 画像の図（figure）を確かめる。
 * @param b 部品（JSON から読んだ値）
 * @param at エラーの文の頭（"expl[0]（figure）" など）
 * @param exam 試験の ID（渡すと、src の試験ID のフォルダが同じかも確かめる）
 * @returns 決まりに合わないところの説明の並び
 */
function checkFigure(b: Record<string, unknown>, at: string, exam?: string): string[] {
  const errors: string[] = [];
  const extra = Object.keys(b).filter((k) => !["t", "src", "alt", "caption"].includes(k));
  if (extra.length > 0) errors.push(`${at}：知らない項目 ${extra.join("・")} があります`);
  if (!isFigureSrc(b.src)) {
    errors.push(`${at}：src は "/figures/<試験ID>/<名前>.svg" か ".png" の形にしてください（名前は英小文字・数字・ハイフン）：${String(b.src)}`);
  } else if (exam !== undefined && !isFigureSrc(b.src, exam)) {
    // ほかの試験のフォルダの画像は、その試験のサイトにしか置かれないので、このサイトでは見えない
    errors.push(`${at}：src の試験ID のフォルダが、この試験（${exam}）と違います：${b.src}`);
  }
  // 代わりの文は必須（画像が見えない人・画像が読めなかったときのため）
  if (!isText(b.alt)) errors.push(`${at}：alt（図の代わりの文）は必須です`);
  if (b.caption !== undefined && !isText(b.caption)) errors.push(`${at}：caption が空です`);
  return errors;
}

/**
 * 解説の部品の並びの中の図の src を集める（形式チェックで、画像のファイルが public にあるかを調べるため）。
 *
 * @param expl 解説の部品の並び（JSON から読んだ値。形が違うものは飛ばす）
 * @returns 図の src の並び（同じものは1つにまとめる）
 */
export function figureSources(expl: unknown): string[] {
  if (!Array.isArray(expl)) return [];
  const srcs = expl.flatMap((b: unknown) => {
    const o = b as { t?: unknown; src?: unknown } | null;
    return o && typeof o === "object" && o.t === "figure" && typeof o.src === "string" ? [o.src] : [];
  });
  return [...new Set(srcs)];
}

/**
 * 前提知識の箱（terms）を確かめる。
 * @param b 部品（JSON から読んだ値）
 * @param at エラーの文の頭（"expl[0]（terms）" など）
 * @returns 決まりに合わないところの説明の並び
 */
function checkTerms(b: Record<string, unknown>, at: string): string[] {
  const errors: string[] = [];
  const extra = Object.keys(b).filter((k) => !["t", "title", "items"].includes(k));
  if (extra.length > 0) errors.push(`${at}：知らない項目 ${extra.join("・")} があります`);
  if (b.title !== undefined && !isText(b.title)) errors.push(`${at}：title が空です`);
  const items = b.items;
  if (!Array.isArray(items) || items.length < TERMS_ITEMS.min || items.length > TERMS_ITEMS.max) {
    errors.push(`${at}：items は ${TERMS_ITEMS.min}〜${TERMS_ITEMS.max} 個にしてください`);
    return errors;
  }
  items.forEach((it: unknown, j) => {
    const o = it as Record<string, unknown> | null;
    if (!o || typeof o !== "object" || !isText(o.term) || !isText(o.desc))
      errors.push(`${at}：items[${j}] は { term, desc }（どちらも空でない文字）にしてください`);
  });
  return errors;
}

/**
 * やりとりの図（seq）を確かめる。
 * @param b 部品（JSON から読んだ値）
 * @param at エラーの文の頭
 * @returns 決まりに合わないところの説明の並び
 */
function checkSeq(b: Record<string, unknown>, at: string): string[] {
  const errors: string[] = [];
  const extra = Object.keys(b).filter((k) => !["t", "actors", "steps", "caption"].includes(k));
  if (extra.length > 0) errors.push(`${at}：知らない項目 ${extra.join("・")} があります`);
  const actors = b.actors;
  if (!Array.isArray(actors) || actors.length < SEQ_ACTORS.min || actors.length > SEQ_ACTORS.max || !actors.every(isText)) {
    errors.push(`${at}：actors は ${SEQ_ACTORS.min}〜${SEQ_ACTORS.max} 個の空でない文字にしてください`);
    return errors;
  }
  const steps = b.steps;
  if (!Array.isArray(steps) || steps.length < SEQ_STEPS.min || steps.length > SEQ_STEPS.max) {
    errors.push(`${at}：steps は ${SEQ_STEPS.min}〜${SEQ_STEPS.max} 個にしてください`);
    return errors;
  }
  const okIndex = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < actors.length;
  steps.forEach((st: unknown, j) => {
    const o = st as Record<string, unknown> | null;
    if (!o || typeof o !== "object" || !okIndex(o.from) || !okIndex(o.to) || !isText(o.text))
      errors.push(`${at}：steps[${j}] は { from, to（actors の番号 0〜${actors.length - 1}）, text } にしてください`);
  });
  if (b.caption !== undefined && !isText(b.caption)) errors.push(`${at}：caption が空です`);
  return errors;
}

/**
 * 解説の部品の並びが、決まりどおりかを確かめる。
 *
 * コードの部品は、ここで types.ts の checkCode を使って確かめます。
 * それ以外の部品は aif-core の checkExpl に任せますが、コードの部品をそのまま渡すと「知らない部品」と言われるので、
 * コードの部品のところには「正しい段落」を仮に置いてから渡します。並びの番号（expl[3] など）がずれず、
 * エラーの文の番号が、もとの並びの番号と合うようにするためです。
 *
 * @param expl key の expl（JSON から読んだ値なので、型は分からない前提で調べる）
 * @param langs コードの部品に使ってよい言語（試験の設定の codeLangs。省略すると AWS 認定の言語。SC は Java なども使える）
 * @param exam 試験の ID（渡すと、図の src がこの試験のフォルダ /figures/<試験ID>/ かも確かめる。省略すると形だけ）
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkExpl(expl: unknown, langs: readonly string[] = CODE_LANGS, exam?: string): string[] {
  if (!Array.isArray(expl) || expl.length === 0) return ["expl は1つ以上の部品の並びにしてください"];
  const errors: string[] = [];
  const stand = expl.map((b: unknown, i) => {
    const t = b && typeof b === "object" ? (b as { t?: unknown }).t : undefined;
    if (t === "code") {
      const { t: _t, ...code } = b as Record<string, unknown>;
      errors.push(...checkCode(code, langs).map((e) => `expl[${i}]（code）：${e.replace(/^code：/, "")}`));
      return { t: "p", text: "（コード）" };
    }
    // 前提知識の箱・やりとりの図も、コードと同じく、ここで確かめてから「正しい段落」を仮に置いて渡す
    if (t === "terms") {
      errors.push(...checkTerms(b as Record<string, unknown>, `expl[${i}]（terms）`));
      return { t: "p", text: "（前提知識）" };
    }
    if (t === "seq") {
      errors.push(...checkSeq(b as Record<string, unknown>, `expl[${i}]（seq）`));
      return { t: "p", text: "（やりとりの図）" };
    }
    // 画像の図も同じく、ここで確かめる（aif-core は figure を知らないため）
    if (t === "figure") {
      errors.push(...checkFigure(b as Record<string, unknown>, `expl[${i}]（figure）`, exam));
      return { t: "p", text: "（図）" };
    }
    return b;
  });
  return [...checkAifExpl(stand), ...errors];
}

/**
 * 画面に出す解説の部品を返す。expl があればそれを、なければ explanation を1つの段落にして返す。
 *
 * @param key 正解・解説のうち、explanation と expl
 * @returns 解説の部品の並び
 */
export function explBlocksOf(key: { explanation: string; expl?: CertExplBlock[] }): CertExplBlock[] {
  return key.expl && key.expl.length > 0 ? key.expl : [{ t: "p", text: key.explanation }];
}

/**
 * 解説の部品の中の文をすべてつなげる（中身の比べ合わせ・検索などに使う）。
 *
 * @param expl 解説の部品の並び
 * @returns 文をつなげたもの（** は外す。コードは中身をそのまま入れる。図は代わりの文と説明を入れる）
 */
export function explPlainText(expl: CertExplBlock[]): string {
  return expl
    .map((b) => {
      // 図は、画像の場所（src）ではなく、中身を文で書いた alt と caption を入れる（比べ合わせ・検索で、図の中身も見られるように）
      if (b.t === "figure") return [b.alt, b.caption ?? ""].filter(Boolean).join("\n").replaceAll("**", "");
      if (b.t === "code") return [b.caption ?? "", b.text].filter(Boolean).join("\n");
      if (b.t === "terms") return [b.title ?? "", ...b.items.map((it) => `${it.term}：${it.desc}`)].filter(Boolean).join("\n").replaceAll("**", "");
      if (b.t === "seq")
        return [...b.actors, ...b.steps.map((st) => st.text), b.caption ?? ""].filter(Boolean).join("\n").replaceAll("**", "");
      return aifExplPlainText([b]);
    })
    .join("\n");
}

/*
  ■ 文の中のコード（`…`）（2026-12-15。Python 3 実践試験の PY-4）
    Python 3 実践試験の解説は、文の中のコードをバッククォート（`）で囲んで書きます（例：「`print(x)` は…」）。
    今までの splitBold（aif-core。**…** だけを見る）では、
      - バッククォートがそのまま画面に出る
      - コードの中の `**kw`（Python の「キーワード引数をまとめて受け取る」書き方）の ** が、太字の印として読まれ、表示がくずれる
    ため、文を「ふつう／太字／コード」に分ける splitInline を足しました。
    splitBold は、AWS AI（apps/aif）などほかのアプリも使っているので変えずに残し、新しい関数として足しています。
    バッククォートのない文では、splitInline は splitBold と同じ切り方になります（code はいつも false。単体テストで確かめる）。
    2026-12-15 の時点で、Python 3 実践試験のほかの試験の解説には、バッククォートは1つもありません（見た目は変わらない）。

  ■ 決まり
    1. 先に、バッククォートで囲まれた部分（改行を含まない1文字以上）をコードとして取り出す。中の ** は太字の印にしない。
       閉じていないバッククォートは、ふつうの文字のまま出す。
    2. コードの外の ** を、左から2つずつ組にして、その間を太字にする（組にならない最後の1つは、ふつうの文字のまま）。
       「**`__cause__` 属性**」のように、太字の中にコードがあってもよい（そのコードは太字のコードになる）。
*/

/** 文の一切れ（ふつう・太字・コード）。bold と code は両方 true になることがある（太字の中のコード） */
export type InlinePart = { text: string; bold: boolean; code: boolean };

/** バッククォートで囲まれた部分（改行を含まない1文字以上）。() 付きなので split で区切りの中身も残る */
const CODE_SPAN = /`([^`\n]+)`/;

/**
 * 文を「ふつう／太字／コード」の切れに分ける（画面の部品 ExplanationView・用語のリンク glossary-link.ts が使う）。
 *
 * HTML の文字列を作らずに、切れの並びにして返すのは、React に1つずつ安全に書き出してもらうためです
 * （dangerouslySetInnerHTML は使わない）。
 *
 * @param text 文（例："呼び出しで `**辞書` と書くと，**キーワード引数**に展開されます。"）
 * @returns 切れの並び（例：[{ "呼び出しで ", ふつう }, { "**辞書", コード }, { " と書くと，", ふつう }, { "キーワード引数", 太字 }, { "に展開されます。", ふつう }]）
 */
export function splitInline(text: string): InlinePart[] {
  // 1. コードとそれ以外に分ける。split に () 付きの正規表現を渡すと、奇数番めがバッククォートの中身になる
  const pieces = text.split(new RegExp(CODE_SPAN.source, "g")).map((t, i) => ({ text: t, code: i % 2 === 1 }));

  // 2. コードの外の ** の数を数える。奇数なら、最後の1つは組にならないので、ふつうの文字として残す
  const markerCount = pieces.filter((p) => !p.code).reduce((n, p) => n + (p.text.match(/\*\*/g)?.length ?? 0), 0);
  let usable = markerCount - (markerCount % 2);

  const out: InlinePart[] = [];
  /** 切れを1つ足す（空の切れは足さない。前と同じ種類なら、つなげる） */
  const push = (t: string, bold: boolean, code: boolean) => {
    if (t.length === 0) return;
    const last = out.at(-1);
    if (last && last.bold === bold && last.code === code) last.text += t;
    else out.push({ text: t, bold, code });
  };

  let bold = false;
  for (const p of pieces) {
    if (p.code) {
      push(p.text, bold, true);
      continue;
    }
    // コードの外：** のところで太字を切りかえる（組にできる数だけ）
    let rest = p.text;
    let at = rest.indexOf("**");
    while (at !== -1 && usable > 0) {
      push(rest.slice(0, at), bold, false);
      bold = !bold;
      usable -= 1;
      rest = rest.slice(at + 2);
      at = rest.indexOf("**");
    }
    push(rest, bold, false);
  }
  return out;
}
