"use client";
/*
  解答画面の道具：マーカー・打ち消し線・メモ・画面の色（2026-12-14 開発者の依頼）。

  開発者が AWS の本番の試験（テストセンターの CBT）を受けたときの画面に合わせた：
    - 問題の画面の左上に「マーカー」「打ち消し線」「メモ」のボタンがある
    - 問題文や選択肢の文字を選んでからボタンを押すと、そこにマーカー・打ち消し線が引ける。マーカーは色を選べる
    - メモが書ける
    - 画面の右上のプルダウンで、地の色と文字の色の組み合わせを選べる
  このファイルは、AWS の4つのサイト（AWS AI・CLF・SAA・AIB）の解答画面（ExamRunner）から使う。
  Python 3 実践試験（2026-12-15 の PY-4）も、本番が CBT（テストセンターのパソコンで受ける試験）なので使う（開発者の決定 Q6）（packages/cert-ui の ExamRunner の CBT_TOOL_EXAMS）。

  ■ 覚えておく場所
    マーカー・打ち消し線・メモ … その回を解いているあいだだけ（画面の中の状態）。提出・読み込み直しで消える
                                 （本番の試験でも、メモや印は試験の中だけのもの。サーバーにも送らない）
    画面の色                   … その端末の localStorage（color-scheme.ts）。次に解くときも同じ色
*/
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { CODE_CHOICE_TEXT_CLASS } from "../choice-text";

import {
  MARKER_COLORS,
  MARKER_COLOR_NAMES,
  addAnnotation,
  removeRange,
  segmentsOf,
  type Annotation,
  type FieldRange,
  type MarkerColor,
} from "./annotations";
import { COLOR_SCHEMES, colorSchemeStyle, readColorScheme, saveColorScheme, type ColorSchemeId } from "./color-scheme";

/** マーカーの地の色（文字はどの画面の色でも黒にして、読める差を保つ） */
const MARKER_BG: Record<MarkerColor, string> = {
  yellow: "#fff176",
  green: "#b9f6ca",
  pink: "#ffc1e3",
  blue: "#b3e5fc",
};

/** 道具の状態をまとめたもの（useCbtTools が返す） */
export type CbtTools = ReturnType<typeof useCbtTools>;

/**
 * 解答画面の道具の状態（マーカー・打ち消し線・メモ・画面の色）をまとめて持つフック。
 * フック ＝ use から始まる関数。部品の中で状態（useState など）を持つための React のしくみ。
 *
 * @param questionId 今開いている問題の ID（問題ごとに印とメモを分けて持つ）
 */
