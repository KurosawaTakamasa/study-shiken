"use client";

/*
  ================================================================
  表示の切り替え（「表示：スマートフォン｜PC」と「色：端末に合わせる｜明るい｜暗い」。2026-12-06 開発者の依頼）
  ================================================================
  すべてのサイトのフッター（SiteFooter）と、入口のアカウントの設定の「表示の設定」で使います。
  選んだものは、その端末のブラウザ（localStorage）に覚え、<html> のクラスを付け直します（display-prefs.ts）。
  サーバーには何も送りません。

  ■ 「表示：スマートフォン｜PC」の見せ方（ほかの学習サイトのフッターと同じ形）
    今の見た目のほうは文字で、もう片方は押せるボタンで出します。
    自分で選んでいるときは、「画面の幅に合わせる」に戻すボタンも出します（既定に戻せるように）。

  "use client" ＝ この部品はブラウザの側で動く（localStorage を読み書きし、押したら見た目を変えるため）。
*/

import { useEffect, useLayoutEffect, useState } from "react";

import {
  isMobileLook,
  parseTheme,
  parseView,
  THEME_KEY,
  VIEW_KEY,
  type ThemePref,
  type ViewPref,
} from "./display-prefs";

declare global {
  interface Window {
    /** クラスを付け直す関数（DISPLAY_PREFS_SCRIPT が作る） */
    __ssDisplay?: () => void;
  }
}

/** localStorage を読む（使えないときは null） */
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** localStorage に書く（null なら消す。使えないときは何もしない） */
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // 覚えられなくても、今の画面の切り替えはできるので、そのまま進む
  }
}

/** 今の選択と、今の見た目（スマホか） */
type State = { view: ViewPref; theme: ThemePref; mobile: boolean };

/** 今の状態を読む */
function current(): State {
  const view = parseView(read(VIEW_KEY));
  return { view, theme: parseTheme(read(THEME_KEY)), mobile: isMobileLook(view, window.innerWidth) };
}

/** ボタンの共通の見た目（押しやすい高さ 44px。下線つきの文字のボタン） */
const LINK_BUTTON =
  "inline-flex min-h-11 items-center px-1 text-navy underline underline-offset-2 hover:text-navy2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel dark:text-[#a9c3f2]";

/**
 * 表示の切り替え。
 *
 * @param props.className まわりの余白など
 * @param props.variant footer（フッターの1〜2行の文字）か settings（設定のページの、大きめのボタンの並び）
 * @returns 切り替えの部品
 */
export function DisplaySwitcher({ className = "", variant = "footer" }: { className?: string; variant?: "footer" | "settings" }) {
  // サーバーでは localStorage を読めないので、最初は「選んでいない」で描き、ブラウザで読み直す
  const [state, setState] = useState<State | null>(null);

  // React の開発用の再描画で <html> のクラスが消えることがあるので、画面が出る前に付け直す（本番では何も変わらない）
  useLayoutEffect(() => {
    window.__ssDisplay?.();
  }, []);

  useEffect(() => {
    // 画面の幅が変わったら、「今の見た目」を読み直す
    const update = () => setState(current());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  /** 選びなおして、覚えて、見た目を付け直す */
  const choose = (key: string, value: string | null) => {
    write(key, value);
    window.__ssDisplay?.();
    setState(current());
  };

  const mobile = state?.mobile ?? false;
  const themes: { value: ThemePref; label: string }[] = [
    { value: null, label: "端末に合わせる" },
    { value: "light", label: "明るい" },
    { value: "dark", label: "暗い" },
  ];

  if (variant === "settings") {
    // 設定のページ用：大きめの丸いボタンの並び（今選んでいるものは aria-pressed で読み上げにも伝える）
    const views: { value: ViewPref; label: string }[] = [
      { value: null, label: "画面の幅に合わせる" },
      { value: "sp", label: "スマートフォン" },
      { value: "pc", label: "PC" },
    ];
    const pill = (on: boolean) =>
      `min-h-11 rounded-full border px-4 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
        on ? "border-navy bg-navy text-white" : "border-line bg-paper text-ink hover:bg-bg"
      }`;
    return (
      <div className={`space-y-4 ${className}`} data-testid="display-settings">
        <div role="group" aria-label="表示">
          <p className="mb-2 text-sm font-bold text-sub">表示</p>
          <div className="flex flex-wrap gap-2">
            {views.map((v) => (
              <button
                key={v.label}
                type="button"
                aria-pressed={(state?.view ?? null) === v.value}
                className={pill((state?.view ?? null) === v.value)}
                onClick={() => choose(VIEW_KEY, v.value)}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="色">
          <p className="mb-2 text-sm font-bold text-sub">色</p>
          <div className="flex flex-wrap gap-2">
            {themes.map((t) => (
              <button
                key={t.label}
                type="button"
                aria-pressed={(state?.theme ?? null) === t.value}
                className={pill((state?.theme ?? null) === t.value)}
                onClick={() => choose(THEME_KEY, t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`text-sm text-sub ${className}`} data-testid="display-switcher">
      {/* 表示：今の見た目は文字、もう片方はボタン */}
      <p className="flex flex-wrap items-center gap-x-1">
        <span>表示：</span>
        {mobile ? (
          <span className="font-bold text-ink" aria-current="true" data-testid="view-current">
            スマートフォン
          </span>
        ) : (
          <button type="button" className={LINK_BUTTON} onClick={() => choose(VIEW_KEY, "sp")} data-testid="view-switch-sp">
            スマートフォン
          </button>
        )}
        <span aria-hidden="true">｜</span>
        {mobile ? (
          <button type="button" className={LINK_BUTTON} onClick={() => choose(VIEW_KEY, "pc")} data-testid="view-switch-pc">
            PC
          </button>
        ) : (
          <span className="font-bold text-ink" aria-current="true" data-testid="view-current">
            PC
          </span>
        )}
        {state?.view && (
          <button type="button" className={`${LINK_BUTTON} ml-2`} onClick={() => choose(VIEW_KEY, null)} data-testid="view-switch-auto">
            画面の幅に合わせる
          </button>
        )}
      </p>
      {/* 色：3つから選ぶ。今選んでいるものは文字、ほかはボタン */}
      <p className="flex flex-wrap items-center gap-x-1">
        <span>色：</span>
        {themes.map((t, i) => (
          <span key={t.label} className="inline-flex items-center gap-x-1">
            {i > 0 && <span aria-hidden="true">｜</span>}
            {(state?.theme ?? null) === t.value ? (
              <span className="font-bold text-ink" aria-current="true">
                {t.label}
              </span>
            ) : (
              <button
                type="button"
                className={LINK_BUTTON}
                onClick={() => choose(THEME_KEY, t.value)}
                data-testid={`theme-switch-${t.value ?? "system"}`}
              >
                {t.label}
              </button>
            )}
          </span>
        ))}
      </p>
    </div>
  );
}
