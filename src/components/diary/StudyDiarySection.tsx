"use client";
/*
  ================================================================
  StudyDiarySection：マイページの「学習日記」の欄（M15。docs/spec/03-features.md 11章）
  ================================================================
  その日の勉強を振り返って書く、自分だけの日記です（公開・共有はしません）。

  ■ だれに何を出すか（2026-11-21 開発者の決定：ログインした人だけがサーバーに保存する）
    ログイン中の人 … 選んだ日の日記（はじめは今日。DiaryDay）と、1か月分のカレンダー（DiaryCalendar）
    ゲスト         … 「ログインすると、学習日記を書けます」という案内だけ
  日記を読むのも書くのも、サーバー（Lambda getStudyDiary・saveStudyDiary）が、ログイン情報（sub）で
  「本人の分だけ」に限ります。画面でゲストに入力欄を出さないのは親切のためで、守りの本体はサーバー側です。

  ■ どこからデータを読むか
    1か月分ずつ fetchStudyDiary（src/lib/api.ts）で読み、読んだ月は months に覚えておきます
    （前の月を見てから今月に戻ったとき、読み直さずにすむように）。
    日記は人ごとに違うので、"use cache"（だれが見ても同じデータを使い回すしくみ）は使いません。
    ブラウザで、本人のログイン情報を使って読みます（ある人の日記が別の人に出ることがないように）。

  ■ 結果画面の「日記に書く」から来たとき
    リンクは /mypage?diaryDate=2026-11-21#study-diary の形です。
    はじめに URL の diaryDate を読み、書ける日なら、その日とその月を選んだ状態で始めます。
    #study-diary があれば、その月を読み終えたところで、この欄まで画面を動かします
    （読み終わる前に動かすと、上の欄が伸びて位置がずれるため）。
    useSearchParams（Next.js の、URL の ? のあとを読むフック）を使わないのは、ページを前もって作るとき
    <Suspense> で囲む必要が出るためです（node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md）。
    この部品はブラウザで表示が始まってから作られるので、window.location を直接読めば足ります。

  "use client" にしているのは、ログイン状態を見ることと、選んだ日・月を useState で持つためです。
*/

import { useEffect, useRef, useState, type ReactNode } from "react";

import { jstDate } from "../../../shared/date";
import {
  diaryMonthLimits,
  isDiaryDateSelectable,
  type DiaryEntry,
  type StudyDiaryMonth,
} from "../../../shared/study-diary";
import { DiaryCalendar } from "@/components/diary/DiaryCalendar";
import { DiaryDay } from "@/components/diary/DiaryDay";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { fetchStudyDiary } from "@/lib/api";
import { useAuthStatus } from "@/lib/use-auth-status";
import { useMounted } from "@/lib/use-mounted";

/** この欄の id。結果画面のリンクの「#study-diary」で、ここまで画面を動かすのに使う */
export const STUDY_DIARY_ANCHOR = "study-diary";

/** 見出しの id（aria-labelledby で、欄の名前として使う） */
const HEADING_ID = "study-diary-title";

/**
 * 欄の外側（白いカードと見出し「学習日記」）。ゲストにもログイン中の人にも、同じ形で出します。
 * id はカードの外の div に付けます（共通の部品 Card は data-・aria- の属性しか受け取らないため）。
 * scroll-mt-4 ＝ #study-diary で動かしたとき、カードの上に少しすき間を空ける。
 *
 * @param props.children 中身
 */
function DiaryCard({ children }: { children: ReactNode }) {
  return (
    <div id={STUDY_DIARY_ANCHOR} className="scroll-mt-4">
      <Card as="section" aria-labelledby={HEADING_ID} data-testid="study-diary">
        <h2 id={HEADING_ID} className="mb-3 text-lg font-bold text-navy">
          学習日記
        </h2>
        {children}
      </Card>
    </div>
  );
}

/**
 * 今の時刻。new Date() は呼ぶたびに結果が変わるので、部品の外の関数にしています（StudyStreak.tsx と同じ理由）。
 */