export function useCbtTools(questionId: string | undefined) {
  // 問題の ID ごとの、引いた印の一覧とメモ
  const [annotations, setAnnotations] = useState<Record<string, Annotation[]>>({});
  const [memos, setMemos] = useState<Record<string, string>>({});
  const [markerColor, setMarkerColor] = useState<MarkerColor>("yellow");
  const [memoOpen, setMemoOpen] = useState(false);
  // 「先に文字を選んでください」などの案内。どの問題で出したものかも持ち、ほかの問題に移ったら出さない
  const [hintFor, setHintFor] = useState<{ questionId: string; text: string } | null>(null);
  const setHint = (text: string) => setHintFor(text && questionId ? { questionId, text } : null);
  /*
    画面の色。localStorage から読む。
    サーバーで描くときは localStorage がないので「標準」になるが、色を使うのは「開始する」を押したあと
    （ブラウザの中で描く画面）だけなので、サーバーの画面とずれることはない
  */
  const [scheme, setScheme] = useState<ColorSchemeId>(() => (typeof window === "undefined" ? "standard" : readColorScheme()));

  /*
    マーカー・打ち消し線を引ける範囲（問題文と選択肢）を囲む要素。
    ref の関数（要素ができたとき・消えたときに呼ばれる）で受け取り、状態として持つ
  */
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  /*
    最後に選んだ文字の範囲。ボタンを押すと、ブラウザによっては選んだ範囲が消えてしまうので、
    選んだ時点で覚えておく（selectionchange ＝ 文字の選び方が変わるたびに来る知らせ）
  */
  // どの問題で選んだ範囲かも持ち、ほかの問題に移ったら使わない
  const [picked, setPicked] = useState<{ questionId: string; ranges: FieldRange[] } | null>(null);
  useEffect(() => {
    if (!area || !questionId) return;
    const qid = questionId;
    function onChange() {
      if (!area) return;
      const ranges = readSelectedRanges(area);
      if (ranges.length > 0) setPicked({ questionId: qid, ranges });
    }
    document.addEventListener("selectionchange", onChange);
    return () => document.removeEventListener("selectionchange", onChange);
  }, [area, questionId]);
  const lastRanges = picked && picked.questionId === questionId ? picked.ranges : [];
  const hint = hintFor && hintFor.questionId === questionId ? hintFor.text : "";

  const list = questionId ? (annotations[questionId] ?? []) : [];

  /**
   * 選んだ範囲に、印を引く（または消す）。範囲がなければ案内を出す。
   *
   * @param change 1つの範囲について、一覧をどう変えるか
   */
  function applyToSelection(change: (cur: Annotation[], r: FieldRange) => Annotation[]) {
    if (!questionId) return;
    if (lastRanges.length === 0) {
      setHint("先に、問題文か選択肢の文字をなぞって選んでください。");
      return;
    }
    let next = list;
    for (const r of lastRanges) next = change(next, r);
    setAnnotations({ ...annotations, [questionId]: next });
    setPicked(null);
    window.getSelection()?.removeAllRanges();
    setHint("");
  }

  return {
    setArea,
    list,
    markerColor,
    memoOpen,
    hint,
    scheme,
    memo: questionId ? (memos[questionId] ?? "") : "",
    schemeStyle: colorSchemeStyle(scheme),
    /** 選んだ文字にマーカーを引く */
    mark: () => applyToSelection((cur, r) => addAnnotation(cur, r, "marker", markerColor)),
    /** 選んだ文字に打ち消し線を引く */
    strike: () => applyToSelection((cur, r) => addAnnotation(cur, r, "strike")),
    /** 選んだ文字の印を消す */
    erase: () => applyToSelection((cur, r) => removeRange(cur, r)),
    /** この問題の印をすべて消す */
    clearAll: () => {
      if (!questionId) return;
      setAnnotations({ ...annotations, [questionId]: [] });
      setHint("");
    },
    setMarkerColor,
    toggleMemo: () => setMemoOpen(!memoOpen),
    setMemo: (text: string) => {
      if (questionId) setMemos({ ...memos, [questionId]: text });
    },
    setScheme: (id: ColorSchemeId) => {
      setScheme(id);
      saveColorScheme(id);
    },
    /** 新しく解き始めるとき：印とメモを空にする */
    reset: () => {
      setAnnotations({});
      setMemos({});
      setMemoOpen(false);
      setHint("");
    },
  };
}

/**
 * 今選んでいる文字の範囲を、フィールド（data-anno-field の付いた文）ごとの「何文字目から何文字目」に直す。
 * 選んだ範囲が問題文と選択肢にまたがっていたら、それぞれの文の中の部分に分ける。
 *
 * @param area マーカーを引ける範囲を囲む要素
 * @returns 範囲の一覧（何も選んでいない・範囲の外なら空）
 */
function readSelectedRanges(area: HTMLElement): FieldRange[] {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return [];
  const range = sel.getRangeAt(0);
  const out: FieldRange[] = [];
  for (const el of area.querySelectorAll<HTMLElement>("[data-anno-field]")) {
    if (!range.intersectsNode(el)) continue;
    const length = el.textContent?.length ?? 0;
    // 範囲の始まり・終わりがこの文の中にあれば、その位置。外なら文の先頭・終わり
    const start = el.contains(range.startContainer) ? offsetIn(el, range.startContainer, range.startOffset) : 0;
    const end = el.contains(range.endContainer) ? offsetIn(el, range.endContainer, range.endOffset) : length;
    if (end > start) out.push({ field: el.dataset.annoField ?? "", start, end });
  }
  return out;
}

/**
 * 文の要素の先頭から、ある位置（node の offset）までの文字数を数える。
 *
 * @param el 文の要素
 * @param node 位置のある node
 * @param offset node の中の位置
 */
function offsetIn(el: HTMLElement, node: Node, offset: number): number {
  const r = document.createRange();
  r.selectNodeContents(el);
  r.setEnd(node, offset);
  return r.toString().length;
}

/**
 * マーカー・打ち消し線を引ける文。印の境目で文を区切って、かけらごとに色と線を付けて描く。
 *
 * @param props.text 文
 * @param props.field フィールドの名前（問題文は "q"、選択肢は "c0"…）
 * @param props.list 印の一覧
 * @param props.className 文の要素に付けるクラス
 * @param props.code 文がコードか（true なら、外側の要素を <code> にする。2026-12-15。Python 3 実践試験のコードの選択肢）
 */
