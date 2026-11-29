"use client";
/*
  ================================================================
  Header：すべての画面の上に出す帯（サイト名とアプリ名・出題モードへのリンク・ログイン状態・マイページ・ログアウト）
  ================================================================
  左上のロゴは、サイト名（SITE_NAME「スタディしけん」）を小さく、アプリ名（APP_NAME「基本情報技術者試験科目B模試」）を大きく、
  2段で出します。名前は src/lib/brand.ts から読みます。

  ログイン状態は、useAuthStatus（src/lib/use-auth-status.ts）で読みます。
  （2026-11-18 までは Amplify UI の useAuthenticator で読んでいましたが、Amplify UI が大きく、
  すべてのページの読み込みを重くしていたので、小さな自作のフックに置き換えました）
  authStatus は "configuring"（確認中）・"authenticated"（ログイン中）・"unauthenticated"（ゲスト）のどれかです。

  解答中の画面（/exam/...）では、問題に集中できるよう、この帯は出しません
  （解答画面には、残り時間などを載せた専用の帯がある）。
  "use client" にしているのは、ログイン状態と今の URL を、ブラウザ側で読むためです。
*/

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { MobileMenu } from "@/components/MobileMenu";
import { buttonClass } from "@/components/ui/Button";
import { APP_NAME, SITE_NAME } from "@/lib/brand";
import { signOutUser, useAuthStatus } from "@/lib/use-auth-status";
import { useMounted } from "@/lib/use-mounted";

/** 出題モードへのリンク（03-features.md 3章） */
/*
  出題モードのアイコン（SVG ＝ 線や図形を数値で書く画像の形式。拡大してもぼやけない）。
  アイコンのライブラリは入れず、ここに直接書いています（3つだけなので、依存を増やさないため）。
  stroke="currentColor" ＝ 線の色を、まわりの文字の色（ここでは白）と同じにする。
  アイコンは飾りなので aria-hidden で読み上げから外し、意味は横の文字で伝えます。
*/
const ICON_PROPS = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "size-5 shrink-0",
} as const;

/** 模擬試験：ストップウォッチ（本番と同じ時間で解く） */
function StopwatchIcon() {
  return (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="14" r="7" />
      <path d="M12 14V10.5M10 3h4M12 3v4M18.5 7.5l1.5-1.5" />
    </svg>
  );
}

/** 練習：えんぴつ（短いセットで練習する） */
function PencilIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M4 20l1-4L16 5l3 3L8 19z" />
      <path d="M14 7l3 3" />
    </svg>
  );
}

/** 1問ずつ：カード（1枚ずつめくって解く） */
function CardIcon() {
  return (
    <svg {...ICON_PROPS}>
      <rect x="4" y="4" width="13" height="16" rx="2" />
      <path d="M20 7v12a2 2 0 0 1-2 2H8M8 9h5M8 13h5" />
    </svg>
  );
}

/** 擬似言語を動かす：山かっこ（プログラムのコード） */
function CodeIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13 6l-2 12" />
    </svg>
  );
}

