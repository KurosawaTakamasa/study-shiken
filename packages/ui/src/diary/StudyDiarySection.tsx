"use client";
/*
  ================================================================
  StudyDiarySection：マイページの「学習日記」の欄（M15。docs/spec/03-features.md 11章）
  ================================================================
  その日の勉強を振り返って書く、自分だけの日記です（公開・共有はしません）。

  ■ すべての試験のサイトで共通（2026-12-14 開発者の依頼「基本情報のサイトの日記、他の試験にも作って。マイページの日記と全て連動するように」）
    この部品は packages/ui にあり、入口・基本情報・AWS AI・CLF・SAA・AIB・支援士・G検定のマイページで同じものを使います。
    日記（時間・気分・メモ）は1日1つで、同じ表（StudyDiary）に入るので、どのサイトで書いても、ほかのサイトにも同じものが出ます。
    サイトによって違うのは「その日に解いた数」の出し方だけです。
      exam を渡す（試験のサイト）   … その試験の数だけ（例：基本情報のサイトなら基本情報で解いた数）
      exam を渡さない（入口）       … 全部の試験の合計と、試験ごとの内わけ（名前は examLabel で受け取る）
    ゲストに出す「ログインして学習日記を書く」の行き先（loginHref）も、サイトごとに受け取れます。

  ■ だれに何を出すか（2026-11-21 開発者の決定：ログインした人だけがサーバーに保存する）
    ログイン中の人 … 選んだ日の日記（はじめは今日。DiaryDay）と、1か月分のカレンダー（DiaryCalendar）
    ゲスト         … 「ログインすると、学習日記を書けます」という案内だけ
  日記を読むのも書くのも、サーバー（API の getMyStudyDiary・saveStudyDiary）が、ログインの印（cookie）で
  「本人の分だけ」に限ります。画面でゲストに入力欄を出さないのは親切のためで、守りの本体はサーバー側です。

  ■ どこからデータを読むか
    1か月分ずつ fetchStudyDiary（同じフォルダの diary-api.ts）で読み、読んだ月は months に覚えておきます
    （前の月を見てから今月に戻ったとき、読み直さずにすむように）。
    日記は人ごとに違うので、"use cache"（だれが見ても同じデータを使い回すしくみ）は使いません。
    ブラウザで、本人のログイン情報を使って読みます（ある人の日記が別の人に出ることがないように）。

  ■ 結果画面の「日記に書く」から来たとき
    リンクは /mypage?diaryDate=2026-11-21#study-diary の形です。
    URL の diaryDate を読み、書ける日なら、その日とその月を選んだ状態で始めます（useRequestedDate）。
    #study-diary があれば、その月を読み終えたところで、この欄まで画面を動かします
    （読み終わる前に動かすと、上の欄が伸びて位置がずれるため）。
    useSearchParams（Next.js の、URL の ? のあとを読むフック）を使わないのは、ページを前もって作るとき
    <Suspense> で囲む必要が出るためです（node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md）。
    かわりに useSyncExternalStore で window.location を読みます。描画の中で直接読まない理由は useRequestedDate のコメント。

  ■ 日を切り替えるとき・開いたまま日付が変わったとき
    書きかけ（保存していない入力）があるのに、カレンダーでほかの日を押したときは、消えてもよいかを確かめます。
    開いたまま日付が変わったときは、画面に戻ってきたときに「今日」と月のデータを新しくします。

  "use client" にしているのは、ログイン状態を見ることと、選んだ日・月を useState で持つためです。
*/

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { jstDate } from "../../../../apps/fe/shared/date";
import {
  diaryMonthLimits,
  isDiaryDateSelectable,
  type DiaryEntry,
  type StudyDiaryMonth,
} from "../../../../apps/fe/shared/study-diary";
import { DiaryCalendar } from "./DiaryCalendar";
import type { ExamLabelFn } from "./DiaryAutoRecord";
import { DiaryDay } from "./DiaryDay";
import { Button } from "../Button";
import { Card } from "../Card";
import { fetchStudyDiary } from "./diary-api";
import { useAuthStatus } from "../api/use-auth-status";
import { useMounted } from "./use-mounted";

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
        <h2 id={HEADING_ID} className="section-title mb-3">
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

/*
  URL の「?」のあと（例："?diaryDate=2026-11-20"）を、useSyncExternalStore で読むための3つの関数。
  URL が変わったことを知らせるしくみ（subscribe）は使わないので、何もしない関数にしています
  （この欄の中で URL を書き換えることはなく、ほかのページへ移るときは部品ごと作り直されるため）。
*/
const subscribeNothing = () => () => {};
const readSearch = () => window.location.search;
const readSearchOnServer = () => "";

