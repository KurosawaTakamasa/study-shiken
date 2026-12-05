"use client";
/*
  ================================================================
  MobileMenu：スマホの幅（640px 未満）でだけ出す「メニュー」ボタンと、開け閉めするメニュー（2026-11-29）
  ================================================================
  スマホでは、ヘッダーが「ロゴ（3行）とログインのボタン」「出題モードの4つのリンク」の2段（高さ 約130px）になり、
  画面の上の6分の1ほどをヘッダーが占めていました。そこでスマホでは、ヘッダーを「ロゴ」と「メニュー」ボタンの1段にまとめ、
  出題モードのリンク・マイページ・ログイン／ログアウトは、ボタンを押すと開くメニューの中に並べます。
  PC の見た目（幅 1024px 以上か「PC」を選んだとき）では、この部品は出しません（desk:hidden。2026-12-06 からタブレットもスマホと同じ形）。PC のヘッダーは今までどおりです（Header.tsx）。

  ■ 画面の下に固定するタブにしなかった理由
    ・解答画面には、画面の下に「問題一覧・前へ・次へ」の帯がすでにあります（ExamScreen.tsx）。
      下にタブも置くと帯が2段になり、問題文の見える範囲が狭くなります（解答画面ではヘッダーを出さないが、
      1問ずつ・今日の問題・結果の画面も、長い問題文や解説を読む画面）。
    ・行き先が「模擬試験・練習・1問ずつ・擬似言語を動かす・マイページ・ログイン」と多く、下のタブ（4つほど）に収まりません。
    ・いちばんよく使う入口（模擬試験・練習・1問ずつ）は、トップページにも大きなボタンで出ています。
    そのため、上のメニューボタンにしました（AWS AI プラクティショナーのアプリ〈apps/aif〉と同じ形）。

  ■ 使いやすさ（アクセシビリティ）のための決まり
    - aria-expanded ＝ 「今メニューが開いているか」を読み上げソフトに伝える属性。aria-controls ＝ 開け閉めする先の id。
    - 開いたら、メニューの最初のリンクにフォーカス（キーボードで操作している場所）を移す（すぐに Tab で選べるように）。
    - Esc キーで閉じ、フォーカスをメニューボタンに戻す（どこを操作していたか分からなくならないように）。
    - メニューはボタンのすぐ後ろに置くので、Tab キーで、ボタン → メニューの中のリンク、の順に進める。
    - リンクを押して画面が移ったら閉じる。メニューの外を押しても閉じる。

  ■ 「ホーム画面に追加」のボタン（2026-11-29 開発者の依頼「スマホの場合のみ」）
    共通の部品 InstallAppButton（packages/ui）を、メニューのいちばん下に置きます。この部品は、追加できないブラウザや、
    すでにホーム画面から開いているときは何も出しません。メニューはスマホでしか出ないので、PC には出ません。
*/

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { HEADER_MENU_PANEL } from "@study-shiken/ui/header-styles";
import { InstallAppButton } from "@study-shiken/ui/InstallAppButton";

/** メニューに並べるリンク（Header.tsx の MODE_LINKS と同じ形） */
export type MenuLink = {
  href: string;
  label: string;
  /** 今いるページと判定する URL の先頭（aria-current に使う） */
  match: string;
  /** 飾りのアイコン（読み上げない） */
  Icon: () => React.ReactElement;
};

/** メニューの1行の見た目（指で押しやすい高さ 48px。行全体が押せる） */
const ITEM =
  "flex min-h-12 w-full items-center gap-3 border-b border-white/15 px-1 text-left text-base font-bold " +
  "hover:underline aria-[current=page]:underline aria-[current=page]:underline-offset-4 " +
  "focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-white";

