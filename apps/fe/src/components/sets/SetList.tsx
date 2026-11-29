"use client";
/*
  ================================================================
  SetList：セット一覧（模擬試験・練習で共通）
  ================================================================
  セット名・問題数・標準の試験時間・前回の得点を、カードの形で並べます
  （docs/spec/03-features.md 3章、見た目は docs/design/guidelines.md）。

  "use client" にしているのは、「前回の得点」がログイン状態やブラウザの保存場所によって変わり、
  ブラウザで読む必要があるためです（useLastResults）。セットの情報そのものは、
  ページ（サーバー側）が sets.json から読んで、props で渡します。

  2026-11-16 に有料プランをやめ、すべてのセットを無料にしました。ただし、ログインしなくても解けるのは
  模擬試験の第1〜3回と練習の第1〜5回だけです（shared/guest-access.ts）。
  ログインしていない人には、それより後の回のカードに「ログインが必要（無料）」の印を出します。
  ログインしている人は、どの回も解けるので、印は出しません。

  ■ 次に解く回を目立たせる（2026-11-27 の使いやすさの改善 B）
    まだ解いていない最初の回（shared/next-set.ts の firstUntakenSet）のカードを太い枠にし、「▶ 次に解く回」の印を付けます。
    1回でも解いたことがある人には、一覧の上に、その回へ直接行くボタンも出します。
    スマホ幅では1枚のカードが高く、第5回のカードは画面を何回もスクロールした先にあるためです。
    （まだ1回も解いていない人の「次に解く回」は第1回で、一覧のいちばん上にあるので、ボタンは出さない）
    前回の結果を読み終わるまでは、どの回も目立たせません（あとから印が移って、ちらつかないように）。
*/

import Link from "next/link";

import { LinkButton } from "@/components/ui/Button";

import type { LastResult } from "@/lib/guest-storage";
import { useAuthStatus } from "@/lib/use-auth-status";
import { useLastResults } from "@/lib/use-last-results";
import { useMounted } from "@/lib/use-mounted";

import { SCORING_RULES } from "../../../shared/grading";
import { firstUntakenSet } from "../../../shared/next-set";

/** 一覧に出すセットの情報（画面に渡すのは表示に使う項目だけ） */
export type SetListItem = {
  id: string;
  title: string;
  questionCount: number;
  minutes: number | null;
  guestOk: boolean; // ログインしなくても解ける回か（shared/guest-access.ts の isGuestSet。ページ側で決めて渡す）
  /*
    この回の分野と難易度の内訳を短い文にしたもの（例：「おもな分野は配列3問、…など。難易度は基礎6問・標準10問・応用4問。」）。
    ページ側（サーバー）で src/lib/set-summary.ts の setFeatureText を使って作って渡す（2026-11-21 の SEO の更新）。
    問題数だけで、テーマ名・本文は入れない（解く前に中身が分かってしまうため）。
  */
  feature: string;
};

/*
  合格ライン（600点）は、採点の決まり（shared/grading.ts の SCORING_RULES）から読みます。
  画面に 600 と直接書くと、採点の決まりを変えたときに、ここだけ古い数字のまま残ってしまうためです。
*/
const MOCK_RULE = SCORING_RULES.mock;
const PASS_LINE = MOCK_RULE.kind === "points" ? MOCK_RULE.passLine : null;

/**
 * 前回の結果を、一覧のカード向けの短い文字にする。
 * 模擬試験は点数（例：720点）、練習は正解数（例：3/5問 正解）、まだ解いていなければ「未受験」。
 *
 * @param r 前回の結果（なければ undefined）
 */
function shortResult(r: LastResult | undefined): string {
  if (!r) return "未受験";
  return r.score !== null
    ? `${r.score}点`
    : `${r.correctCount}/${r.total}問 正解`;
}

/**
 * 前回の得点が合格ラインに届いているか（模擬試験だけ。練習は点数がないので false）。
 *
 * @param r 前回の結果
 */
function reachedPassLine(r: LastResult | undefined): boolean {
  return !!r && r.score !== null && PASS_LINE !== null && r.score >= PASS_LINE;
}

/**
 * セット一覧。
 *
 * @param props.sets 並べるセット（第1回から）
 */
