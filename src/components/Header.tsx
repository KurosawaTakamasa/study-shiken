"use client";
/*
  ================================================================
  Header：すべての画面の上に出す帯（サイト名とアプリ名・出題モードへのリンク・ログイン状態・マイページ・ログアウト）
  ================================================================
  左上のロゴは、サイト名（SITE_NAME「しけんスタディ」）を小さく、アプリ名（APP_NAME「科目B模試」）を大きく、
  2段で出します。名前は src/lib/brand.ts から読みます。

  ログイン状態は、AmplifyClient の Authenticator.Provider から useAuthenticator で読みます。
  authStatus は "configuring"（確認中）・"authenticated"（ログイン中）・"unauthenticated"（ゲスト）のどれかです。

  解答中の画面（/exam/...）では、問題に集中できるよう、この帯は出しません
  （解答画面には、残り時間などを載せた専用の帯がある）。
  "use client" にしているのは、ログイン状態と今の URL を、ブラウザ側で読むためです。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { buttonClass } from "@/components/ui/Button";
import { APP_NAME, SITE_NAME } from "@/lib/brand";
import { useMounted } from "@/lib/use-mounted";

/** 出題モードへのリンク（03-features.md 3章） */
const MODE_LINKS = [
  { href: "/mock", label: "模擬試験" },
  { href: "/practice", label: "練習" },
  { href: "/single", label: "1問ずつ" },
];

/*
  ヘッダーの中の文字リンクに付けるクラス。
  ・min-h-11 … 押せる場所の高さを 44px 以上にする（指で押しやすくするため。docs/design/guidelines.md）
  ・aria-[current=page]: … aria-current="page" が付いたリンク（今いるページ）を、太字と下線で示す
  ・focus-visible: … キーボードで選んだときの枠。ヘッダーの背景は紺色なので、見えやすい白にしている
*/
const NAV_LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:underline aria-[current=page]:font-bold aria-[current=page]:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";

/*
  ヘッダーのボタン（ログアウト・ログイン）のクラス。見た目は共通の buttonClass（secondary：白地に紺の文字）を使う。
  buttonClass のフォーカスの枠は青（sel）で、紺色の背景の上では見えにくいので、白に変えている。
  末尾の「!」は Tailwind の「このクラスを優先する」（CSS の !important）という印で、
  buttonClass の中の青い枠の指定より、こちらを確実に優先させるために付けている。
*/
const HEADER_BUTTON_CLASS = buttonClass("secondary", "md", "text-sm focus-visible:outline-white!");

/** ヘッダー（受け取る値はない） */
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
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-0 px-4 py-2">
        {/*
          ロゴ（トップページへのリンク）。サイト名を小さく・アプリ名を大きく、2段で出す。
          読み上げソフトでは「しけんスタディ 科目B模試」と続けて読まれる。
        */}
        <Link
          href="/"
          className="flex flex-col py-1 leading-tight focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span className="text-xs">{SITE_NAME}</span>
          <span className="text-lg font-bold">{APP_NAME}</span>
        </Link>
        <nav aria-label="出題モード" className="order-last flex w-full gap-5 text-sm sm:order-none sm:w-auto">
          {MODE_LINKS.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              // aria-current ＝ 「今いるページ」を読み上げソフトに伝える属性。下線でも示す
              aria-current={pathname.startsWith(m.href) ? "page" : undefined}
              className={NAV_LINK_CLASS}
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
                className={NAV_LINK_CLASS}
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
                className={HEADER_BUTTON_CLASS}
              >
                ログアウト
              </button>
            </>
          )}
          {authStatus === "unauthenticated" && (
            <Link href="/login" className={HEADER_BUTTON_CLASS}>
              ログイン・新規登録
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