function currentTime(): Date {
  return new Date();
}

/**
 * はじめに選ぶ日を決める。URL に書ける日の diaryDate があればその日、なければ今日。
 * ブラウザで表示が始まってから作られる部品（SignedInDiary）の中だけで呼びます（サーバーには window がないため）。
 *
 * @param now 今の時刻
 * @returns 選ぶ日 "YYYY-MM-DD"
 */
function initialDate(now: Date): string {
  const requested = new URLSearchParams(window.location.search).get("diaryDate");
  // 書けない日（形がちがう・先の日・365日より前）なら、エラーにせず今日にする
  if (requested && isDiaryDateSelectable(requested, now)) return requested;
  return jstDate(now);
}

/**
 * 学習日記の欄。マイページ（MyPageScreen）に置きます。
 * ログイン状態によって、案内か日記を出し分けます。
 */
export function StudyDiarySection() {
  // ログイン状態は、ブラウザで表示が始まってから読む（StudyStreak.tsx と同じ書き方。ハイドレーションの食い違いを避けるため）
  const mounted = useMounted();
  const rawStatus = useAuthStatus();
  const authStatus = mounted ? rawStatus : "configuring";

  if (authStatus === "configuring") return null;

  if (authStatus === "unauthenticated") {
    return (
      <DiaryCard>
        <div data-testid="study-diary-login">
          <p className="mb-3 text-sm">
            ログインすると、学習日記を書けます（登録は無料）。勉強した時間や手ごたえ、メモを1日ずつ残して、
            その日に解いた問題の数・正答率といっしょに振り返れます。日記は自分だけが見られます。
          </p>
          <LinkButton href="/login?next=/mypage" variant="secondary">
            ログイン・新規登録
          </LinkButton>
        </div>
      </DiaryCard>
    );
  }

  return (
    <DiaryCard>
      <SignedInDiary />
    </DiaryCard>
  );
}

/**
 * ログイン中の人の日記（選んだ日の日記とカレンダー）。
 * ログインしたことが分かってから作られるので、useState のはじめの値で、時刻や URL を読んでかまいません。
 */