export function SetList({ sets }: { sets: SetListItem[] }) {
  const last = useLastResults(sets.map((s) => s.id));
  /*
    ログインしていないと分かったときだけ、印を出す。
    ログイン状態はブラウザで表示が始まってから読む（サーバーの HTML と食い違わないように。use-mounted.ts の説明）。
    確かめている途中は印を出さない（あとから出たり消えたりして、ちらつかないように）。
  */
  const mounted = useMounted();
  const authStatus = useAuthStatus();
  const isGuest = mounted && authStatus === "unauthenticated";

  // 次に解く回（前回の結果を読み終わってから決める）。takenIds は、一度でも解いた（前回の結果がある）回の ID
  const takenIds = sets.map((s) => s.id).filter((id) => last.bySetId[id]);
  const nextId = last.ready
    ? firstUntakenSet(
        sets.map((s) => s.id),
        takenIds,
      )
    : null;
  const next = sets.find((s) => s.id === nextId);

  return (
    <>
      {next && takenIds.length > 0 && (
        <p className="mb-4" data-testid="next-set-jump">
          <LinkButton
            href={`/sets/${next.id}`}
            size="lg"
            className="w-full sm:w-auto"
          >
            ▶ 次は{next.title}
          </LinkButton>
        </p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2" data-testid="set-list">
        {sets.map((s) => {
          const r = last.bySetId[s.id];
          const passed = last.ready && reachedPassLine(r);
          const isNext = s.id === nextId;
          return (
            <li key={s.id}>
              {/*
              カード全体を1つのリンク（<a>）にします。<div onClick> にしないのは、
              キーボード（Tab で移動・Enter で開く）や読み上げソフトで、ふつうのリンクとして使えるようにするためです。
              見た目は Card 部品と同じ枠にし、キーボードで選んだときは focus-visible の枠を出します。
            */}
              <Link
                href={`/sets/${s.id}`}
                /*
                次に解く回は、枠を太く紺色にする（border-2 border-navy）。ほかの回と同じ大きさに見えるよう、
                内側の余白を枠が太くなった分（1px）だけ減らす（p-4 → p-[15px]）。
              */
                className={`flex h-full min-h-11 flex-col gap-2 rounded-lg bg-paper shadow-sm transition-colors hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
                  isNext
                    ? "border-2 border-navy p-[15px] sm:p-[19px]"
                    : "border border-line p-4 sm:p-5"
                }`}
                data-set-id={s.id}
                data-next={isNext ? "true" : undefined}
              >
                {/* 色（枠）だけでなく、記号と文字でも「次に解く回」と伝える。リンクの中の文字なので、読み上げでも聞こえる */}
                {isNext && (
                  <span
                    className="self-start rounded-full bg-navy px-2 py-0.5 text-xs font-bold text-white"
                    data-testid="next-badge"
                  >
                    ▶ 次に解く回
                  </span>
                )}
                {/*
                  flex-wrap ＝ 回の名前と「ログインが必要」の印が1行に入りきらないときは、印を下の行に送る
                  （スマホで文字を大きくしていると、印に押されて「模擬試／験」のように名前が折れていたため。2026-11-30）
                */}
                <span className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                  <span className="text-lg font-bold text-navy">{s.title}</span>
                  {/* 色だけでなく、記号と文字で伝える（色の見分けにくい人にも分かるように） */}
                  {isGuest && !s.guestOk && (
                    <span
                      className="shrink-0 rounded-full border border-line px-2 py-0.5 text-xs font-bold text-sub"
                      data-testid="login-badge"
                    >
                      🔑 ログインが必要（無料）
                    </span>
                  )}
                </span>

                <span className="text-sm text-sub">
                  {s.questionCount}問・
                  {s.minutes === null ? "時間制限なし" : `${s.minutes}分`}
                </span>

                {/* この回の内訳（どの回を解くかを選ぶ手がかり。回ごとに違う内容なので、一覧のページの中身にもなる） */}
                <span className="text-sm" data-testid="set-feature">
                  {s.feature}
                </span>

                <span className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-2 text-sm">
                  <span data-testid="last-score">
                    <span className="text-sub">前回：</span>
                    <span className="font-bold">
                      {last.ready ? shortResult(r) : "…"}
                    </span>
                  </span>
                  {passed && (
                    // 合格ラインに届いた印も、色だけでなく「◯」と文字で示す
                    <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-bold text-ok">
                      ◯ 合格ライン到達
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
