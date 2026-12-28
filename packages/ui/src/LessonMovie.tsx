"use client";

/*
  ================================================================
  LessonMovie：採点のあとに出す、動画解説の部品（すべての試験で共通。docs/spec/26-lesson-movies.md）
  ================================================================
  見出し「動画で解説（約2分）」・声の切り替え・動画・声のクレジットを出します。動画のない問題では、何も出しません。
  渡す movie は、サーバーが採点したあとの応答にだけ入っている情報です（CLAUDE.md の「絶対に守るルール」1）。

  ■ 押すまで読み込まない
    preload="none" ＝「再生ボタンが押されるまで、動画のファイルを取りに行かない」という指定です。
    結果の画面には何十問もの解説が並ぶので、これがないと、見ない動画まで読み込んで通信量がふえてしまいます。

  ■ 大きさ
    動画は正方形（1080×1080）です。aspect-square で先に正方形の場所を取っておくと、動画を読み込んだときに
    下の文章がずれません。スマホでは画面の幅いっぱい、PC では 448px（max-w-md）までにします。

  ■ 声の切り替え
    声ごとに別の動画があり、ボタンで入れかえます。選んだ声は localStorage（ブラウザの中の小さな保存場所）に覚えるので、
    次の問題でも、ほかの試験でも、同じ声で始まります。正解に関わる情報ではないので、ブラウザに置いてかまいません。
    見ている途中で切り替えたら、同じ場面から続けます（下の switchTo）。
    再生・全画面などは、ブラウザがもともと持っている操作（controls）に任せます。
    playsInline ＝ iPhone で、再生したときに勝手に全画面にしない指定です。
*/

import { useCallback, useRef, useSyncExternalStore, type SyntheticEvent } from "react";

import { LESSON_VOICE_KEY, LESSON_VOICES, movieMinutes, type LessonMovie as Movie, type LessonVoice } from "../../../apps/fe/shared/lesson-movie";

/** 見出しのふつうの見た目（解説の中の小見出しと同じ、左に紺の線） */
const HEADING_CLASS = "border-l-4 border-navy pl-2 text-sm font-bold text-navy";

/** 声を変えたことを、同じページのほかの動画にも知らせる合図の名前（storage の合図は、ほかのタブにしか届かないため） */
const CHANGED = "lesson-voice-change";

/** 保存の場所が使えないとき（プライベートブラウズなど）のための控え */
let memory: LessonVoice = "metan";

const read = (): LessonVoice => {
  try {
    const v = localStorage.getItem(LESSON_VOICE_KEY);
    return LESSON_VOICES.find((x) => x.id === v)?.id ?? memory;
  } catch {
    return memory;
  }
};
const save = (v: LessonVoice) => {
  memory = v;
  try {
    localStorage.setItem(LESSON_VOICE_KEY, v);
  } catch {
    /* 覚えられなくても、このページの間は memory で切り替わる */
  }
  window.dispatchEvent(new Event(CHANGED));
};
const subscribe = (f: () => void) => {
  window.addEventListener(CHANGED, f);
  window.addEventListener("storage", f);
  return () => {
    window.removeEventListener(CHANGED, f);
    window.removeEventListener("storage", f);
  };
};

/**
 * 動画解説を出す。
 *
 * @param props.movie 動画の情報。ない問題では undefined（何も出さない）
 * @param props.headingLevel 見出しの段（h3〜h5）。置く場所の、すぐ上の見出しの1つ下にする。省略したら h4
 * @param props.headingClassName 見出しの見た目。見出しに自分の決まり（CSS）を持つ基本情報の解説だけが "" を渡す
 */
