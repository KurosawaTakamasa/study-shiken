/*
  ================================================================
  表示の設定（スマートフォン｜PC・色）を覚えて、<html> のクラスにする（2026-12-06 開発者の依頼。docs/design/brand.md の 10章）
  ================================================================
  ■ 覚えるもの（その端末のブラウザの localStorage に。サーバーには送らない）
    表示 … "sp"（スマートフォン）・"pc"（PC）・なし（画面の幅に合わせる。既定）
    色   … "light"（明るい）・"dark"（暗い）・なし（端末の設定に合わせる。既定）
    localStorage ＝ ブラウザの中に、サイトごとに文字を覚えておく場所。cookie と違って、ページを開くたびにサーバーへ
    送られることがないので、「サーバーに個人の情報を送らない」という決まりを守れる（ログインも要らない）。
    サイト（fe.study-shiken.com など）ごとに別々に覚える（localStorage はサイトごとに分かれているため）。

  ■ <html> に付けるクラス
    view-sp / view-pc … 表示を選んだとき（view-mode.css の sm:・lg:・mob: などが、これを見て切り替わる）
    is-mob            … 今、スマホ・タブレットの見た目か（幅 1024px 未満で「PC」を選んでいない、または「スマートフォン」を選んだ）
    is-dark           … 今、暗い表示か
      ・色で「暗い」を選んだ → いつも暗い
      ・色が「端末に合わせる」で、端末が暗い設定（prefers-color-scheme: dark）→ スマホ・タブレットの見た目のときだけ暗い
        （開発者の決定「PC は今のまま」。PC の見た目の人は、端末が暗い設定でも、今までどおり明るい）

  ■ ちらつきを防ぐしくみ
    クラスを付けるスクリプト（DISPLAY_PREFS_SCRIPT）を、<head> の中に文字のまま入れ、HTML を読みながらすぐに動かす。
    こうすると、画面が最初に描かれる前にクラスが付くので、「明るい画面が一瞬出てから暗くなる」ことがない
    （Next.js の説明 node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md の「Themes」）。
    サーバーで cookie を読んで HTML を出し分ける形にしないのは、ページを全員共通のキャッシュから返せるようにするため。

  ■ 「PC」を選んだスマホ
    画面の幅の決まり（<meta name="viewport">）を width=1100 に書きかえる。スマホのブラウザは、1100px の PC の画面を縮めて表示する
    （ほかの学習サイトの「PC 表示」と同じしくみ）。Next.js が出す viewport の行が、このスクリプトより後ろにあることもあるので、
    HTML を読み終えたとき（DOMContentLoaded）にも、もう一度すべての viewport の行を書きかえる。
*/

import { BASE_PATH } from "./base-path";

/** localStorage のキー（表示） */
export const VIEW_KEY = "ss-view";
/** localStorage のキー（色） */
export const THEME_KEY = "ss-theme";

/** 表示の選択（null ＝ 画面の幅に合わせる） */
export type ViewPref = "sp" | "pc" | null;
/** 色の選択（null ＝ 端末の設定に合わせる） */
export type ThemePref = "light" | "dark" | null;

/** スマホ・タブレットの見た目にする幅の上限（これ未満。Tailwind の lg と同じ 1024px） */
export const MOBILE_MAX_WIDTH = 1024;
/** 「PC」を選んだスマホで使う、画面の幅（px） */
export const PC_VIEWPORT_WIDTH = 1100;

/**
 * 今、スマホ・タブレットの見た目かどうかを決める（スクリプトと画面の部品で、同じ決まりを使う）。
 *
 * @param view 表示の選択
 * @param width 画面の幅（px）
 * @returns スマホ・タブレットの見た目なら true
 */
export function isMobileLook(view: ViewPref, width: number): boolean {
  if (view === "sp") return true;
  if (view === "pc") return false;
  return width < MOBILE_MAX_WIDTH;
}

/**
 * 今、暗い表示にするかどうかを決める。
 *
 * @param theme 色の選択
 * @param systemDark 端末が暗い設定か
 * @param mobileLook スマホ・タブレットの見た目か
 * @returns 暗い表示なら true
 */
export function isDarkLook(theme: ThemePref, systemDark: boolean, mobileLook: boolean): boolean {
  if (theme === "dark") return true;
  if (theme === "light") return false;
  return systemDark && mobileLook;
}

/**
 * localStorage の値を、表示の選択に直す（知らない値は「選んでいない」とみなす。書きかえられても困らないように）。
 * @param raw localStorage の値
 */
export function parseView(raw: string | null): ViewPref {
  return raw === "sp" || raw === "pc" ? raw : null;
}

/**
 * localStorage の値を、色の選択に直す。
 * @param raw localStorage の値
 */
