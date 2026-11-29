"use client";

/*
  ================================================================
  引っぱって更新（pull-to-refresh。2026-11-30）
  ================================================================
  スマホで、ページのいちばん上でさらに指を下へ引っぱって離すと、ページを読み込み直す部品です。
  5つのアプリの layout.tsx に1つずつ置いています。

  ■ なぜ自分で作るのか
    ふつうのブラウザ（Chrome や Safari）には、もともと「引っぱって更新」があります。ところが、
      - ホーム画面に追加したアプリ（PWA。standalone ＝ ブラウザの枠なしで開く形）
      - LINE・X などのアプリの中で開くブラウザ（アプリ内ブラウザ）
    では、この機能がないことが多く、更新するには、いったん閉じて開き直すしかありませんでした（開発者の iPhone でも同じ）。
    そこで、どの開き方でも同じように動くよう、アプリの側で用意します。

  ■ ブラウザ自体の「引っぱって更新」と二重にしない
    ブラウザの機能とこの部品の両方が動くと、2回読み込み直したり、解いている途中の確認を出す前に
    ブラウザが勝手に読み込み直したりしてしまいます。そこで次の2つで、ブラウザの側を止めます。
      1. <html> に overscroll-behavior-y: none を付ける（さわれる端末のときだけ。下の useEffect）。
         overscroll-behavior ＝ ページの端を越えてスクロールしようとしたときの動き（ゴムのように伸びる・更新する など）を決める CSS。
         none にすると、Chrome（Android）の引っぱって更新が止まります。iPhone の Safari（16 以降）では、端で伸びる動き（バウンス）が止まります。
      2. 引っぱっているあいだの touchmove（指を動かした合図）で preventDefault する（＝ブラウザのふだんの動きを止める）。
         iPhone の Safari は、古い版では overscroll-behavior が効かないので、こちらで止めます。
         preventDefault するには、合図の受け取りを passive: false（「止めるかもしれない」と先に伝える）にする必要があります。
    iPhone の Safari の動き（調べたこと）：Safari のふつうのタブには引っぱって更新がありますが、ホーム画面に追加した PWA と、
    アプリ内ブラウザ（SFSafariViewController・WKWebView ＝ アプリに組み込まれたブラウザ）にはありません。
    また、iPhone の Safari は、beforeunload（ページを離れる前の確認）の画面を出しません。
    そのため、iPhone で「解いている途中に更新してよいか」を聞けるのは、この部品のダイアログだけです。

  ■ 反応しないとき（まちがって更新しないように）
    - マウス・タッチパッド（touch の合図は、指でさわったときにしか届かない）
    - ページがいちばん上にないとき（window.scrollY が 0 より大きい）
    - 指の動きが横向き、または上向きのとき（判定は pull-to-refresh-logic.ts の classifyGesture）
    - 横にスクロールできる表（overflow-x-auto）や、中でスクロールしている欄の上でさわり始めたとき
    - 画面に固定して重ねている部品（fixed。スマホの問題一覧の板など）の上でさわり始めたとき
    - 確認ダイアログ（<dialog>）や、開いているメニュー（aria-expanded="true" で、重ねて出している先）があるとき
    - 文字を入力している途中（入力欄にフォーカスがある）
    - data-pull-refresh="off" を付けた部品の中（あとで「ここでは反応させたくない」場所が出たとき用）

  ■ 解いている途中なら、先に聞く
    解答画面などが useLeaveGuard（leave-guard.ts）で「途中です」の印を立てていれば、すぐに読み込み直さず、
    画面の中の確認ダイアログを出します。「更新する」で読み込み直し、「やめる」で閉じます。
    window.confirm（ブラウザの確認の小窓）を使わないのは、見た目がアプリと合わず、アプリ内ブラウザでは出ないこともあるためです。

  ■ アクセシビリティ
    - 引っぱっているあいだは、上に「↓ 引っぱって更新」→「↑ 離すと更新」の印を出します。色ではなく、矢印と文字で状態を伝えます。
    - 同じ文を aria-live（変わったら読み上げる場所）にも入れ、読み上げソフトにも状態を伝えます。
    - 動きを減らす設定（prefers-reduced-motion）が入っていれば、印を指に合わせて動かさず、決まった位置に出します。
    - 確認ダイアログは <dialog> の showModal() で開くので、Tab キーの移動がダイアログの中だけになり、Esc キーで閉じられます。
*/

import { useEffect, useRef, useState } from "react";

import { buttonClass } from "./Button";
import { isLeaveGuarded, leaveGuardMessage, reloadWithoutLeavePrompt } from "./leave-guard";
import { classifyGesture, isTextEntry, pullOffset, pullStatus, releaseAction, type PullGesture, type PullStatus } from "./pull-to-refresh-logic";