/*
  ヘッダーのリンク。match は「今いるページ」と判定する条件です（aria-current に使う）。
  「擬似言語を動かす」は、擬似言語を実行するページ（/playground）。そのページの中のタブで、
  Python からの翻訳にも切り替えられます（2026-11-15 開発者の希望でヘッダーに追加）。
*/
const MODE_LINKS = [
  { href: "/mock", label: "模擬試験", Icon: StopwatchIcon, match: "/mock" },
  { href: "/practice", label: "練習", Icon: PencilIcon, match: "/practice" },
  { href: "/single", label: "1問ずつ", Icon: CardIcon, match: "/single" },
  { href: "/playground", label: "擬似言語を動かす", Icon: CodeIcon, match: "/playground" },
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
  スマホ幅（640px 未満）では、このボタンは出さず、「メニュー」の中に置く（2026-11-29。MobileMenu.tsx）。
*/
const HEADER_BUTTON_CLASS = buttonClass("secondary", "md", "text-sm focus-visible:outline-white!");

/*
  アプリ名を「基本情報技術者試験」と「科目B模試」に分ける位置（2026-11-27 の使いやすさの改善 B。2026-11-29 に見直し）。
  2026-11-27 は、スマホ幅でアプリ名をいつもここで2行に分けて、ロゴの横にボタンを並べていました。
  2026-11-29 からスマホのヘッダーは「ロゴ」と「メニュー」ボタンの1段（MobileMenu.tsx）になり、横に余裕ができたので、
  アプリ名は1行で出し、入りきらない狭い画面（320px など）のときだけ、ここで折り返します
  （前と後ろを、それぞれ折り返さないかたまり〈inline-block〉にする。言葉の途中では割れない）。
  名前は brand.ts から読むので、「科目B」が見つからないとき（名前を変えたとき）は分けずに出します。
*/
const APP_NAME_BREAK = APP_NAME.indexOf("科目B");

/** ヘッダー（受け取る値はない） */
export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  // ログイン状態（ログインやログアウトをすると、値が変わって描き直される）
  const rawStatus = useAuthStatus();
  /*
    サーバーで HTML を作るときは、ログイン状態が分からない（"configuring"）。
    ブラウザの最初の表示でもそれに合わせないと、サーバーとブラウザで表示が食い違ってエラーになるので、
    ブラウザで表示が始まるまでは "configuring" として扱う（use-mounted.ts の説明を参照）。
  */
  const mounted = useMounted();
  const authStatus = mounted ? rawStatus : "configuring";

  if (pathname.startsWith("/exam/")) return null;

  /** ログアウトのボタンを押したとき（PC のボタンと、スマホのメニューの中のボタンで同じ処理） */
  const onSignOut = () => {
    /*
      ログアウトの処理を始めて、終わるのを待たずにトップへ移動する（以前と同じ動き）。
      終わると useAuthStatus が "unauthenticated" に変わり、ボタンが「ログイン・新規登録」に切り替わる。
      void ＝ 「返ってくる Promise（あとで終わる処理の結果）を、ここでは待たない」と明示する書き方。
    */
    void signOutUser();
    router.push("/");
  };

  return (
    /*
      relative ＝ スマホのメニュー（MobileMenu。absolute で重ねる）の位置の基準にする。
      max-sm:pt-[env(safe-area-inset-top)] ＝ スマホで、ホーム画面から開いたとき（PWA）に、
      iPhone の画面の上の切り欠き（時計や電池の帯）に重ならないよう、その分だけ上を空ける。
      env(safe-area-inset-top) は、切り欠きのない画面やふつうのブラウザでは 0 なので、見た目は変わらない。
      data-auth ＝ ログイン状態（テストが、画面の幅に関係なくログインできたかを確かめるための印）。
    */
    <header className="relative bg-navy text-white max-sm:pt-[env(safe-area-inset-top)]" data-auth={authStatus}>
      {/*
        flex-wrap ＝ 横に入りきらないときは折り返す（640px〜1023px で、リンクを2行目に並べるため）。
        スマホ（640px 未満）では「ロゴ」と「メニュー」ボタンの1段にするので、折り返さない（max-sm:flex-nowrap）。
      */}
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-0 px-4 py-2 max-sm:flex-nowrap max-sm:gap-x-3">
        {/*
          ロゴ（トップページへのリンク）。サイト名を小さく・アプリ名を大きく、2段で出す。
          読み上げソフトでは「スタディしけん 基本情報技術者試験科目B模試」と続けて読まれる。
        */}
        <Link
          href="/"
          className="flex min-w-0 flex-col py-1 leading-tight focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span className="text-xs">{SITE_NAME}</span>
          {/*
            アプリ名は長い（「基本情報技術者試験科目B模試」）ので、スマホ幅では少し小さく（15px）して1行に収め、
            入りきらないときだけ「科目B」の前で折り返す（上の APP_NAME_BREAK の説明）。
            max-sm:inline-block ＝ 640px 未満のときだけ、それぞれを折り返さないかたまりにする（PC では今までどおり）。
          */}
          <span className="text-base font-bold max-sm:text-[15px] sm:text-lg">
            {APP_NAME_BREAK > 0 ? (
              <>
                <span className="max-sm:inline-block">{APP_NAME.slice(0, APP_NAME_BREAK)}</span>
                <span className="max-sm:inline-block">{APP_NAME.slice(APP_NAME_BREAK)}</span>
              </>
            ) : (
              APP_NAME
            )}
          </span>
        </Link>
        {/* 出題モードは、このサイトのいちばん大事な入口なので、ほかのリンク（text-sm）より大きく太くし、アイコンも付ける */}
        {/*
          ヘッダーの並べ方（リンクが4つになったので、2026-11-15 に見直し）
            ・幅 1024px 未満：1行目に「ロゴ」と「ボタン」、2行目に4つのリンク（order-last w-full）。
              スマホ幅でも1行目に収まるよう、アプリ名を2行に分けている（2026-11-27。APP_NAME_BREAK の説明）。
              1行に全部を詰めると、ログイン中のボタン（マイページ・ログアウト）が中途半端に折り返してしまうため、
              はじめから「2行目はリンクの行」と決めて、きれいにそろえる。
            ・幅 1024px 以上（lg:）：全部を1行に並べる。
            ・640px より狭いとき（スマホ）は、このリンクの行を出さず（max-sm:hidden）、「メニュー」ボタンの中に並べる
              （2026-11-29。MobileMenu.tsx。ヘッダーを1段にして、問題文や解説を読む場所を広く取るため）。
          whitespace-nowrap ＝ 1つのリンクの文字の途中では折り返さない指定（「擬似言語を／動かす」と割れないように）。
        */}
        <nav
          aria-label="出題モード"
          className="order-last flex w-full flex-wrap gap-x-4 gap-y-0 text-[15px] font-bold max-sm:hidden sm:gap-x-5 sm:text-base lg:order-none lg:w-auto"
        >
          {MODE_LINKS.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              // aria-current ＝ 「今いるページ」を読み上げソフトに伝える属性。下線でも示す
              aria-current={pathname.startsWith(m.match) ? "page" : undefined}
              className={`${NAV_LINK_CLASS} gap-1.5 whitespace-nowrap`}
            >
              <span className="hidden sm:inline-flex">
                <m.Icon />
              </span>
              {m.label}
            </Link>
          ))}
        </nav>
        {/*
          whitespace-nowrap：ボタンの文字（「ログイン・新規登録」など）を途中で折り返さない。
          スマホ（640px 未満）では、マイページ・ログアウト・ログインも「メニュー」の中に入れるので、ここは出さない（max-sm:hidden）。
        */}
        <div className="ml-auto flex items-center gap-2 text-sm whitespace-nowrap max-sm:hidden sm:gap-3">
          {authStatus === "authenticated" && (
            <>
              {/*
                マイページへのリンクは、ログイン中だけ出す（ゲストには成績がないため）。
                「ログイン中」の文字は出さない（2026-11-15 に削除）。リンクが4つになり、PC の幅でも1行に入りきらず、
                マイページとログアウトが2行目に落ちてしまったため。マイページとログアウトがあれば、ログイン中だと分かる。
              */}
              <Link
                href="/mypage"
                aria-current={pathname.startsWith("/mypage") ? "page" : undefined}
                className={NAV_LINK_CLASS}
              >
                マイページ
              </Link>
              <button type="button" onClick={onSignOut} className={HEADER_BUTTON_CLASS}>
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
        {/* スマホ（640px 未満）だけの「メニュー」ボタンと、開け閉めするメニュー（MobileMenu.tsx。PC では出ない） */}
        <MobileMenu links={MODE_LINKS} authStatus={authStatus} onSignOut={onSignOut} />
      </div>
    </header>
  );
}