export function LessonMovie({
  movie,
  headingLevel = 4,
  headingClassName = HEADING_CLASS,
}: {
  movie?: Movie;
  headingLevel?: 3 | 4 | 5;
  headingClassName?: string;
}) {
  // useSyncExternalStore ＝ React の外にある値（ここでは localStorage）を、画面と合わせておくしくみ。
  // 3つめの「サーバーで描くときの値」を決まった声にしておくと、サーバーとブラウザの表示が食いちがわない
  const wanted = useSyncExternalStore(subscribe, read, () => "metan" as const);
  const video = useRef<HTMLVideoElement>(null);
  /** 声を切り替えたとき、新しい動画をどこから始めるか（全体に対する割合）と、続けて再生するか */
  const resume = useRef<{ at: number; play: boolean } | null>(null);

  /**
   * <video> が画面に出たとき（el）と、外れたとき（null）に呼ばれる。
   * 外れるときに止めるのは、画面から外しただけでは音が鳴り続けることがあるため（声の切り替え・解説を閉じたとき）。
   * 途中から続けるときだけ、押されなくても読み込みを始める。
   * useCallback ＝ 描き直しのたびに新しい関数にしない指定。新しくなると、描き直すだけで動画が止まってしまう
   */
  const setVideo = useCallback((el: HTMLVideoElement | null) => {
    if (!el) video.current?.pause();
    video.current = el;
    if (el && resume.current) {
      el.preload = "metadata";
      el.load();
    }
  }, []);

  if (!movie) return null;
  // 青山龍星の動画がまだない問題では、選んだ声にかかわらず四国めたんを出す
  const voice = wanted === "ryusei" && movie.ryusei ? "ryusei" : "metan";
  const file = voice === "ryusei" && movie.ryusei ? movie.ryusei : movie;
  const Heading = `h${headingLevel}` as const;
  const title = `動画で解説（約${movieMinutes(file.seconds)}分）`;

  /** 声を変える。話す速さがちがい、同じ秒数では場面がずれるので、全体に対する割合で場所を合わせる */
  const switchTo = (next: LessonVoice) => {
    const v = video.current;
    resume.current = v && v.currentTime > 0 && !v.ended ? { at: v.currentTime / file.seconds, play: !v.paused } : null;
    save(next);
  };
  /** 新しい動画の長さが分かったとき（ここまで来ないと、途中から始められない） */
  const onLoadedMetadata = (e: SyntheticEvent<HTMLVideoElement>) => {
    const r = resume.current;
    resume.current = null;
    if (!r) return;
    e.currentTarget.currentTime = r.at * e.currentTarget.duration;
    // 自動の再生は、ブラウザに止められることがある。そのときは、本人が再生ボタンを押せばよい
    if (r.play) e.currentTarget.play().catch(() => {});
  };
  return (
    <div data-testid="lesson-movie">
      <Heading className={headingClassName}>{title}</Heading>
      {movie.ryusei && (
        <div role="group" aria-label="動画の声" className="mt-2 flex items-center gap-2 text-sm">
          <span className="text-sub">声</span>
          {LESSON_VOICES.map((v) => (
            // aria-pressed ＝「押されている（選ばれている）」ことを、読み上げソフトにも伝える指定
            <button
              key={v.id}
              type="button"
              aria-pressed={v.id === voice}
              aria-label={v.name}
              onClick={() => v.id !== voice && switchTo(v.id)}
              className={`min-h-11 min-w-20 rounded-md border px-3 font-bold ${v.id === voice ? "border-navy bg-navy text-white" : "border-line bg-paper text-ink hover:bg-bg"}`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
      {/* key ＝ 動画が変わったら、前の動画の再生の状態を引きつがず、新しい <video> に作り直すための目印 */}
      <video
        key={file.src}
        ref={setVideo}
        src={file.src}
        controls
        preload="none"
        playsInline
        aria-label={title}
        onLoadedMetadata={onLoadedMetadata}
        className="mt-2 block aspect-square w-full max-w-md rounded-md bg-black"
      />
      {/* 音声ソフト VOICEVOX の利用規約で、使った声の名前を出すことになっている */}
      <p className="mt-1 text-xs text-sub">音声 VOICEVOX:{LESSON_VOICES.find((v) => v.id === voice)?.name}</p>
    </div>
  );
}
