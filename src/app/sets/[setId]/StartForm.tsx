"use client";
/*
  ================================================================
  開始画面の下半分：試験時間の選択・前回の結果・開始／再開ボタン
  ================================================================
  "use client" ＝ この部品を「ブラウザで動く部品（クライアントコンポーネント）」にする印です。
  ログイン状態や localStorage（ブラウザの保存場所）を読み、ボタンを押したときに動くので、
  ブラウザで動かす必要があります。

  ■ 開始のしかた（M2 から）
    ログインしている人 … サーバーの startSession を呼んでセッションを作る。終了時刻もサーバーが決める。
                         途中の解答はサーバーに保存され、結果も記録される
    ゲスト             … 無料セットだけ解ける。セッションはブラウザ（localStorage）に保存し、結果は記録しない
    ゲストが有料セットを開いたとき … ログインを案内する（サーバーでも断るので、ボタンを隠すだけではない）
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { createSession, TIME_OPTIONS } from "../../../../shared/exam-session";
import { findInProgressSession, startUserSession } from "@/lib/api";
import { loadSession, saveSession } from "@/lib/guest-storage";
import { lastResultLabel, useLastResults } from "@/lib/use-last-results";
import { useMounted } from "@/lib/use-mounted";

/**
 * 試験時間の選択肢を作る。先頭は「標準」で、標準と同じ分数は重ねて出さない。
 *
 * @param defaultMinutes セットの標準の試験時間（分）。練習のように制限なしなら null
 * @returns 選択肢の一覧。value は <select> の値（文字列）、minutes は分数（null は制限なし）
 */
function timeChoices(defaultMinutes: number | null): { value: string; label: string; minutes: number | null }[] {
  return [
    {
      value: "standard",
      label: `標準（${defaultMinutes === null ? "制限なし" : `${defaultMinutes}分`}）`,
      minutes: defaultMinutes,
    },
    ...TIME_OPTIONS.filter((m) => m !== defaultMinutes).map((m) => ({
      value: m === null ? "none" : String(m),
      label: m === null ? "制限なし" : `${m}分`,
      minutes: m,
    })),
  ];
}

/**
 * ゲスト用の新しいセッションを、今の時刻で作る。
 *
 * セッションIDは、crypto.randomUUID()（ブラウザが用意している、推測されにくいランダムな ID を作る関数）で作ります。
 *
 * 部品の外に置いているのは、Date.now() や乱数のように「呼ぶたびに結果が変わる関数」を部品の中に書くと、
 * React のルール（部品は、同じ入力なら同じ表示を返す）の検査（lint）に引っかかるためです。
 * この関数はボタンを押したときにだけ呼ぶので、表示には影響しません。
 *
 * @param setId セットのID
 * @param questionCount 問題数
 * @param minutes 試験時間（分）。null なら制限なし
 */
function newGuestSession(setId: string, questionCount: number, minutes: number | null) {
  return createSession(crypto.randomUUID(), setId, questionCount, minutes, Date.now());
}

/**
 * 開始画面の操作部分。
 *
 * @param props.setId セットのID
 * @param props.defaultMinutes 標準の試験時間（分）。制限なしなら null
 * @param props.questionCount 問題数
 * @param props.isFree 無料のセットか
 */
