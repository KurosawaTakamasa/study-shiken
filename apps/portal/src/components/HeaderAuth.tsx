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

import { HEADER_CTA, HEADER_GHOST, HEADER_NAV_LINK } from "@study-shiken/ui/header-styles";

import { signOutUser, useAuthStatus } from "@/lib/use-auth-status";

/*
  見た目は、すべてのサイトのヘッダーで共通（packages/ui/src/header-styles.ts。2026-12-05）。
    ログイン … 白い面のボタン（ヘッダーの中で、いちばん押してほしいもの）
    マイページ … ほかのリンクと同じ文字のリンク
    ログアウト … 白い細い枠の控えめなボタン
*/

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
      <Link href="/login" className={HEADER_CTA}>
        ログイン
      </Link>
    );
  }
  return (
    <span className="flex items-center gap-2">
      <Link href="/mypage" className={HEADER_NAV_LINK}>
        マイページ
      </Link>
      <button
        type="button"
        className={HEADER_GHOST}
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