export function AnnotatedText({
  text,
  field,
  list,
  className = "",
  code = false,
}: {
  text: string;
  field: string;
  list: readonly Annotation[];
  className?: string;
  code?: boolean;
}) {
  // コードの文は <code>（「これはコード」という意味の HTML の要素）で包む。data-code-choice は E2E のテストが探す印
  const Tag = code ? "code" : "span";
  return (
    // select-text ＝ ボタンの中などでも、文字をなぞって選べるようにする
    <Tag data-anno-field={field} {...(code ? { "data-code-choice": "" } : {})} className={`select-text ${className}`}>
      {segmentsOf(text, field, list).map((s, i) => {
        if (!s.marker && !s.strike) return s.text;
        const style: CSSProperties | undefined = s.marker ? { backgroundColor: MARKER_BG[s.marker], color: "#111111" } : undefined;
        // mark ＝ 「目立たせた文字」を表す HTML の要素（読み上げソフトにも、印があることが伝わる）。打ち消し線は s 要素
        const inner = s.strike ? <s className="decoration-2">{s.text}</s> : s.text;
        return s.marker ? (
          <mark key={i} style={style} data-marker={s.marker}>
            {inner}
          </mark>
        ) : (
          <s key={i} className="decoration-2">
            {s.text}
          </s>
        );
      })}
    </Tag>
  );
}

/**
 * マーカー・打ち消し線を引ける選択肢の1行。
 * ボタンの中の文字は、ブラウザが「なぞって選ぶ」をさせてくれないので、選ぶボタン（記号）と文を分けて並べる。
 * 文を押しても選べる（なぞって文字を選んだあとは、選ばない）。読み上げソフトには、ボタンの名前で「記号：文」を伝える。
 *
 * @param props.label 記号（A〜E など）
 * @param props.text 選択肢の文
 * @param props.field フィールドの名前（"c0"・"c1"…）
 * @param props.on 選んでいるか
 * @param props.onToggle 押したときの処理
 * @param props.list 印の一覧
 * @param props.code 選択肢がコードか（Python 3 実践試験の codeChoices。2026-12-15）。true なら等幅・折り返さず・横にスクロール（../choice-text.ts）
 */
export function AnnotatedChoice({
  label,
  text,
  field,
  on,
  onToggle,
  list,
  code = false,
}: {
  label: string;
  text: string;
  field: string;
  on: boolean;
  onToggle: () => void;
  list: readonly Annotation[];
  code?: boolean;
}) {
  return (
    <div
      className={`flex min-h-11 w-full items-start gap-3 rounded-md border-2 px-3 py-2 text-left max-sm:gap-2 max-sm:px-2.5 ${
        // 選んだときの地は、画面の色ごとの値（--cbt-selected）。標準のときは、いままでと同じうすい青
        on ? "border-sel bg-[var(--cbt-selected,#eff6ff)]" : "border-line bg-paper hover:border-navy"
      }`}
    >
      {/* aria-pressed ＝ 押された状態かどうかを読み上げソフトに伝える属性。色だけでなく「✓」の印でも示す */}
      <button
        type="button"
        aria-pressed={on}
        aria-label={`${label}：${text}`}
        onClick={onToggle}
        className="-my-2 -ml-3 min-h-11 shrink-0 rounded-md py-2 pr-1 pl-3 text-left font-bold max-sm:-ml-2.5 max-sm:pl-2.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
      >
        {on ? "✓" : ""}
        {label}
      </button>
      {/* aria-hidden ＝ 文はボタンの名前で読むので、二重に読まないようにする */}
      <span
        aria-hidden="true"
        className={`${code ? "min-w-0" : "jp-text min-w-0 break-words"} flex-1 cursor-pointer`}
        onClick={() => {
          // なぞって文字を選んで手を離したときにも「押した」と届くので、そのときは選ばない
          if (window.getSelection()?.isCollapsed === false) return;
          onToggle();
        }}
      >
        {/* コードの選択肢は、等幅・折り返さず・その中だけ横にスクロール（../choice-text.ts の説明） */}
        <AnnotatedText text={text} field={field} list={list} className={code ? CODE_CHOICE_TEXT_CLASS : ""} code={code} />
      </span>
    </div>
  );
}

/** 道具のボタンの見た目（押した状態は aria-pressed で読み上げにも伝える） */
const TOOL_BUTTON =
  "inline-flex min-h-11 items-center gap-1 rounded-md border border-line bg-paper px-3 text-sm font-bold text-ink hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * ボタンを押したときに、選んだ文字の範囲が消えないようにする
 * （mousedown の決まりの動き＝フォーカスを移して選んだ範囲を消す、を止める）。
 */
