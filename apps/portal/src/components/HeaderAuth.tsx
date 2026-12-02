"use client";
/*
  ================================================================
  HeaderAuth：ヘッダーの右側の「ログイン」または「マイページ・ログアウト」（入口のサイト。2026-11-29）
  ================================================================
  ログイン状態（src/lib/use-auth-status.ts）で出し分けます。状態はブラウザでしか分からないので "use client" です。
  確かめている途中（configuring）は何も出しません（「ログイン」が一瞬出て消えるちらつきを避けるため）。
  この表示はただの案内で、マイページの中身（本人の記録）を守っているのはサーバー（API の操作 getPortalOverview）です。

  AWS AI のアプリ（apps/aif/src/components/HeaderAuth.tsx）をコピーしたものです。
*/

import Link from "next/link";
import { useRouter } from "next/navigation";

import { signOutUser, useAuthStatus } from "@/lib/use-auth-status";

/** ヘッダーのリンクの見た目（押せる高さを 44px 以上にする。紺の背景の上なので、フォーカスの枠は白） */
const LINK =
  "inline-flex min-h-11 items-center hover:underline focus-visible:outline-3 focus-visible:outline-white";

/**
 * ヘッダーのログインまわりのリンク。
 *
 * @returns ゲストなら「ログイン」、ログイン中なら「マイページ」「ログアウト」。確かめている途中は何も出さない
 */
export function HeaderAuth() {
  const status = useAuthStatus();
  const router = useRouter();
  if (status === "configuring") return null;
  if (status === "unauthenticated") {
    return (
      <Link href="/login" className={LINK}>
        ログイン
      </Link>
    );
  }
  return (
    <span className="flex gap-4">
      <Link href="/mypage" className={LINK}>
        マイページ
      </Link>
      <button
        type="button"
        className={LINK}
        onClick={async () => {
          await signOutUser();
          // ログアウトしたら、トップへ戻る（マイページを開いたままだと、ログインの案内に変わるだけで分かりにくいため）
          router.push("/");
        }}
      >
        ログアウト
      </button>
    </span>
  );
}