/** 印に出す文（状態ごと）。矢印は向きで状態を伝える（色だけに頼らない） */
const STATUS_TEXT: Record<PullStatus | "refreshing", string> = {
  idle: "",
  pulling: "↓ 引っぱって更新",
  ready: "↑ 離すと更新",
  refreshing: "読み込み直しています…",
};

/** 確認ダイアログの説明の文が、解答画面から届かなかったときに出す文 */
const DEFAULT_CONFIRM_MESSAGE = "解いている途中です。読み込み直すと、この画面で選んだ答えが消えることがあります。";

/** CSS の overflow の値が「スクロールできる」ものか */
function scrollable(value: string): boolean {
  return value === "auto" || value === "scroll";
}

/**
 * メニューや問題一覧の板が、画面に重ねて開いているか。
 * 開け閉めのボタンには aria-expanded（開いているか）と aria-controls（開け閉めする先の id）が付いているので、
 * 「開いていて、その先が重ねて出す部品（fixed・absolute）」のものがあれば、開いているとみなします。
 * （説明の開け閉めのように、ページの中にそのまま出すもの〈static〉は、重なっていないので数えない）
 */
function hasOpenOverlay(): boolean {
  for (const button of document.querySelectorAll<HTMLElement>('[aria-expanded="true"][aria-controls]')) {
    const target = document.getElementById(button.getAttribute("aria-controls") ?? "");
    if (!target || target.hidden) continue;
    const position = getComputedStyle(target).position;
    if (position === "fixed" || position === "absolute") return true;
  }
  return false;
}

/**
 * この位置でさわり始めたとき、引っぱって更新を受け付けてよいか（ファイル先頭の「反応しないとき」）。
 *
 * @param target 指でさわった要素
 * @returns 受け付けてよければ true
 */
function canStartPull(target: EventTarget | null): boolean {
  if (window.scrollY > 0 || (document.scrollingElement?.scrollTop ?? 0) > 0) return false;
  if (document.querySelector("dialog[open], [aria-modal='true']")) return false;
  if (hasOpenOverlay()) return false;
  const active = document.activeElement;
  if (active instanceof HTMLElement && isTextEntry(active)) return false;
  // 画面のスクロールを止めている（モーダルなどが body の overflow を hidden にしている）ときも、反応しない
  if (getComputedStyle(document.body).overflow === "hidden") return false;

  // さわった要素から、外側へ順にたどって調べる
  for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
    if (el instanceof HTMLElement && (isTextEntry(el) || el.dataset.pullRefresh === "off")) return false;
    const style = getComputedStyle(el);
    if (style.position === "fixed") return false;
    if (scrollable(style.overflowX) && el.scrollWidth > el.clientWidth) return false;
    if (scrollable(style.overflowY) && el.scrollTop > 0) return false;
  }
  return true;
}

/**
 * 引っぱって更新の部品。画面には、引っぱっているあいだの印と、確認ダイアログだけを出す。
 * 受け取る値はありません。
 */