function keepSelection(e: { preventDefault: () => void }) {
  e.preventDefault();
}

/**
 * 画面の左上の道具の帯（マーカー・色・打ち消し線・消す・メモ）と、右上の画面の色のプルダウン。
 *
 * @param props.tools useCbtTools が返した状態
 */
export function CbtToolbar({ tools }: { tools: CbtTools }) {
  return (
    <div className="mb-3" data-testid="cbt-toolbar">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="toolbar" aria-label="問題に書きこむ道具" className="flex flex-wrap items-center gap-2">
          <button type="button" className={TOOL_BUTTON} onMouseDown={keepSelection} onClick={tools.mark} data-testid="cbt-marker">
            <span aria-hidden="true" className="inline-block size-3 rounded-sm" style={{ backgroundColor: MARKER_BG[tools.markerColor] }} />
            マーカー
          </button>
          {/* マーカーの色（押した色が、次に引くマーカーの色になる） */}
          <div role="group" aria-label="マーカーの色" className="flex items-center gap-1">
            {MARKER_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={tools.markerColor === c}
                aria-label={`マーカーの色：${MARKER_COLOR_NAMES[c]}`}
                onMouseDown={keepSelection}
                onClick={() => tools.setMarkerColor(c)}
                className={`size-8 rounded-full border-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
                  tools.markerColor === c ? "border-ink" : "border-line"
                }`}
                style={{ backgroundColor: MARKER_BG[c] }}
                data-testid={`cbt-color-${c}`}
              />
            ))}
          </div>
          <button type="button" className={TOOL_BUTTON} onMouseDown={keepSelection} onClick={tools.strike} data-testid="cbt-strike">
            <s className="decoration-2">打ち消し線</s>
          </button>
          <button type="button" className={TOOL_BUTTON} onMouseDown={keepSelection} onClick={tools.erase} data-testid="cbt-erase">
            消す
          </button>
          <button
            type="button"
            className={TOOL_BUTTON}
            aria-expanded={tools.memoOpen}
            aria-controls="cbt-memo"
            onClick={tools.toggleMemo}
            data-testid="cbt-memo-toggle"
          >
            メモ{tools.memo ? "（あり）" : ""}
          </button>
        </div>
        <ColorSchemeSelect tools={tools} />
      </div>
      {/* role="status" ＝ 出た案内を、読み上げソフトが読む */}
      <p role="status" className="mt-1 min-h-[1lh] text-xs text-sub">
        {tools.hint || "文字をなぞって選んでから「マーカー」「打ち消し線」を押すと、引けます。"}
      </p>
      {tools.memoOpen && (
        <div id="cbt-memo" className="mt-2">
          <label htmlFor="cbt-memo-text" className="mb-1 block text-sm font-bold text-sub">
            メモ（この問題）
          </label>
          <textarea
            id="cbt-memo-text"
            value={tools.memo}
            onChange={(e) => tools.setMemo(e.target.value)}
            rows={4}
            className="w-full rounded-md border border-line bg-paper p-2 text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
            data-testid="cbt-memo"
          />
          <p className="mt-1 text-xs text-sub">メモとマーカーは、この回を解いているあいだだけ残ります（提出すると消えます）。</p>
        </div>
      )}
    </div>
  );
}

/**
 * 画面の色のプルダウン（地の色と文字の色の組み合わせ）。
 *
 * @param props.tools useCbtTools が返した状態
 */
function ColorSchemeSelect({ tools }: { tools: CbtTools }) {
  return (
    <label className="ml-auto inline-flex items-center gap-2 text-sm">
      <span className="font-bold text-sub">画面の色</span>
      <select
        value={tools.scheme}
        onChange={(e) => tools.setScheme(e.target.value as ColorSchemeId)}
        className="min-h-11 rounded-md border border-line bg-paper px-2 text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
        data-testid="cbt-color-scheme"
      >
        {COLOR_SCHEMES.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * 画面の色を効かせる入れ物（問題のカードを囲む）。中の bg-paper・text-ink などの色が、選んだ組み合わせになる。
 *
 * @param props.tools useCbtTools が返した状態
 * @param props.children 問題のカード
 */
export function CbtColorArea({ tools, children }: { tools: CbtTools; children: ReactNode }) {
  // 先に取り出しておく（ref に渡す関数と同じ入れ物から、描くあいだに値を読むと、React の決まりの点検が誤って止めるため）
  const { setArea, schemeStyle, scheme } = tools;
  return (
    <div ref={setArea} style={schemeStyle} data-cbt-scheme={scheme}>
      {children}
    </div>
  );
}
