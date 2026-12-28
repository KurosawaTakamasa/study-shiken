/*
  動画解説の対応表の、画面のアプリ用の入口（サーバー専用。docs/spec/26-lesson-movies.md）。
  ゲストの採点（各アプリのサーバーアクション）は、API の Worker を通らず画面のアプリのサーバーで動くので、
  API と同じ関数・同じ対応表を、ここから使います。

  ■ "server-only"（セキュリティ）
    このファイルを、ブラウザ側の部品（"use client"）から読み込むと、ビルドがエラーで止まるようにする印です。
    対応表がブラウザ用の JavaScript に混ざると、解く前に動画（正解を説明している）を開けてしまうため、
    人の注意ではなくビルドで防ぎます。API（apps/api）は Next.js ではなくこの印を使えないので、元のファイルを直接読みます。
*/

import "server-only";

export { lessonMovieOf, withLessonMovie, withLessonMovies } from "../../../apps/api/src/lib/lesson-movies";