export function parseTheme(raw: string | null): ThemePref {
  return raw === "light" || raw === "dark" ? raw : null;
}

/*
  ホームの「あなたの欄」を、ヒーローより上に出す印（2026-12-06。docs/design/brand.md の 11-3）。
  ログインしている（情報Ⅰ・生物は、ブラウザに記録がある）と分かったら、ホームの部品が setHomeMember(true) を呼び、
  <html> に home-member のクラスを付けて、この端末のブラウザに "1" を覚える。
  次にページを開いたときは、下のスクリプトが描く前にクラスを付けるので、ヒーローが大きく出てから縮む「ちらつき」が起きない。
  覚えるのは「この端末で前にログインしていたか」の印だけ（名前や成績は入れない。サーバーにも送らない）。
  本当にログインしているかは、毎回ホームの部品が API に聞いて確かめ、違っていたら印を外す。
*/
/*
  試験のサイトを study-shiken.com/clf/ のような住所に移すと、ブラウザの保存場所（localStorage）が入口・全部の試験で1つになる。
  「情報Ⅰに記録がある」印が、ほかの試験のホームの形まで変えないよう、住所の頭（basePath）があるサイトでは、名前に試験を入れて分ける
  （例："ss-home-member:clf"）。頭のないサイトは、今までと同じ名前（docs/spec/23-path-migration.md）。
  画面の色・見た目（ss-view・ss-theme）は、全部の試験で共有する決まり（同計画書 Q5）なので、分けない。
*/
export const HOME_MEMBER_KEY = BASE_PATH ? `ss-home-member:${BASE_PATH.slice(1)}` : "ss-home-member";

/**
 * ホームの「あなたの欄」を上に出す印を、付ける・外す（ブラウザの中だけで動く）。
 *
 * @param on true ＝ ログインしている（記録がある）人の形にする、false ＝ ログインしていない人の形に戻す
 */
export function setHomeMember(on: boolean): void {
  // ブラウザの外（サーバー・単体テスト）では document がないので、何もしない（ログアウトの処理からも呼ぶため）
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("home-member", on);
  try {
    if (on) localStorage.setItem(HOME_MEMBER_KEY, "1");
    else localStorage.removeItem(HOME_MEMBER_KEY);
  } catch {
    // localStorage が使えないブラウザでも、今のページのクラスだけは付け外しできるので、そのまま続ける
  }
}

/*
  <head> の中で、HTML を読みながらすぐに動かすスクリプト（文字のまま入れる）。
  上の isMobileLook・isDarkLook と同じ決まりを、ブラウザがそのまま動かせる古い書き方（var・function）で書いている。
  window.__ssDisplay() ＝ 選びなおしたとき（DisplaySwitcher）や、画面の幅・端末の色の設定が変わったときに、クラスを付け直す関数。
  try … catch ＝ localStorage が使えない（プライベートブラウズの一部など）ときも、エラーで止まらないようにする。
*/
export const DISPLAY_PREFS_SCRIPT = `(function(){var d=document.documentElement;function g(k){try{return localStorage.getItem(k)}catch(e){return null}}
function a(){var v=g("${VIEW_KEY}"),t=g("${THEME_KEY}");v=v==="sp"||v==="pc"?v:null;t=t==="light"||t==="dark"?t:null;
var ms=document.querySelectorAll('meta[name="viewport"]');if(v==="pc"&&ms.length===0){var m=document.createElement("meta");m.name="viewport";document.head.appendChild(m);ms=[m]}
for(var i=0;i<ms.length;i++){if(v==="pc")ms[i].content="width=${PC_VIEWPORT_WIDTH}";else if(ms[i].content.indexOf("width=${PC_VIEWPORT_WIDTH}")===0)ms[i].content="width=device-width, initial-scale=1"}
var w=v==="pc"?${PC_VIEWPORT_WIDTH}:window.innerWidth;var mob=v==="sp"?true:v==="pc"?false:w<${MOBILE_MAX_WIDTH};
var sd=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;var dk=t==="dark"?true:t==="light"?false:(sd&&mob);
d.classList.toggle("view-sp",v==="sp");d.classList.toggle("view-pc",v==="pc");d.classList.toggle("is-mob",mob);d.classList.toggle("is-dark",dk);
d.style.colorScheme=dk?"dark":"light";d.classList.toggle("home-member",g("${HOME_MEMBER_KEY}")==="1")}
window.__ssDisplay=a;a();window.addEventListener("resize",a);
if(window.matchMedia){var q=window.matchMedia("(prefers-color-scheme: dark)");if(q.addEventListener)q.addEventListener("change",a)}
document.addEventListener("DOMContentLoaded",a)})();`;
