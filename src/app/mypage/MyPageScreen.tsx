"use client";
/*
  ================================================================
  MyPageScreen：マイページの中身（ログイン状態と成績によって表示が変わる部分）
  ================================================================
  上から次の順に並べます（docs/spec/03-features.md 4-2）。
    0) あいさつと、主な数字の概要（Overview）… M5 で追加。ひと目で今の様子が分かるように
    1) 受験日（ExamCountdown）              … ゲストも使える（ゲストはブラウザの localStorage に保存）
    2) プランの状態                         … 有料会員：更新日・期限と「プランの管理」／無料会員：料金プランへの案内
    3) 受験の履歴（AttemptHistory）          … 無料会員は直近1回だけ
    4) 模擬試験の得点の推移（ScoreTrendChart）… 有料会員だけ
    5) 分野別・難易度別の正答率（WeaknessTable）… 有料会員だけ
    6) 間違えた問題（WrongList）             … 有料会員だけ
    7) 退会                                 … M6 で追加。一番下に小さな文字のリンクで置く（/mypage/delete へ）

  ゲスト（ログインしていない人）には、受験日と「ログインすると…」の案内だけを出します。

  セキュリティ：
    有料会員かどうか（MyStats.premium）は、サーバー（Lambda getMyStats）が確かめた値です。
    無料会員には、Lambda が最初から直近1回の受験だけを返し、推移・正答率・間違えた問題は空で返します。
    この画面で🔒を出すのは「見た目の案内」のためで、データを隠しているのはサーバーです
    （画面の表示だけで隠すと、開発者ツールで中身を見られてしまうため）。

  "use client" にしているのは、ログイン状態をブラウザ側で読み、本人のログイン情報で成績を読むためです。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { planStatus } from "../../../shared/entitlement";
import { SCORING_RULES } from "../../../shared/grading";
import type { MyStats } from "../../../shared/types/mypage";
import { AttemptHistory, formatScore } from "@/components/mypage/AttemptHistory";
import { ExamCountdown } from "@/components/mypage/ExamCountdown";
import { ScoreTrendChart } from "@/components/mypage/ScoreTrendChart";
import { WeaknessTable } from "@/components/mypage/WeaknessTable";
import { WrongList } from "@/components/mypage/WrongList";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { createPortal, fetchMyEntitlement, fetchMyStats, type MyEntitlement } from "@/lib/api";
import { dateLabel } from "@/lib/format";
import { useMounted } from "@/lib/use-mounted";

/**
 * 見出しつきのまとまり（セクション）。白いカード（Card）の中に、見出し（h2）と中身を入れます。
 * aria-labelledby ＝ 「このまとまりの名前は、この id の要素（見出し）です」と読み上げソフトに伝える属性。
 * これで、読み上げソフトの利用者も、セクションごとに移動しやすくなります。
 *
 * @param id 見出しの id（ページの中で重ならない名前）
 * @param title 見出しの文字
 * @param children 中身
 */
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card as="section" aria-labelledby={id}>
      <h2 id={id} className="mb-3 text-lg font-bold text-navy">
        {title}
      </h2>
      {children}
    </Card>
  );
}

/**
 * 有料会員向けの場所に出す、鍵マークと案内（お知らせの枠 Notice を使う）。
 * 「🔒」の記号と「有料会員向け」という文字の両方で伝えます（色だけで意味を伝えないため）。
 *
 * @param text 何が見られるようになるかの説明
 */
function Locked({ text }: { text: string }) {
  return (
    // Notice の title を使うと「ℹ︎」の記号が🔒と並んでしまうので、見出しの行は自分で書く
    <Notice kind="info">
      <p className="mb-1 font-bold">🔒 有料会員向けの機能です</p>
      <p className="mb-3 text-sm">{text}</p>
      <LinkButton href="/pricing" variant="secondary">
        料金プランを見る
      </LinkButton>
    </Notice>
  );
}

/**
 * 概要の数字1つ分（「受験の回数　3回」など）。
 * <dt>・<dd> は「用語と、その説明」の組を表す HTML の要素で、読み上げソフトにも組として伝わります。
 * スマホ幅では「名前 …… 数字」の1行に、広い画面では「名前の下に大きな数字」にします。
 *
 * @param label 何の数字か
 * @param value 数字（単位つき）
 * @param note 数字の下に添える補足（なければ出さない）
 */
