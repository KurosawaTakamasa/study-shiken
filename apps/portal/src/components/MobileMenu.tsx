"use client";
/*
  ================================================================
  MobileMenu：スマホの幅（640px 未満）でだけ出す「メニュー」ボタンと、開け閉めするメニュー（2026-11-29）
  ================================================================
  スマホでは、ヘッダーのリンク（運営者について・マイページ・ログアウト）が入りきらず、
  ログインしているときにヘッダーが2段になっていました。そこでスマホでは、ヘッダーを「サイトの名前」と「メニュー」ボタンの1段にまとめ、
  リンクはボタンを押すと開くメニューの中に並べます。PC（640px 以上）では、この部品は出しません（sm:hidden）。
  PC のヘッダーは今までどおり（layout.tsx のリンクの並びと HeaderAuth）です。

  ■ AWS AI のアプリ（apps/aif/src/components/MobileMenu.tsx）と同じ形にしている理由
    入口と各試験のサイトを行き来しても、メニューの場所と開き方（右上のボタン → 縦に並ぶ）が変わらないようにするためです。
    中身（並べるリンク）だけが違います。片方の見た目を直すときは、もう片方も同じように直してください。

  ■ 使いやすさ（アクセシビリティ）のための決まり
    - aria-expanded ＝ 「今メニューが開いているか」を読み上げソフトに伝える属性。aria-controls ＝ 開け閉めする先の id。
    - Esc キーで閉じ、フォーカス（キーボードで操作している場所）をメニューボタンに戻す（どこを操作していたか分からなくならないように）。
    - メニューはボタンのすぐ後ろに置くので、Tab キーで、ボタン → メニューの中のリンク、の順に進める。
    - リンクを押して画面が移ったら閉じる（usePathname ＝ 今の URL のパスを返すフック。変わったら閉じる）。
    - メニューの外を押しても閉じる。

  ■ 「ホーム画面に追加」のボタン（2026-11-29 開発者の依頼「スマホの場合のみ」）
    共通の部品 InstallAppButton（packages/ui）を、メニューのいちばん下に置きます。この部品は、追加できないブラウザや、
    すでにホーム画面から開いているときは何も出しません。メニューはスマホでしか出ないので、PC には出ません。
*/

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { InstallAppButton } from "@study-shiken/ui/InstallAppButton";

import { signOutUser, useAuthStatus } from "@/lib/use-auth-status";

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
  const pathname = usePathname();
  const router = useRouter();
  const status = useAuthStatus();
  const menuId = useId(); // メニューの id（aria-controls で指すため。ページの中で重ならない id を React に作ってもらう）
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  /*
    画面（URL）が変わったら閉じる。
    「前の値と比べて、変わったときだけ状態を直す」書き方（描画の中で比べる）。useEffect で閉じるより、1回分むだに描かずに済む
  */
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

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
              <Link href={n.href} className={ITEM} aria-current={pathname === n.href ? "page" : undefined}>
                {n.label}
              </Link>
            </li>
          ))}
          {/* ログインまわり（確かめている途中は出さない。HeaderAuth と同じ考え方） */}
          {status === "unauthenticated" && (
            <li>
              <Link href="/login" className={ITEM}>
                ログイン
              </Link>
            </li>
          )}
          {status === "authenticated" && (
            <>
              <li>
                <Link href="/mypage" className={ITEM} aria-current={pathname === "/mypage" ? "page" : undefined}>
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