/**
 * URL で指定された日（結果画面の「日記に書く」の ?diaryDate=…）を読む。書けない日なら null。
 *
 * ■ なぜ描画の中で window.location を直接読まないのか
 *   結果画面から Next.js の <Link> で移ってきたとき、ブラウザの URL（history.pushState）が書き換わるのは、
 *   新しいページを描いたあと（React が画面に反映する段階）です（Next.js 16 の app-router.js の HistoryUpdater）。
 *   この部品は、その移動と同じ描画で作られることがあるので、描画の中で window.location を読むと、
 *   まだ前のページ（/result/…）の URL が返り、diaryDate を見落として「今日」が開いてしまいます。
 *   useSyncExternalStore（React の外にある値を読むフック）は、画面に反映したあとにもう一度値を読み直し、
 *   変わっていれば描き直してくれるので、URL が書き換わったあとの diaryDate を受け取れます。
 *   3つめの関数（readSearchOnServer）は、サーバーとハイドレーションのときに使う値です。
 *
 * @param now 今の時刻（書ける日かを決めるのに使う）
 * @returns 書ける日なら "YYYY-MM-DD"。指定がない・書けない日（形がちがう・先の日・365日より前）なら null
 */
function useRequestedDate(now: Date): string | null {
  const search = useSyncExternalStore(subscribeNothing, readSearch, readSearchOnServer);
  const requested = new URLSearchParams(search).get("diaryDate");
  return requested && isDiaryDateSelectable(requested, now) ? requested : null;
}

/** ほかの日に切り替える前に、書きかけが消えることを確かめる文 */
const CONFIRM_DISCARD = "保存していない書きかけがあります。ほかの日に切り替えると、書きかけは消えます。切り替えますか？";

/** 学習日記の欄が受け取る値 */
export type StudyDiarySectionProps = {
  /**
   * 試験の ID（例 "fe"・"aif"・"gk"）。渡すと、その日に解いた数をその試験の分だけにします（試験のサイト）。
   * 渡さないと、全部の試験の合計と、試験ごとの内わけを出します（入口）。
   */
  exam?: string;
  /** 試験ごとの内わけに出す、試験の短い名前を返す関数（入口で使う。渡さなければ ID のまま） */
  examLabel?: ExamLabelFn;
  /** ゲストに出す「ログインして学習日記を書く」の行き先。ログインのあと、このサイトのマイページに戻す */
  loginHref?: string;
};

/**
 * 学習日記の欄。各サイトのマイページに置きます。
 * ログイン状態によって、案内か日記を出し分けます。
 *
 * @param props.exam 試験の ID（試験のサイト）。入口では渡さない
 * @param props.examLabel 試験の短い名前を返す関数（入口）
 * @param props.loginHref ゲスト向けのログインの行き先（はじめの値は "/login?next=/mypage"）
 */
export function StudyDiarySection({ exam, examLabel, loginHref = "/login?next=/mypage" }: StudyDiarySectionProps) {
  // ログイン状態は、ブラウザで表示が始まってから読む（StudyStreak.tsx と同じ書き方。ハイドレーションの食い違いを避けるため）
  const mounted = useMounted();
  const rawStatus = useAuthStatus();
  const authStatus = mounted ? rawStatus : "configuring";

  if (authStatus === "configuring") return null;

  if (authStatus === "unauthenticated") {
    return (
      <DiaryCard>
        {/*
          すぐ上の「ログインすると、成績を振り返れます」の案内にも、同じ行き先の「ログイン・新規登録」のボタンがあります。
          同じ名前のボタンが2つ続くと読みにくく、読み上げソフトでも同じ名前のリンクが2回聞こえるので、
          ここはボタンにせず、文の中のリンク（名前は「ログインして学習日記を書く」）にしています。
        */}
        <div data-testid="study-diary-login">
          <p className="text-sm">
            ログインすると、学習日記を書けます（登録は無料）。勉強した時間や手ごたえ、メモを1日ずつ残して、
            その日に解いた問題の数・正答率といっしょに振り返れます。日記は自分だけが見られます。
            <Link href={loginHref} className="ml-1 text-navy underline">
              ログインして学習日記を書く
            </Link>
          </p>
        </div>
      </DiaryCard>
    );
  }

  return (
    <DiaryCard>
      <SignedInDiary exam={exam} examLabel={examLabel} />
    </DiaryCard>
  );
}

/**
 * ログイン中の人の日記（選んだ日の日記とカレンダー）。
 * ログインしたことが分かってから作られる（ブラウザでだけ作られる）ので、useState のはじめの値で時刻を読んでかまいません。
 *
 * @param props.exam 試験の ID（その試験の数だけにする）。入口では undefined
 * @param props.examLabel 試験の短い名前を返す関数（入口の内わけ）
 */