function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-md bg-bg px-4 py-3 sm:block">
      <dt className="shrink-0 text-sm text-sub">{label}</dt>
      <dd className="min-w-0 text-right sm:mt-1 sm:text-left">
        <span className="text-2xl font-bold break-words text-navy tabular-nums">{value}</span>
        {note && <span className="block text-xs break-words text-sub">{note}</span>}
      </dd>
    </div>
  );
}

/*
  模擬試験の合格ライン（600点）。数字を直接書かず、採点のルール（shared/grading.ts）から読みます。
  配点を変えたときに、ここだけ古い値のまま、ということが起きないようにするためです。
*/
const MOCK_RULE = SCORING_RULES.mock;
const PASS_LINE = MOCK_RULE.kind === "points" ? MOCK_RULE.passLine : 600;

/**
 * 画面の一番上の、あいさつと主な数字の概要。
 *
 * 有料会員：受験の回数・模擬試験の最高点・解いた問題の数（のべ）
 * 無料会員：サーバーが直近1回の受験だけを返すため、全体の回数などは正しく数えられません。
 *           そこで「最新の結果」だけを出します（間違った数字を見せないため）。
 *
 * @param stats サーバー（Lambda getMyStats）から受け取った成績
 */
function Overview({ stats }: { stats: MyStats }) {
  const latest = stats.attempts[0];
  // 模擬試験の最高点。記録がなければ null（Math.max に空の配列を渡すと -Infinity になるため、先に確かめる）
  const best = stats.mockTrend.length > 0 ? Math.max(...stats.mockTrend.map((p) => p.score)) : null;

  /** 最高点の下に添える文。合格ラインに届いたかを、色ではなく「◯」と文字で伝える */
  function bestNote(): string {
    if (best === null) return "まだ記録がありません";
    return best >= PASS_LINE ? `◯ 合格ライン（${PASS_LINE}点）以上` : `合格ラインは${PASS_LINE}点`;
  }

  return (
    <Card as="section" aria-labelledby="mypage-summary">
      <h2 id="mypage-summary" className="text-lg font-bold text-navy">
        こんにちは
      </h2>
      <p className="mt-1 mb-4 text-sm text-sub">
        {latest
          ? "これまでの成績の、主な数字です。今日も少しずつ進めよう。"
          : "まずは1回、問題を解いてみよう。結果がここに表示されます。"}
      </p>

      {stats.premium ? (
        <dl className="grid gap-2 sm:grid-cols-3 sm:gap-3">
          <Stat label="受験の回数" value={`${stats.attempts.length}回`} />
          <Stat label="模擬試験の最高点" value={best === null ? "—" : `${best}点`} note={bestNote()} />
          <Stat label="解いた問題の数" value={`${stats.answeredCount}問`} note="のべの数" />
        </dl>
      ) : (
        <dl className="grid gap-2">
          <Stat
            label="最新の結果"
            value={latest ? formatScore(latest) : "—"}
            note={latest ? latest.title : "まだ記録がありません"}
          />
        </dl>
      )}

      {!latest && (
        <div className="mt-4 flex flex-wrap gap-2">
          <LinkButton href="/mock">模擬試験を受ける</LinkButton>
          <LinkButton href="/practice" variant="secondary">
            練習する
          </LinkButton>
        </div>
      )}
    </Card>
  );
}

/**
 * プランの状態（有料会員：更新日・期限と「プランの管理」、無料会員：料金プランへの案内）。
 *
 * 「有料会員です」の判断には、サーバーが確かめた premium を使います。
 * 更新日・期限は、本人だけが読める Entitlement（fetchMyEntitlement）から表示のためだけに読みます。
 *
 * @param premium サーバーが確かめた「今、有料会員か」
 * @param ent 本人の権利の状態（まだ申し込んだことがなければ null）
 */