function SignedInDiary() {
  /*
    useState に関数を渡すと、その関数は最初の1回だけ呼ばれ、戻り値がはじめの値になります。
    今の時刻と今日は、この欄を開いたときの値を使い続けます（開いたまま日付が変わっても、急に表示が変わらないように）。
  */
  const [now] = useState(currentTime);
  const today = jstDate(now);
  const limits = diaryMonthLimits(now);

  // 選んでいる日と、カレンダーに出している月
  const [selectedDate, setSelectedDate] = useState(() => initialDate(now));
  const [viewMonth, setViewMonth] = useState(() => selectedDate.slice(0, 7));
  const selectedMonth = selectedDate.slice(0, 7);

  /*
    読んだ月のデータ（キーは "YYYY-MM"）と、読めなかった月のエラーの文。
    Record<string, X> ＝「文字のキーに X の値が対応する入れ物」という型です。
  */
  const [months, setMonths] = useState<Record<string, StudyDiaryMonth>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  /*
    useRef ＝ 描き直しても消えない「メモ帳」のような入れ物。値を変えても画面は描き直されません。
    読んでいる途中の月を覚えておき、同じ月を二重に読みに行かないようにします。
  */
  const loading = useRef(new Set<string>());

  /*
    選んでいる日の月と、カレンダーの月のうち、まだ読んでいない月を読む。
    useEffect ＝ 画面を描いたあとに動かす処理。[...] の値が変わるたびに、もう一度動きます。
  */
  useEffect(() => {
    for (const month of new Set([selectedMonth, viewMonth])) {
      if (month in months || month in errors || loading.current.has(month)) continue;
      loading.current.add(month);
      fetchStudyDiary(month)
        .then((data) => setMonths((prev) => ({ ...prev, [month]: data })))
        .catch((e: unknown) => setErrors((prev) => ({ ...prev, [month]: (e as Error)?.message ?? "" })))
        .finally(() => loading.current.delete(month));
    }
  }, [selectedMonth, viewMonth, months, errors]);

  /*
    結果画面の「日記に書く」（#study-diary 付き）から来たときは、選んだ日の月を読み終えたら、この欄まで動かす。
    1回だけ動かすよう、動かしたら scrolled に印を付ける。
  */
  const scrolled = useRef(false);
  const selectedLoaded = selectedMonth in months || selectedMonth in errors;
  useEffect(() => {
    if (scrolled.current || !selectedLoaded) return;
    scrolled.current = true;
    if (window.location.hash === `#${STUDY_DIARY_ANCHOR}`) {
      document.getElementById(STUDY_DIARY_ANCHOR)?.scrollIntoView({ block: "start" });
    }
  }, [selectedLoaded]);

  /** カレンダーで日を押したとき */
  function selectDate(date: string) {
    setSelectedDate(date);
  }

  /** 保存できたとき：覚えている月のデータの、その日の日記を書きかえる（読み直さずに、カレンダーの ✎ も変わる） */
  function handleSaved(date: string, saved: DiaryEntry | null) {
    const month = date.slice(0, 7);
    setMonths((prev) => {
      const current = prev[month];
      if (!current) return prev;
      // その日の分をいったん除き、保存したものがあれば足して、日付の順に並べ直す
      const others = current.entries.filter((e) => e.date !== date);
      const entries = saved ? [...others, saved].sort((a, b) => a.date.localeCompare(b.date)) : others;
      return { ...prev, [month]: { ...current, entries } };
    });
  }

  /** 読めなかった月を、もう一度読む（エラーを消すと、上の useEffect がもう一度読みに行く） */
  function retry(month: string) {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[month];
      return next;
    });
  }

  const selectedData = months[selectedMonth];
  const selectedError = errors[selectedMonth];
  const viewError = errors[viewMonth];

  return (
    <div className="space-y-5">
      <p className="text-sm text-sub">
        勉強した時間や手ごたえを、1日ずつ残せます。日記は自分だけが見られます。
      </p>

      {/* ---- 選んだ日の日記 ---- */}
      {selectedData ? (
        <DiaryDay
          // 日付が変わったら部品ごと作り直す（入力欄やお知らせが、前の日の分のまま残らないように）
          key={selectedDate}
          date={selectedDate}
          isToday={selectedDate === today}
          entry={selectedData.entries.find((e) => e.date === selectedDate) ?? null}
          daily={selectedData.daily.find((d) => d.date === selectedDate) ?? null}
          onSaved={handleSaved}
        />
      ) : selectedError !== undefined ? (
        <LoadError message={selectedError} onRetry={() => retry(selectedMonth)} />
      ) : (
        <p className="text-sm text-sub" role="status">
          日記を読み込んでいます…
        </p>
      )}

      {/* ---- カレンダー（日記の一覧） ---- */}
      <div>
        <h3 className="mb-2 font-bold text-navy">日記の一覧</h3>
        {viewError !== undefined && viewMonth !== selectedMonth && (
          <LoadError message={viewError} onRetry={() => retry(viewMonth)} />
        )}
        <DiaryCalendar
          month={viewMonth}
          data={months[viewMonth]}
          today={today}
          now={now}
          limits={limits}
          selectedDate={selectedDate}
          onSelect={selectDate}
          onMonthChange={setViewMonth}
        />
      </div>
    </div>
  );
}

/**
 * 読み込めなかったときのお知らせと、「もう一度読み込む」ボタン。
 *
 * @param props.message サーバーのメッセージ（なければ添えない）
 * @param props.onRetry もう一度読むときに呼ぶ
 */
function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mb-3 rounded-md border-2 border-ng bg-red-50 p-3 text-sm" role="alert">
      <p className="mb-2">
        <span aria-hidden="true">× </span>
        日記を読み込めませんでした。時間をおいて、もう一度お試しください。{message && `（${message}）`}
      </p>
      <Button variant="secondary" onClick={onRetry}>
        もう一度読み込む
      </Button>
    </div>
  );
}