export function StartForm({
  setId,
  defaultMinutes,
  questionCount,
  isFree,
}: {
  setId: string;
  defaultMinutes: number | null;
  questionCount: number;
  isFree: boolean;
}) {
  /*
    useRouter ＝ プログラムから画面を移動するためのフック。router.push("/…") で移動できる。
    useState ＝ 部品の中で「変わる値」を覚えておくフック。[今の値, 値を変える関数] の組を返す。
  */
  const router = useRouter();
  const choices = timeChoices(defaultMinutes);
  const [choice, setChoice] = useState("standard");
  const [busy, setBusy] = useState(false); //       開始の処理中（ボタンを2回押せないようにする）
  const [error, setError] = useState(""); //        サーバーに断られたときのメッセージ
  const [serverResumable, setServerResumable] = useState<string | null>(null); // ログイン中の人の、解答中のセッションID

  // localStorage とログイン状態は、ブラウザで表示が始まってから読む（use-mounted.ts の説明を参照）
  const mounted = useMounted();
  const { authStatus: rawStatus } = useAuthenticator((ctx) => [ctx.authStatus]);
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";
  const last = useLastResults([setId]); // 前回の結果（ゲストはこのブラウザ、ログイン中は DB から）
  const saved = mounted && !signedIn ? loadSession() : null;
  const guestResumable = saved && saved.setId === setId ? saved : null; // ゲストの、このセットの解答中のセッション

  // ログインしている人は、サーバーに「このセットの解答中のセッション」があるかを確かめる
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    findInProgressSession(setId)
      .then((s) => {
        if (!cancelled) setServerResumable(s?.id ?? null);
      })
      .catch(() => {
        // 確かめられなくても、新しく始めることはできるので、何もしない
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn, setId]);

  const resumeId = signedIn ? serverResumable : (guestResumable?.sessionId ?? null);
  const picked = choices.find((c) => c.value === choice);
  const minutes = picked ? picked.minutes : defaultMinutes;

  /** 開始ボタン */
  async function start() {
    if (resumeId && !window.confirm("このセットの途中の解答は使わずに、最初から始めますか？")) return;
    setError("");

    if (signedIn) {
      setBusy(true);
      try {
        const s = await startUserSession(setId, minutes);
        router.push(`/exam/${s.sessionId}`);
      } catch (e) {
        setError((e as Error).message);
        setBusy(false);
      }
      return;
    }

    // ゲスト：別のセットを解答中なら、上書きしてよいかを確かめる（保存できるセッションは1つだけのため）
    if (saved && saved.setId !== setId) {
      const ok = window.confirm("別のセットを解答中です。新しく始めると、そちらの途中の解答は消えます。始めますか？");
      if (!ok) return;
    }
    const s = newGuestSession(setId, questionCount, minutes);
    saveSession(s);
    router.push(`/exam/${s.sessionId}`);
  }

  // ゲストが有料セットを開いたとき：ログインを案内する
  if (authStatus === "unauthenticated" && !isFree) {
    return (
      <Notice kind="warning" title="🔒 このセットは有料会員向けです" data-testid="login-required">
        <p className="mb-3">ログインして、有料プランに登録すると解けます。</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <LinkButton href={`/login?next=/sets/${setId}`} size="lg">
            ログイン・新規登録
          </LinkButton>
          <LinkButton href="/pricing" variant="secondary" size="lg">
            料金プランを見る
          </LinkButton>
        </div>
      </Notice>
    );
  }

  // 準備中（ログイン状態の確認・localStorage の読み込み）・処理中は、ボタンを押せないようにする
  const disabled = !mounted || authStatus === "configuring" || busy;
  const lastResult = last.bySetId[setId];

  return (
    /*
      見出しを「試験時間〜」で始めないのは、section の名前（aria-labelledby）が「試験時間」の選択欄の
      ラベルと重なり、読み上げソフトやテスト（getByLabel("試験時間")）で区別しにくくなるためです。
    */
    <Card as="section" aria-labelledby="start-heading">
      <h2 id="start-heading" className="mb-4 text-lg font-bold text-navy">
        時間を選んで始める
      </h2>

      {resumeId && (
        <Notice kind="warning" title="このセットを解答中です" className="mb-5">
          <p className="mb-3">続きから再開できます（閉じていた間も、時間は進んでいます）。</p>
          {/* 解答中のときは「再開」がいちばん大事な操作なので primary にし、「最初から始める」は secondary にする */}
          <Button size="lg" onClick={() => router.push(`/exam/${resumeId}`)} className="w-full sm:w-auto">
            続きから再開する
          </Button>
        </Notice>
      )}

      {/* label の htmlFor と select の id を同じにすると、文字を押しても選択欄が選ばれ、読み上げでも結びつく */}
      <label htmlFor="time" className="mb-1 block font-bold">
        試験時間
      </label>
      <select
        id="time"
        value={choice}
        onChange={(e) => setChoice(e.target.value)}
        /*
          ブラウザの準備（ハイドレーション）が終わる前に選んだ値は、あとで画面が作り直されたときに
          消えてしまうことがあるので、準備が終わるまでは選べないようにする（開始ボタンと同じ扱い。M5）
        */
        disabled={!mounted}
        className="mb-5 min-h-11 w-full rounded-md border border-line bg-white px-3 py-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel sm:w-60"
      >
        {choices.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>

      <p className="mb-4" data-testid="last-result">
        <span className="text-sub">前回の結果：</span>
        {!last.ready ? (
          "読み込んでいます…"
        ) : lastResult ? (
          <>
            <span className="font-bold">{lastResultLabel(lastResult)}</span>
            <span className="text-sub">　{new Date(lastResult.date).toLocaleDateString("ja-JP")}</span>
          </>
        ) : (
          "未受験"
        )}
      </p>

      {!signedIn && (
        <p className="mb-4 text-sm text-sub">
          ログインしていないので、結果は記録されません。
          <Link href={`/login?next=/sets/${setId}`} className="text-navy underline">
            ログインすると記録できます
          </Link>
          。
        </p>
      )}

      {error && (
        <Notice kind="error" className="mb-4">
          <p>{error}</p>
          {/* 有料セットで「有料会員向けです」と断られたときは、料金プランへの案内も出す（判定はサーバー） */}
          {!isFree && error.includes("有料会員") && (
            <p className="mt-2">
              <Link href="/pricing" className="font-bold text-navy underline">
                料金プランを見る
              </Link>
            </p>
          )}
        </Notice>
      )}

      <Button
        size="lg"
        variant={resumeId ? "secondary" : "primary"}
        onClick={() => void start()}
        disabled={disabled}
        className="w-full sm:w-auto"
      >
        {busy ? "準備しています…" : resumeId ? "最初から始める" : "開始する"}
      </Button>
    </Card>
  );
}