/**
 * スマホのメニュー（ボタンと、開け閉めするメニュー）。
 *
 * @param props.links      出題モードのリンク（ヘッダーと同じもの）
 * @param props.authStatus ログイン状態（"configuring"＝確認中・"authenticated"＝ログイン中・"unauthenticated"＝ゲスト）
 * @param props.onSignOut  ログアウトを押したときの処理（Header.tsx と同じ処理を使うため、受け取る）
 */
export function MobileMenu({
  links,
  authStatus,
  onSignOut,
}: {
  links: MenuLink[];
  authStatus: "configuring" | "authenticated" | "unauthenticated";
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const menuId = useId(); // メニューの id（aria-controls で指すため。ページの中で重ならない id を React に作ってもらう）
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLElement>(null);

  /*
    画面（URL）が変わったら閉じる。
    「前の値と比べて、変わったときだけ状態を直す」書き方（描画の中で比べる）。useEffect で閉じるより、1回分むだに描かずに済む
  */
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  /*
    開いている間だけ、Esc キーとメニューの外のクリックを見張る（閉じているときは見張らない）。
    開いたときは、メニューの最初のリンクにフォーカスを移す。
  */
  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    function onPointer(e: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="ml-auto shrink-0 desk:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
        data-testid="mobile-menu-button"
        // 色と角は共通の決まり（header-styles.ts）に合わせ、横幅だけ詰める（アプリ名が長く、ロゴと1段に並べるため）
        className="inline-flex min-h-11 min-w-11 items-center gap-1 rounded-lg border border-white/35 bg-white/5 px-2.5 text-[15px] font-bold whitespace-nowrap transition-colors hover:bg-white/10 aria-expanded:bg-white/15 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {/* 三本線の印（開いているときは ×）。飾りなので読み上げない。ボタンの名前は「メニュー」 */}
        <span aria-hidden="true" className="w-4 text-center text-lg leading-none">
          {open ? "×" : "☰"}
        </span>
        メニュー
      </button>
      {/*
        メニュー本体。ヘッダーのすぐ下に、画面の幅いっぱいで重ねて出す（absolute。Header の relative が基準）。
        hidden 属性で閉じると、画面からも、読み上げソフトや Tab キーからも見えなくなる。
      */}
      <nav
        ref={menuRef}
        id={menuId}
        aria-label="メニュー"
        hidden={!open}
        className={HEADER_MENU_PANEL}
        data-testid="mobile-menu"
      >
        <ul>
          {links.map((m) => (
            <li key={m.href}>
              <Link
                href={m.href}
                className={ITEM}
                aria-current={pathname.startsWith(m.match) ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <m.Icon />
                {m.label}
              </Link>
            </li>
          ))}
          {/* ログインまわり（確かめている途中は出さない。Header と同じ考え方） */}
          {authStatus === "authenticated" && (
            <>
              <li>
                <Link
                  href="/mypage"
                  className={ITEM}
                  aria-current={pathname.startsWith("/mypage") ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  マイページ
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  className={ITEM}
                  onClick={() => {
                    setOpen(false);
                    onSignOut();
                  }}
                >
                  ログアウト
                </button>
              </li>
            </>
          )}
          {authStatus === "unauthenticated" && (
            <li>
              <Link href="/login" className={ITEM} onClick={() => setOpen(false)}>
                ログイン・新規登録
              </Link>
            </li>
          )}
        </ul>
        {/* 解説記事は、PC ではフッターとトップから案内している。スマホではフッターが遠いので、メニューにも置く */}
        <p className="mt-3 text-sm">
          <Link
            href="/articles"
            onClick={() => setOpen(false)}
            className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-white"
          >
            科目Bの解説記事
          </Link>
        </p>
        {/*
          ホーム画面に追加（PWA）。部品の中の手順の説明（iPhone のとき）は白い背景なので、文字の色を戻す（text-ink）。
          ボタンは白地に紺の文字（secondary）で、紺色のメニューの上でも見える。
        */}
        <InstallAppButton className="mt-3 text-ink" />
      </nav>
    </div>
  );
}
