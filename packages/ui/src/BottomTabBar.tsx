"use client";

/*
  ================================================================
  下の浮いたタブバー（スマホ・タブレットの見た目のときだけ。2026-12-06 開発者の依頼。docs/design/brand.md の 10章）
  ================================================================
  画面の下に、角の丸い帯を少し浮かせて置き、アイコンと短い文字のタブを並べます（よく使う4〜5か所へ、親指で移れるように）。
  中身（タブ）はサイトごとに、今のヘッダーのメニューの項目から選びます（各アプリの layout から items を渡す）。
  今のハンバーガーメニューは消さずに残します（ログイン・1問ずつ・規約など、タブに入りきらない項目があるため）。

  ■ 出す・出さない
    mob:flex desk:hidden … スマホ・タブレットの見た目のときだけ出す（view-mode.css）
    問題を解く画面・結果の画面（data-focus-screen の印がある画面）では出さない（mobile.css。本番に近い画面で集中できるように）

  ■ iPhone の下の帯（ホームバー）をよける
    env(safe-area-inset-bottom) ＝ iPhone の画面の下の、操作用の帯の高さ。その分だけ上に浮かせる。

  ■ 読み上げソフトのために
    <nav aria-label="おもな移動先"> で囲み、今いるページのタブには aria-current="page" を付ける（色だけで伝えない）。

  "use client" ＝ 今のページの場所（usePathname）を読んで、選ばれているタブを決めるため。
*/

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { Icon, type IconName } from "./icons";

/** タブ1つ分 */
export type TabBarItem = {
  /** 移動先（このサイトの中なら "/mock" のように、ほかのサイトなら https:// から） */
  href: string;
  /** タブの文字（短く。4文字くらいまで） */
  label: string;
  /** アイコン（icons.tsx） */
  icon: IconName;
  /** このタブを「選ばれている」とみなす場所の頭（省略すると href。トップの "/" は完全に同じときだけ） */
  match?: string[];
};

/**
 * 同じページの中の場所へのタブ（"/#home-news" のように # が付いたもの）なら、ページの場所と # の後ろを分けて返す。
 * @param href タブの移動先
 * @returns { path, id }。# がない・ほかのサイトなら null
 */
function hashTarget(href: string): { path: string; id: string } | null {
  if (href.startsWith("http")) return null;
  const i = href.indexOf("#");
  if (i < 0) return null;
  return { path: href.slice(0, i) || "/", id: href.slice(i + 1) };
}

/**
 * 今の場所が、このタブの場所かを決める。
 * @param pathname 今の場所（/mock/01 など）
 * @param item タブ
 */
function isActive(pathname: string, item: TabBarItem, section: string | null): boolean {
  // 同じページの中の場所へのタブ：今見えている場所（section）がそこなら選ばれている
  const target = hashTarget(item.href);
  if (target) return pathname === target.path && section === target.id;
  // ページへのタブ：同じページの中の場所が見えているときは、そちらのタブに譲る（「ホーム」と「お知らせ」が両方光らないように）
  if (section !== null && item.href === pathname) return false;
  const heads = item.match ?? [item.href];
  return heads.some((h) => (h === "/" ? pathname === "/" : pathname === h || pathname.startsWith(`${h}/`)));
}

/**
 * 下の浮いたタブバー。
 *
 * 今の場所（usePathname）は、ページを開いた人ごとに違う値なので、Next.js の Cache Components では
 * <Suspense> の中で読む決まりがある（外で読むと、ビルドのときの下ごしらえ〈プリレンダリング〉でエラーになる）。
 * そこで、まず「どのタブも選ばれていない」形を出しておき（fallback）、場所が分かったら選ばれた形に差しかえる。
 *
 * @param props.items タブの一覧（4〜5個）
 * @returns <nav>（PC の見た目では出ない）
 */
export function BottomTabBar({ items }: { items: TabBarItem[] }) {
  return (
    <Suspense fallback={<TabBarView items={items} pathname={null} section={null} />}>
      <ActiveTabBar items={items} />
    </Suspense>
  );
}

/**
 * 今の場所を読んで、選ばれたタブの形で出す。
 *
 * ■ 同じページの中の場所へのタブ（入口の「試験」「お知らせ」など）
 *   2026-12-06 開発者「押しても色が変わらない」。ページの場所（usePathname）は # の後ろを含まないので、
 *   前は「ホーム」がずっと選ばれたままだった。そこで、画面をどこまで下に動かしたか（スクロール）を見て、
 *   その場所の見出しが画面の上の 4割より上に来ていれば、そのタブを選ばれた形にする（押して飛んだときも、指で動かしたときも合う）。
 */
function ActiveTabBar({ items }: { items: TabBarItem[] }) {
  const pathname = usePathname() ?? "/";
  const [section, setSection] = useState<string | null>(null);

  useEffect(() => {
    // このページの中の場所へのタブだけを調べる
    const ids = items.flatMap((it) => {
      const t = hashTarget(it.href);
      return t && t.path === pathname ? [t.id] : [];
    });
    if (ids.length === 0) {
      setSection(null);
      return;
    }
    /** 今見えている場所を決める（いちばん下まで来た、いちばん後ろの見出し） */
    const update = () => {
      const line = window.innerHeight * 0.4;
      let current: string | null = null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setSection(current);
    };
    update();
    // passive ＝ スクロールを止めない受け取り手だとブラウザに伝え、動きをなめらかにする
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("hashchange", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("hashchange", update);
    };
  }, [items, pathname]);

  return <TabBarView items={items} pathname={pathname} section={section} />;
}

/**
 * タブバーの見た目。
 *
 * @param props.items タブの一覧
 * @param props.pathname 今の場所（まだ分からないときは null ＝ どのタブも選ばない）
 * @param props.section 今見えている、同じページの中の場所の id（なければ null）
 */
function TabBarView({
  items,
  pathname,
  section,
}: {
  items: TabBarItem[];
  pathname: string | null;
  section: string | null;
}) {
  return (
    <nav
      aria-label="おもな移動先"
      data-testid="bottom-tabbar"
      // 何もしない touchstart の受け取り手。iPhone の Safari は、これがないと押している間の形（:active）を出さないため（mobile.css）
      onTouchStart={() => {}}
      className="bottom-tabbar fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.625rem)] z-40 mx-auto hidden max-w-xl mob:block"
    >
      <ul className="flex items-stretch justify-around rounded-full px-1.5 py-1">
        {items.map((item) => {
          const active = pathname !== null && isActive(pathname, item, section);
          const external = item.href.startsWith("http");
          const inner = (
            <>
              <Icon name={item.icon} size={24} />
              <span className="text-[11px] leading-tight font-bold">{item.label}</span>
            </>
          );
          const cls = `tabbar-item flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-full px-1 focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-sel ${
            active ? "is-active" : ""
          }`;
          return (
            <li key={item.href} className="flex-1">
              {external ? (
                <a href={item.href} className={cls}>
                  {inner}
                </a>
              ) : (
                <Link href={item.href} className={cls} aria-current={active ? (hashTarget(item.href) ? "location" : "page") : undefined}>
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
