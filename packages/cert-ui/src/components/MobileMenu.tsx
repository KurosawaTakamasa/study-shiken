"use client";
/*
  ================================================================
  MobileMenu：スマホの幅（640px 未満）でだけ出す「メニュー」ボタンと、開け閉めするメニュー（2026-11-29）
  ================================================================
  スマホでは、ヘッダーのリンク（模擬試験・分野別の練習・1問ずつ・解説記事・ログイン）が入りきらず、
  ヘッダーが3段になっていました。そこでスマホでは、ヘッダーを「サイトの名前」と「メニュー」ボタンの1段にまとめ、
  リンクはボタンを押すと開くメニューの中に並べます。PC（640px 以上）では、この部品は出しません（sm:hidden）。
  PC のヘッダーは今までどおり（layout.tsx のリンクの並びと HeaderAuth）です。

  ■ 画面の下に固定するタブにしなかった理由
    解答画面では、スマホのときに画面の下へ「前へ・一覧・次へ・提出する」のボタンを固定しています（ExamRunner.tsx）。
    下にタブも置くと、ボタンが2段になって問題文の見える範囲が狭くなり、解いている途中にタブを押して
    うっかり別の画面へ移ってしまうおそれもあります。そのため、上のメニューボタンにしました。

  ■ 使いやすさ（アクセシビリティ）のための決まり
    - aria-expanded ＝ 「今メニューが開いているか」を読み上げソフトに伝える属性。aria-controls ＝ 開け閉めする先の id。
    - Esc キーで閉じ、フォーカス（キーボードで操作している場所）をメニューボタンに戻す（どこを操作していたか分からなくならないように）。
    - メニューはボタンのすぐ後ろに置くので、Tab キーで、ボタン → メニューの中のリンク、の順に進める。
    - リンクを押したら閉じる（onClick）。
      今の URL で閉じる方法（usePathname）は使いません。usePathname を外枠（layout）で使うと、
      URL で中身が変わるページ（/result/[attemptId] など）のビルドのとき、<Suspense> で囲む必要が出てくるためです（Cache Components）。
    - メニューの外を押しても閉じる。

  ■ 「ホーム画面に追加」のボタン（2026-11-29 開発者の依頼「スマホの場合のみ」）
    共通の部品 InstallAppButton（packages/ui）を、メニューのいちばん下に置きます。この部品は、追加できないブラウザや、
    すでにホーム画面から開いているときは何も出しません。メニューはスマホでしか出ないので、PC には出ません。
*/

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { InstallAppButton } from "@study-shiken/ui/InstallAppButton";

import { signOutUser, useAuthStatus } from "../lib/use-auth-status";

/** メニューの1行の見た目（指で押しやすい高さ 48px。行全体が押せる） */
const ITEM =
  "flex min-h-12 w-full items-center border-b border-white/15 px-1 text-base font-bold hover:underline focus-visible:outline-3 focus-visible:outline-white";

/**
 * スマホのメニュー。
 *
 * @param props.nav メニューに並べるリンク（ヘッダーのリンクと同じもの。layout.tsx の NAV）
 */
export function MobileMenu({ nav }: { nav: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const status = useAuthStatus();
  const menuId = useId(); // メニューの id（aria-controls で指すため。ページの中で重ならない id を React に作ってもらう）
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // 開いている間だけ、Esc キーとメニューの外のクリックを見張る（閉じているときは見張らない）
  useEffect(() => {
    if (!open) return;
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
    <div ref={wrapRef} className="ml-auto shrink-0 sm:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-md border border-white/50 px-3 text-[15px] font-bold whitespace-nowrap focus-visible:outline-3 focus-visible:outline-white"
      >
        {/* 三本線の印（飾りなので読み上げない）。ボタンの名前は「メニュー」 */}
        <span aria-hidden="true" className="text-lg leading-none">
          {open ? "×" : "☰"}
        </span>
        メニュー
      </button>
      {/*
        メニュー本体。ヘッダーのすぐ下に、画面の幅いっぱいで重ねて出す（absolute。ヘッダーの relative が基準）。
        hidden 属性で閉じると、読み上げソフトや Tab キーからも見えなくなる
      */}
      <nav
        id={menuId}
        aria-label="メニュー"
        hidden={!open}
        className="absolute inset-x-0 top-full z-40 border-t border-white/20 bg-navy px-4 pb-4 shadow-lg"
        data-testid="mobile-menu"
      >
        <ul>
          {nav.map((n) => (
            <li key={n.href}>
              <Link href={n.href} className={ITEM} onClick={() => setOpen(false)}>
                {n.label}
              </Link>
            </li>
          ))}
          {/* ログインまわり（確かめている途中は出さない。HeaderAuth と同じ考え方） */}
          {status === "unauthenticated" && (
            <li>
              <Link href="/login" className={ITEM} onClick={() => setOpen(false)}>
                ログイン
              </Link>
            </li>
          )}
          {status === "authenticated" && (
            <>
              <li>
                <Link href="/mypage" className={ITEM} onClick={() => setOpen(false)}>
                  マイページ
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  className={ITEM}
                  onClick={async () => {
                    setOpen(false);
                    await signOutUser();
                    router.push("/");
                  }}
                >
                  ログアウト
                </button>
              </li>
            </>
          )}
        </ul>
        <InstallAppButton className="mt-4" />
      </nav>
    </div>
  );
}
