"use client";

/*
  ================================================================
  「ホーム画面に追加」のボタン（PWA。2026-11-29 開発者の依頼）
  ================================================================
  スタディしけんのサイトは PWA（ホーム画面に追加して、アプリのように開ける Web アプリ）です（docs/spec/10-multi-exam.md 9-12）。
  この部品は、ホーム画面への追加を、サイトの中のボタンから始められるようにします。ブラウザによって、できることが違います。

    Android の Chrome・PC の Chrome / Edge など
      … ブラウザが「インストールできます」という知らせ（beforeinstallprompt というイベント）を出してくれます。
        その知らせを取っておき、ボタンを押したときに、ブラウザのインストールの画面を開きます（prompt()）。
    iPhone・iPad の Safari
      … 上の知らせがなく、サイトから追加の画面を開くことはできません。
        そのため、ボタンを押すと「共有ボタン → ホーム画面に追加」の手順を出します。
    すでにホーム画面から開いている（display-mode: standalone）・知らせが来ないブラウザ
      … ボタンを出しません（押しても何も起きないボタンを出さないため）。

  "use client" ＝ ブラウザで動く部品（window のイベントや、画面の開け閉めの状態を使うため）。
  useEffect ＝ 画面を描いたあとに動かす処理。サーバーで HTML を作るときには window がないので、ブラウザの中でだけ調べる。
*/

import { useEffect, useState } from "react";

import { buttonClass } from "./Button";

/**
 * beforeinstallprompt のイベントの型。TypeScript の標準の型にまだ入っていないので、使う部分だけ書く。
 * prompt() … インストールの画面を開く。userChoice … 利用者が「インストール」と「キャンセル」のどちらを選んだか。
 */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** ボタンをどう出すか（none ＝ 出さない、prompt ＝ ブラウザの画面を開ける、ios ＝ 手順を出す） */
export type InstallMode = "none" | "prompt" | "ios";

/**
 * ボタンの出し方を決める（純粋な関数。単体テストあり）。
 *
 * @param env.standalone すでにホーム画面から開いているか
 * @param env.hasPrompt  ブラウザから「インストールできます」の知らせが来ているか
 * @param env.userAgent  ブラウザの名前の文字列（navigator.userAgent）
 * @param env.touchMac   画面に触れる Mac か（iPadOS の Safari は、自分を Mac と名乗るため、これで見分ける）
 * @returns 出し方
 */
export function installMode(env: { standalone: boolean; hasPrompt: boolean; userAgent: string; touchMac: boolean }): InstallMode {
  if (env.standalone) return "none";
  if (env.hasPrompt) return "prompt";
  const ios = /iPhone|iPad|iPod/.test(env.userAgent) || env.touchMac;
  // iPhone の Chrome など（CriOS・FxiOS）も、追加は Safari の共有ボタンからになるが、手順が違うので Safari だけに出す
  const safari = /Safari/.test(env.userAgent) && !/CriOS|FxiOS|EdgiOS/.test(env.userAgent);
  return ios && safari ? "ios" : "none";
}

/** InstallAppButton が受け取る値 */
type Props = {
  /** ボタンの見た目（Button.tsx の buttonClass と同じ。既定は secondary） */
  variant?: "primary" | "secondary";
  /** ボタンにつけ足すクラス（置く場所の余白など） */
  className?: string;
};

/**
 * 「ホーム画面に追加」のボタン。追加できないブラウザや、すでに追加して開いているときは何も出さない。
 *
 * @param props.variant ボタンの見た目
 * @param props.className つけ足すクラス
 */
export function InstallAppButton({ variant = "secondary", className = "" }: Props) {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [mode, setMode] = useState<InstallMode>("none");
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    // その時点の状態からボタンの出し方を決める（知らせが来たとき・インストールが済んだときにも呼ぶ）
    const decide = (hasPrompt: boolean) =>
      setMode(
        installMode({
          standalone:
            window.matchMedia("(display-mode: standalone)").matches ||
            // iPhone の Safari でホーム画面から開いたときの印（古い書き方。標準の display-mode に対応していない版のため）
            (navigator as Navigator & { standalone?: boolean }).standalone === true,
          hasPrompt,
          userAgent: navigator.userAgent,
          touchMac: navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1,
        }),
      );
    decide(false);

    const onPrompt = (e: Event) => {
      // ブラウザが自分で出す小さな案内（ミニバー）を止めて、このボタンから開けるように取っておく
      e.preventDefault();
      setPromptEvent(e as InstallPromptEvent);
      decide(true);
    };
    const onInstalled = () => {
      setPromptEvent(null);
      setMode("none");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "none") return null;

  /** ボタンを押したとき：開ける画面があれば開き、iPhone なら手順を開け閉めする */
  async function onClick() {
    if (mode === "prompt" && promptEvent) {
      await promptEvent.prompt();
      await promptEvent.userChoice;
      // 知らせは1回しか使えないので、使ったら捨ててボタンを隠す。
      // インストールしたら appinstalled が来る。キャンセルしたら、ブラウザがまた知らせを出したときに、ボタンがもう一度出る
      setPromptEvent(null);
      setMode("none");
      return;
    }
    setShowIosHelp((v) => !v);
  }

  return (
    <div className={className} data-testid="install-app">
      <button
        type="button"
        className={buttonClass(variant, "md", "w-full sm:w-auto")}
        onClick={() => void onClick()}
        aria-expanded={mode === "ios" ? showIosHelp : undefined}
        aria-controls={mode === "ios" ? "install-ios-help" : undefined}
      >
        <span aria-hidden="true">＋ </span>ホーム画面に追加
      </button>
      {/* 手順の枠は、置く場所（紺色のメニューなど）の文字色を受け継がないよう、文字色を text-ink に決めておく */}
      {mode === "ios" && showIosHelp && (
        <p id="install-ios-help" className="mt-2 rounded-md border border-line bg-paper p-3 text-left text-sm leading-relaxed text-ink">
          Safari の画面の下（iPad は上）にある<span className="font-bold">共有ボタン</span>（四角から上向きの矢印が出ている形）を押し、
          <span className="font-bold">「ホーム画面に追加」</span>を選んでください。ホーム画面のアイコンから、アプリのように開けます。
        </p>
      )}
    </div>
  );
}