export function PullToRefresh() {
  /*
    指の動きの途中の値は useRef（変えても画面を描き直さない入れ物）に持つ。
    touchmove は1秒に何十回も届くので、描き直しに要る値（status・offset）だけを state にしています。
  */
  const gesture = useRef<{ startX: number; startY: number; dy: number; kind: PullGesture; reducedMotion: boolean } | null>(null);
  const [status, setStatus] = useState<PullStatus | "refreshing">("idle");
  const [offset, setOffset] = useState(0);
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null); // 確認ダイアログの説明の文（閉じていれば null）
  const dialogRef = useRef<HTMLDialogElement>(null);

  /*
    指の合図（touchstart・touchmove・touchend）を受け取る。
    useEffect ＝ 画面を描いたあとに動かす処理。返す関数（後片付け）で、受け取りをやめる。
  */
  useEffect(() => {
    // さわれる端末だけ、ブラウザ自体の引っぱって更新を止める（ファイル先頭の「二重にしない」の 1.）
    const root = document.documentElement;
    const before = root.style.overscrollBehaviorY;
    if (navigator.maxTouchPoints > 0) root.style.overscrollBehaviorY = "none";

    /** 指を置いたとき：受け付けてよい場所なら、置いた位置を覚える */
    function onTouchStart(e: TouchEvent) {
      gesture.current = null;
      // 2本指（拡大・縮小）や、もう読み込み直している途中は、受け付けない
      if (e.touches.length !== 1 || dialogRef.current?.open || !canStartPull(e.target)) return;
      const t = e.touches[0];
      gesture.current = {
        startX: t.clientX,
        startY: t.clientY,
        dy: 0,
        kind: "undecided",
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      };
    }

    /** 指を動かしたとき：引っぱりと決まったら、ブラウザのふだんの動きを止めて、印を動かす */
    function onTouchMove(e: TouchEvent) {
      const g = gesture.current;
      if (!g || g.kind === "ignore") return;
      if (e.touches.length !== 1) {
        gesture.current = null;
        setStatus("idle");
        setOffset(0);
        return;
      }
      const t = e.touches[0];
      const dx = t.clientX - g.startX;
      const dy = t.clientY - g.startY;
      if (g.kind === "undecided") {
        g.kind = classifyGesture(dx, dy);
        if (g.kind !== "pull") return; // まだ決められない・引っぱりではない（ふだんのスクロールに任せる）
      }
      g.dy = dy;
      // 下へ引っぱっている間は、ブラウザ自体の引っぱって更新・端で伸びる動きを止める（cancelable ＝ 止めてよい合図か）
      if (dy > 0 && e.cancelable) e.preventDefault();
      setStatus(pullStatus(dy));
      setOffset(pullOffset(dy, g.reducedMotion));
    }

    /** 指を離したとき：十分に引っぱっていれば、更新する（解いている途中なら、先に確認する） */
    function onTouchEnd() {
      const g = gesture.current;
      gesture.current = null;
      setOffset(0);
      if (!g || g.kind !== "pull") {
        setStatus("idle");
        return;
      }
      const action = releaseAction(g.dy, isLeaveGuarded());
      if (action === "reload") {
        setStatus("refreshing");
        window.location.reload();
      } else if (action === "confirm") {
        setStatus("idle");
        setConfirmMessage(leaveGuardMessage() ?? DEFAULT_CONFIRM_MESSAGE);
      } else {
        setStatus("idle");
      }
    }

    /** 指の動きが途中で取り消されたとき（電話が来た・ブラウザがスクロールに切り替えた など）：何もせずに戻す */
    function onTouchCancel() {
      gesture.current = null;
      setStatus("idle");
      setOffset(0);
    }

    // touchmove だけ passive: false（preventDefault するため）。ほかは passive: true（スクロールを待たせない）
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchCancel, { passive: true });
    return () => {
      root.style.overscrollBehaviorY = before;
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchCancel);
    };
  }, []);

  // 確認の文が決まったら、ダイアログを開く（showModal は描いたあとでないと呼べないので、useEffect で行う）
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirmMessage !== null && !dialog.open) dialog.showModal();
    if (confirmMessage === null && dialog.open) dialog.close();
  }, [confirmMessage]);

  const text = STATUS_TEXT[status];

  return (
    <>
      {/* 読み上げソフト向け：状態が変わったら読み上げる（見た目には出さない。下の印と同じ文） */}
      <p role="status" aria-live="polite" className="sr-only">
        {text}
      </p>
      {/*
        引っぱっているあいだの印。画面のいちばん上の中央に重ね、指の動きに合わせて下へずらす。
        pointer-events-none ＝ 印がさわる操作をじゃましないようにする。上の読み上げと二重にならないよう aria-hidden にする。
        env(safe-area-inset-top) ＝ iPhone の画面の上の切り欠き（カメラなど）の高さ。印がそこに隠れないように足す。
      */}
      {status !== "idle" && (
        <div
          aria-hidden="true"
          data-testid="pull-to-refresh-indicator"
          data-status={status}
          className="pointer-events-none fixed left-1/2 z-50 rounded-full border-2 border-navy bg-paper px-4 py-2 text-sm font-bold text-navy shadow-lg"
          style={{ top: "calc(env(safe-area-inset-top) + 8px)", transform: `translate(-50%, ${status === "refreshing" ? 24 : offset}px)` }}
        >
          {text}
        </div>
      )}
      <dialog
        ref={dialogRef}
        data-testid="pull-to-refresh-confirm"
        aria-labelledby="pull-to-refresh-title"
        aria-describedby="pull-to-refresh-message"
        // Esc キーで閉じられたとき。ブラウザに閉じさせず、state を変えて閉じる（state とダイアログの開け閉めがずれないように）
        onCancel={(e) => {
          e.preventDefault();
          setConfirmMessage(null);
        }}
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-md p-0 backdrop:bg-black/40"
      >
        <div className="p-5">
          <h2 id="pull-to-refresh-title" className="mb-3 text-lg font-bold text-navy">
            ページを読み込み直しますか？
          </h2>
          <p id="pull-to-refresh-message" className="mb-5 text-sm leading-relaxed">
            {confirmMessage}
          </p>
          {/*
            「やめる」を先（左）に置く。showModal() で開くと、最初のボタンにフォーカスが移るので、
            うっかり Enter キーを押しても、消えないほう（やめる）になるようにするためです。
          */}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={buttonClass("secondary")} onClick={() => setConfirmMessage(null)}>
              やめる
            </button>
            <button
              type="button"
              className={buttonClass("primary")}
              onClick={() => {
                setStatus("refreshing");
                reloadWithoutLeavePrompt();
              }}
            >
              更新する
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
