/*
  ================================================================
  LessonMovie：採点のあとに出す、動画解説の部品（すべての試験で共通。docs/spec/26-lesson-movies.md）
  ================================================================
  見出し「動画で解説（約2分）」・動画・声のクレジットを出します。動画のない問題では、何も出しません。
  渡す movie は、サーバーが採点したあとの応答にだけ入っている情報です（CLAUDE.md の「絶対に守るルール」1）。

  ■ 押すまで読み込まない
    preload="none" ＝「再生ボタンが押されるまで、動画のファイルを取りに行かない」という指定です。
    結果の画面には何十問もの解説が並ぶので、これがないと、見ない動画まで読み込んで通信量がふえてしまいます。

  ■ 大きさ
    動画は正方形（1080×1080）です。aspect-square で先に正方形の場所を取っておくと、動画を読み込んだときに
    下の文章がずれません。スマホでは画面の幅いっぱい、PC では 448px（max-w-md）までにします。

  ■ JavaScript を足さない
    再生・途中からの再生・全画面は、ブラウザがもともと持っている操作（controls）に任せます。
    状態（useState）も持たないので、この部品のための JavaScript はほとんどふえません。
    playsInline ＝ iPhone で、再生したときに勝手に全画面にしない指定です。
*/

import { movieMinutes, type LessonMovie as Movie } from "../../../apps/fe/shared/lesson-movie";

/** 見出しのふつうの見た目（解説の中の小見出しと同じ、左に紺の線） */
const HEADING_CLASS = "border-l-4 border-navy pl-2 text-sm font-bold text-navy";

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
  if (!movie) return null;
  const Heading = `h${headingLevel}` as const;
  const title = `動画で解説（約${movieMinutes(movie.seconds)}分）`;
  return (
    <div data-testid="lesson-movie">
      <Heading className={headingClassName}>{title}</Heading>
      {/* key ＝ 動画が変わったら、前の動画の再生の状態を引きつがず、新しい <video> に作り直すための目印 */}
      <video
        key={movie.src}
        src={movie.src}
        controls
        preload="none"
        playsInline
        aria-label={title}
        className="mt-2 block aspect-square w-full max-w-md rounded-md bg-black"
      />
      {/* 音声ソフト VOICEVOX の利用規約で、使った声の名前を出すことになっている */}
      <p className="mt-1 text-xs text-sub">音声 VOICEVOX:四国めたん</p>
    </div>
  );
}
