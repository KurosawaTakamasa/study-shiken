"use client";
/*
  ================================================================
  HeaderAuth：ヘッダーの右側の「ログイン」または「マイページ・ログアウト」
  ================================================================
  ログイン状態（src/lib/use-auth-status.ts）で出し分けます。状態はブラウザでしか分からないので "use client" です。
  確かめている途中（configuring）は何も出しません（「ログイン」が一瞬出て消えるちらつきを避けるため）。
  この表示はただの案内で、マイページの中身を守っているのはサーバー（API の Worker が、ログインの印から本人を決めて確かめる）です。
*/

import { useRouter } from "next/navigation";
import Link from "next/link";

import { signOutUser, useAuthStatus } from "../lib/use-auth-status";

const LINK =
  "inline-flex min-h-11 items-center hover:underline focus-visible:outline-3 focus-visible:outline-white";

/** ヘッダーのログインまわりのリンク */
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
          router.push("/");
        }}
      >
        ログアウト
      </button>
    </span>
  );
}
