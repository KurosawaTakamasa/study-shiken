"use client";
/*
  ================================================================
  Header：すべての画面の上に出す帯（アプリ名・出題モードへのリンク・ログイン状態・マイページ・ログアウト）
  ================================================================
  ログイン状態は、AmplifyClient の Authenticator.Provider から useAuthenticator で読みます。
  authStatus は "configuring"（確認中）・"authenticated"（ログイン中）・"unauthenticated"（ゲスト）のどれかです。

  解答中の画面（/exam/...）では、問題に集中できるよう、この帯は出しません
  （解答画面には、残り時間などを載せた専用の帯がある）。
  "use client" にしているのは、ログイン状態と今の URL を、ブラウザ側で読むためです。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useMounted } from "@/lib/use-mounted";

/** 出題モードへのリンク（03-features.md 3章） */
const MODE_LINKS = [
  { href: "/mock", label: "模擬試験" },
  { href: "/practice", label: "練習" },
  { href: "/single", label: "1問ずつ" },
];

/** ヘッダー */
export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  /*
    useAuthenticator の引数（関数）には「どの値が変わったら描き直すか」を書きます。
    ここでは authStatus（ログイン状態）が変わったときだけ描き直します。
  */
  const { authStatus: rawStatus, signOut } = useAuthenticator((ctx) => [ctx.authStatus]);
  /*
    サーバーで HTML を作るときは、ログイン状態が分からない（"configuring"）。
    ブラウザの最初の表示でもそれに合わせないと、サーバーとブラウザで表示が食い違ってエラーになるので、
    ブラウザで表示が始まるまでは "configuring" として扱う（use-mounted.ts の説明を参照）。
  */
  const mounted = useMounted();
  const authStatus = mounted ? rawStatus : "configuring";

  if (pathname.startsWith("/exam/")) return null;

  return (
    <header className="bg-navy text-white">
      {/* flex-wrap ＝ 横に入りきらないときは折り返す（スマホ幅で、リンクが画面の外にはみ出さないように） */}
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
        <Link href="/" className="font-bold">
          科目B演習（仮称）
        </Link>
        <nav aria-label="出題モード" className="order-last flex w-full gap-4 text-sm sm:order-none sm:w-auto">
          {MODE_LINKS.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              // aria-current ＝ 「今いるページ」を読み上げソフトに伝える属性。下線でも示す
              aria-current={pathname.startsWith(m.href) ? "page" : undefined}
              className="underline-offset-4 hover:underline aria-[current=page]:font-bold aria-[current=page]:underline"
            >
              {m.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          {authStatus === "authenticated" && (
            <>
              {/*
                マイページへのリンクは、ログイン中だけ出す（ゲストには成績がないため）。
                スマホ幅（375px）では、アプリ名・マイページ・ログアウトを1行に収めるため、
                「ログイン中」の文字は sm（640px）以上の幅でだけ出す（マイページとログアウトがあれば、ログイン中だと分かる）。
              */}
              <Link
                href="/mypage"
                aria-current={pathname.startsWith("/mypage") ? "page" : undefined}
                className="underline-offset-4 hover:underline aria-[current=page]:font-bold aria-[current=page]:underline"
              >
                マイページ
              </Link>
              <span className="hidden sm:inline">ログイン中</span>
              <button
                type="button"
                onClick={() => {
                  signOut();
                  router.push("/");
                }}
                className="rounded border border-white/60 px-3 py-1"
              >
                ログアウト
              </button>
            </>
          )}
          {authStatus === "unauthenticated" && (
            <Link href="/login" className="rounded bg-white px-3 py-1 font-bold text-navy">
              ログイン・新規登録
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
