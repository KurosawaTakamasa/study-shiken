/*
  ================================================================
  線で描くアイコン（2026-12-06。下のタブバー・マイページの行・設定の行で使う。docs/design/brand.md の 10章）
  ================================================================
  ほかのサイトやアプリのアイコンを写さず、このサイトのために、24×24 のマスに線（stroke）だけで描いています。
  線の色は currentColor（まわりの文字の色）なので、置いた場所の文字の色（紺・白・アクセントの色など）に自然に合います。

  アイコンは飾りなので aria-hidden="true" を付けて、読み上げソフトには読ませません。
  意味は、となりに必ず文字（「ホーム」など）を置いて伝えます。
*/

import type { ReactNode } from "react";

/** アイコンの名前の一覧 */
export type IconName =
  | "home"
  | "exam"
  | "practice"
  | "single"
  | "article"
  | "user"
  | "grid"
  | "words"
  | "gear"
  | "chevron"
  | "back"
  | "logout"
  | "history"
  | "retry"
  | "bell"
  | "info"
  | "doc"
  | "lock"
  | "mail"
  | "key"
  | "display"
  | "trash"
  | "flame";

/** それぞれのアイコンの線（24×24 のマスの中の path など） */
const PATHS: Record<IconName, ReactNode> = {
  // 家（ホーム）
  home: <path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9" />,
  // 時計つきの用紙（模擬試験）
  exam: (
    <>
      <path d="M7 4h7l4 4v12H7z" />
      <path d="M14 4v4h4M10 12h5M10 15.5h3" />
    </>
  ),
  // 的（練習）
  practice: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.8" />
    </>
  ),
  // 1枚のカード（1問ずつ）
  single: (
    <>
      <rect x="6" y="4.5" width="12" height="15" rx="2" />
      <path d="M9.5 10h5M9.5 13.5h3" />
    </>
  ),
  // 開いた本（記事）
  article: (
    <>
      <path d="M4 6.5c3-1.3 5.5-1 8 .8 2.5-1.8 5-2.1 8-.8V18c-3-1.3-5.5-1-8 .8-2.5-1.8-5-2.1-8-.8z" />
      <path d="M12 7.3v11.5" />
    </>
  ),
  // 人（マイページ）
  user: (
    <>
      <circle cx="12" cy="9" r="3.5" />
      <path d="M5.5 19.5c1.2-3.2 3.6-4.8 6.5-4.8s5.3 1.6 6.5 4.8" />
    </>
  ),
  // 4つのマス（試験の一覧）
  grid: (
    <>
      <rect x="5" y="5" width="5.5" height="5.5" rx="1.2" />
      <rect x="13.5" y="5" width="5.5" height="5.5" rx="1.2" />
      <rect x="5" y="13.5" width="5.5" height="5.5" rx="1.2" />
      <rect x="13.5" y="13.5" width="5.5" height="5.5" rx="1.2" />
    </>
  ),
  // 「あ」の札（用語）
  words: (
    <>
      <rect x="4.5" y="5.5" width="15" height="13" rx="2" />
      <path d="M8 10h8M8 13.5h5" />
    </>
  ),
  // 歯車（設定）
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6" />
    </>
  ),
  // ＞（右へ）
  chevron: <path d="m10 6.5 5.5 5.5-5.5 5.5" />,
  // ＜（戻る）
  back: <path d="M14 6.5 8.5 12l5.5 5.5" />,
  // 扉から出る矢印（ログアウト）
  logout: (
    <>
      <path d="M10 5H6v14h4" />
      <path d="M13 8.5 16.5 12 13 15.5M16.5 12H9.5" />
    </>
  ),
  // 時計の針（履歴）
  history: (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <path d="M12 8v4.5l3 2" />
    </>
  ),
  // まわる矢印（解き直し）
  retry: (
    <>
      <path d="M18.5 12a6.5 6.5 0 1 1-2-4.7" />
      <path d="M17 4.5v3.3h-3.3" />
    </>
  ),
  // 鐘（お知らせ）
  bell: (
    <>
      <path d="M7 16.5V11a5 5 0 0 1 10 0v5.5l1.5 1.5h-13z" />
      <path d="M10.5 20h3" />
    </>
  ),
  // ｉ（運営者について）
  info: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11v5M12 8v.2" />
    </>
  ),
  // 文書（規約・ポリシー）
  doc: (
    <>
      <path d="M7 4h10v16H7z" />
      <path d="M9.5 8.5h5M9.5 12h5M9.5 15.5h3" />
    </>
  ),
  // 錠（パスワード）
  lock: (
    <>
      <rect x="6" y="10.5" width="12" height="9" rx="1.8" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  // 封筒（メール）
  mail: (
    <>
      <rect x="4" y="6.5" width="16" height="11" rx="1.8" />
      <path d="m4.5 7.5 7.5 5.5 7.5-5.5" />
    </>
  ),
  // 鍵（ログインの方法）
  key: (
    <>
      <circle cx="8.5" cy="12" r="3.5" />
      <path d="M12 12h8M17 12v3M19.5 12v2" />
    </>
  ),
  // 画面と電話（表示の設定）
  display: (
    <>
      <rect x="3.5" y="5.5" width="12" height="9" rx="1.4" />
      <path d="M7.5 18h4" />
      <rect x="16.5" y="9" width="4.5" height="9.5" rx="1" />
    </>
  ),
  // ごみ箱（退会）
  trash: (
    <>
      <path d="M5.5 7.5h13M10 7.5V5.5h4v2M7.5 7.5 8.3 19h7.4l.8-11.5" />
    </>
  ),
  // ほのお（連続の日数）
  flame: <path d="M12 20c-3.3 0-5.5-2.2-5.5-5.2 0-3.6 3.3-5.3 3.8-9.3 2.4 1.6 4 3.6 4.3 6 .8-.6 1.3-1.6 1.4-2.6 1.4 1.4 1.5 3.2 1.5 5.9 0 3-2.2 5.2-5.5 5.2z" />,
};

/**
 * 線のアイコン。
 *
 * @param props.name アイコンの名前
 * @param props.size 1辺の大きさ（px。既定 24）
 * @param props.className 色などのクラス（線の色は文字の色 currentColor）
 * @returns 飾りの SVG（読み上げソフトには読ませない）
 */
export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ flexShrink: 0 }}
    >
      {PATHS[name]}
    </svg>
  );
}