function SignedInDiary({ exam, examLabel }: { exam?: string; examLabel?: ExamLabelFn }) {
  /*
    useState に関数を渡すと、その関数は最初の1回だけ呼ばれ、戻り値がはじめの値になります。
    今の時刻は、この欄を開いたときの値を使います。開いたまま日付が変わったときは、
    下の「日付が変わったかを確かめる」処理で、画面に戻ってきたときに新しくします。
  */
  const [now, setNow] = useState(currentTime);
  const today = jstDate(now);
  const limits = diaryMonthLimits(now);

  /*
    選んでいる日と、カレンダーに出している月。
    利用者が選ぶまでは null にしておき、そのあいだは「URL の diaryDate（なければ今日）」を使います。
    はじめの値を useState に入れてしまわないのは、URL を読めるのが描いたあとになる場合があるためです（useRequestedDate）。
  */
  const requestedDate = useRequestedDate(now);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [pickedMonth, setPickedMonth] = useState<string | null>(null);
  const selectedDate = pickedDate ?? requestedDate ?? today;
  const viewMonth = pickedMonth ?? selectedDate.slice(0, 7);
  const selectedMonth = selectedDate.slice(0, 7);

  // カレンダーで日を選んだあとか（そのときだけ、日記の欄の見出しへフォーカスを移す。DiaryDay）
  const [focusDay, setFocusDay] = useState(false);

  /*
    入力欄に、保存していない書きかけがあるか。画面には出さない値なので、useRef に入れておきます
    （useState にすると、1文字書くたびにこの欄全体を描き直すことになるため）。
    useCallback ＝ 関数を「中身が同じなら同じもの」として覚えておくフック。DiaryEditor の useEffect が、
    描き直すたびに動き直さないようにするために使います。
  */
  const dirty = useRef(false);
  const setDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);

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
      // exam があれば、その試験の数だけにしぼって受け取る（しぼるのは diary-api.ts の1か所だけ）
      fetchStudyDiary(month, exam)
        .then((data) => setMonths((prev) => ({ ...prev, [month]: data })))
        .catch((e: unknown) => setErrors((prev) => ({ ...prev, [month]: (e as Error)?.message ?? "" })))
        .finally(() => loading.current.delete(month));
    }
  }, [selectedMonth, viewMonth, months, errors, exam]);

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

  /*
    開いたまま日付が変わったかを確かめる（例：夜にマイページを開いたまま、翌朝に戻ってきた）。
    visibilitychange ＝ タブが表に出た・裏に回ったときに起きるイベント。focus ＝ ウィンドウに戻ってきたときのイベント。
    日付が変わっていたら、今の時刻を新しくし、読んだ月のデータを捨てて読み直します
    （「今日の日記を書く」が昨日のままになったり、連続学習日数と食いちがって見えたりしないように）。
    書きかけがあるときは、入力欄が消えないように何もせず、次に戻ってきたときにもう一度確かめます。
  */
  useEffect(() => {
    function refreshIfDateChanged() {
      if (document.visibilityState === "hidden" || dirty.current) return;
      const latest = currentTime();
      if (jstDate(latest) === today) return;
      setNow(latest);
      setFocusDay(false);
      setMonths({});
      setErrors({});
      // 今日を選んでいたなら、新しい今日を選び直す（選び直した日は、URL の指定より先に使われる）
      if (selectedDate === today) {
        setPickedDate(jstDate(latest));
        setPickedMonth(null);
      }
    }
    document.addEventListener("visibilitychange", refreshIfDateChanged);
    window.addEventListener("focus", refreshIfDateChanged);
    // 部品が消えるときに、登録したイベントを外す（外さないと、消えたあとも呼ばれ続けるため）
    return () => {
      document.removeEventListener("visibilitychange", refreshIfDateChanged);
      window.removeEventListener("focus", refreshIfDateChanged);
    };
  }, [today, selectedDate]);

  /**
   * カレンダーで日を押したとき。
   * 書きかけがあれば、消えてもよいかを確かめます（日を切り替えると、日記の欄を作り直すため）。
   */
  function selectDate(date: string) {
    if (date === selectedDate) return;
    if (dirty.current && !window.confirm(CONFIRM_DISCARD)) return;
    dirty.current = false;
    setPickedDate(date);
    // カレンダーは今見ている月のまま（押した日は、いつも今見ている月の中にある）
    setPickedMonth(viewMonth);
    setFocusDay(true);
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
          onDirtyChange={setDirty}
          focusHeadingOnMount={focusDay}
          examLabel={examLabel}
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
          onMonthChange={setPickedMonth}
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