function PlanStatus({ premium, ent }: { premium: boolean; ent: MyEntitlement | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /*
    プランの管理（Stripe Customer Portal）へ移動する。
    Customer Portal ＝ 解約・カードの変更・領収書の確認ができる、Stripe（決済会社）が用意した画面です。
    その画面の URL は、本人用にサーバー（createPortalSession）が毎回作ります。
    async/await ＝ サーバーの返事を待ってから次の行に進む書き方です。
  */
  async function manage() {
    setBusy(true);
    setError("");
    try {
      window.location.href = await createPortal();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  /*
    月額プランと3か月パックが、それぞれ有効か・いつまでか（表示のためだけ。shared/entitlement.ts の planStatus）。
    退会の画面（DeleteAccountScreen）も、同じ関数で判定しています。
  */
  const plan = planStatus(ent, new Date());

  return (
    <div data-testid="mypage-plan">
      {premium ? (
        <>
          {/* 色だけでなく「◯」の記号と文字で、有料会員であることを伝える */}
          <p className="mb-2 font-bold text-ok">
            <span aria-hidden="true">◯ </span>有料会員です
          </p>
          {plan.subscriptionEnd && (
            <p>
              月額プラン：
              {ent?.cancelAtPeriodEnd
                ? `解約の手続き済みです。${dateLabel(plan.subscriptionEnd)}まで使えます。`
                : `次の更新日は ${dateLabel(plan.subscriptionEnd)} です。`}
            </p>
          )}
          {plan.passExpiresAt && <p>3か月パック：{dateLabel(plan.passExpiresAt)}まで使えます。</p>}
        </>
      ) : (
        <>
          <p className="mb-1 font-bold">今は無料会員です。</p>
          <p className="mb-3 text-sm text-sub">有料会員になると、全履歴・得点の推移・苦手分野・解き直しが使えます。</p>
          {/*
            secondary（控えめ）にする。無料会員のマイページでは、受験日の保存など目立つボタンがほかにもあり、
            紺色のボタンが並ぶと、どれを押せばよいか分かりにくくなるため（M5 で開発者と決定）
          */}
          <LinkButton href="/pricing" variant="secondary">
            料金プランを見る
          </LinkButton>
        </>
      )}

      {/* 一度でも購入したことがある人（Stripe の Customer がある人）には、無料会員に戻っていても、領収書などを見られるように出す */}
      {ent?.stripeCustomerId && (
        <div className="mt-4 border-t border-line pt-4">
          <p className="mb-2 text-sm text-sub">
            解約・カードの変更・領収書の確認は、Stripe（決済会社）の画面でできます。
          </p>
          <Button variant="secondary" onClick={() => void manage()} disabled={busy}>
            {busy ? "開いています…" : "プランの管理（Stripe の画面が開きます）"}
          </Button>
        </div>
      )}
      {error && (
        <Notice kind="error" className="mt-3">
          <p className="text-sm">{error}</p>
        </Notice>
      )}
    </div>
  );
}

/** マイページの中身 */
export function MyPageScreen() {
  const mounted = useMounted();
  /*
    useAuthenticator の引数（関数）には「どの値が変わったら描き直すか」を書きます。
    サーバーで HTML を作るときはログイン状態が分からないので、ブラウザで表示が始まるまでは
    "configuring"（確認中）として扱います（Header・PricingScreen と同じ書き方）。
  */
  const { authStatus: rawStatus } = useAuthenticator((ctx) => [ctx.authStatus]);
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";

  /*
    useState ＝ 部品の中で「変わる値」を覚えておくしくみ。値を変えると、画面が描き直されます。
    undefined は「読み込み中」、null は「読めなかった（エラー）」を表します。
  */
  const [stats, setStats] = useState<MyStats | null | undefined>(undefined);
  const [ent, setEnt] = useState<MyEntitlement | null | undefined>(undefined);
  const [error, setError] = useState("");

  /*
    ログインしていれば、成績と権利の状態を読む。
    useEffect ＝ 画面を表示したあとに動かす処理。[signedIn] が変わったときにも、もう一度動きます。
    cancelled は、読み込みの途中で画面を離れた（またはログアウトした）ときに、
    古い結果で画面を書き換えないための目印です。
  */
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchMyStats()
      .then((s) => {
        if (!cancelled) setStats(s);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setStats(null);
        setError((e as Error).message);
      });
    fetchMyEntitlement()
      .then((e) => {
        if (!cancelled) setEnt(e);
      })
      .catch(() => {
        // 権利の状態は「プランの管理」の表示に使うだけなので、読めなくても画面はそのまま出す
        if (!cancelled) setEnt(null);
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  /*
    1) 受験日は、ログイン状態にかかわらず出す（部品の中で、ゲストは localStorage、ログイン中はサーバーを読む）。
    variant="card" の ExamCountdown は、自分で section と見出し（h2「受験日」）を持っているので、
    ここでは Section で囲まない（囲むと「受験日」の見出しが二重になるため）。
  */
  const countdown = <ExamCountdown variant="card" />;

  if (authStatus === "configuring") return <p className="text-sub">読み込んでいます…</p>;

  if (authStatus === "unauthenticated") {
    return (
      // space-y-6 ＝ 中のまとまりどうしの間を、そろえて空ける（まとまりごとに mb を書かずに済む）
      <div className="space-y-6">
        {countdown}
        <Notice kind="info" title="ログインすると、成績を振り返れます" data-testid="mypage-login">
          <p className="mb-3 text-sm">
            受験の履歴や、得点の推移・間違えた問題などを、このマイページで確かめられます。登録は無料です。
          </p>
          <LinkButton href="/login?next=/mypage">ログイン・新規登録</LinkButton>
        </Notice>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 0) あいさつと概要。成績が届くまでは、読み込み中の文を出す */}
      {stats ? <Overview stats={stats} /> : stats === undefined && <p className="text-sub">成績を読み込んでいます…</p>}

      {stats === null && (
        <Notice kind="error" title="成績を読み込めませんでした">
          <p className="text-sm">
            時間をおいて、もう一度開いてください。{error && `（${error}）`}
          </p>
        </Notice>
      )}

      {countdown}

      <Section id="mypage-plan" title="プランの状態">
        {stats === undefined || ent === undefined ? (
          <p className="text-sub">読み込んでいます…</p>
        ) : (
          // 成績が読めなかったときも、権利の状態から「プランの管理」には行けるようにする
          <PlanStatus premium={stats?.premium ?? false} ent={ent} />
        )}
      </Section>

      {stats && (
        <>
          <Section id="mypage-history" title="受験の履歴">
            <AttemptHistory attempts={stats.attempts} />
            {!stats.premium && (
              <p className="mt-3 text-sm text-sub">
                <span aria-hidden="true">🔒 </span>
                無料会員は、直近1回の結果だけを表示しています。有料会員になると、全履歴を振り返れます。
                <Link href="/pricing" className="text-navy underline">
                  料金プランを見る
                </Link>
              </p>
            )}
          </Section>

          <Section id="mypage-trend" title="模擬試験の得点の推移">
            {stats.premium ? (
              <ScoreTrendChart points={stats.mockTrend} />
            ) : (
              <Locked text="有料会員になると、模擬試験の得点の推移をグラフで見られます。" />
            )}
          </Section>

          <Section id="mypage-weakness" title="分野別・難易度別の正答率">
            {stats.premium ? (
              <WeaknessTable bySubCategory={stats.bySubCategory} byDifficulty={stats.byDifficulty} />
            ) : (
              <Locked text="有料会員になると、分野別・難易度別の正答率から、苦手な分野が分かります。" />
            )}
          </Section>

          <Section id="mypage-wrong" title="間違えた問題">
            {stats.premium ? (
              <WrongList wrong={stats.wrong} />
            ) : (
              <Locked text="有料会員になると、間違えた問題の一覧を見て、解き直しができます。" />
            )}
          </Section>
        </>
      )}

      {/*
        7) 退会（M6）。間違えて押されないよう、カードにもボタンにもせず、一番下に小さな文字のリンクで置く。
        リンク先（/mypage/delete）で注意を読んでから、もう一度確かめて退会する流れにしている。
        成績が読めなかったときも退会はできるように、stats の中には入れない。
      */}
      <section aria-labelledby="mypage-delete" className="border-t border-line pt-6 text-sm">
        <h2 id="mypage-delete" className="mb-1 font-bold text-sub">
          退会
        </h2>
        <p className="mb-1 text-sub">アカウントと学習の記録を消して、退会できます。</p>
        <Link
          href="/mypage/delete"
          className="inline-flex min-h-11 items-center text-navy underline underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
        >
          退会の手続きへ
        </Link>
      </section>
    </div>
  );
}
