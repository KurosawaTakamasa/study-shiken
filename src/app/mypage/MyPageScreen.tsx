"use client";
/*
  ================================================================
  MyPageScreen：マイページの中身（ログイン状態と成績によって表示が変わる部分）
  ================================================================
  上から次の順に並べます（docs/spec/03-features.md 4-2）。
    1) 受験日（ExamCountdown）              … ゲストも使える（ゲストはブラウザの localStorage に保存）
    2) プランの状態                         … 有料会員：更新日・期限と「プランの管理」／無料会員：料金プランへの案内
    3) 受験の履歴（AttemptHistory）          … 無料会員は直近1回だけ
    4) 模擬試験の得点の推移（ScoreTrendChart）… 有料会員だけ
    5) 分野別・難易度別の正答率（WeaknessTable）… 有料会員だけ
    6) 間違えた問題（WrongList）             … 有料会員だけ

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

import { isPremium } from "../../../shared/entitlement";
import type { MyStats } from "../../../shared/types/mypage";
import { AttemptHistory } from "@/components/mypage/AttemptHistory";
import { ExamCountdown } from "@/components/mypage/ExamCountdown";
import { ScoreTrendChart } from "@/components/mypage/ScoreTrendChart";
import { WeaknessTable } from "@/components/mypage/WeaknessTable";
import { WrongList } from "@/components/mypage/WrongList";
import { createPortal, fetchMyEntitlement, fetchMyStats, type MyEntitlement } from "@/lib/api";
import { useMounted } from "@/lib/use-mounted";

/** 日時を「2026年12月10日」の形にする（PricingScreen と同じ書き方） */
function dateLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" });
}

/**
 * 見出しつきのまとまり（セクション）。
 * aria-labelledby ＝ 「このまとまりの名前は、この id の要素（見出し）です」と読み上げソフトに伝える属性。
 * これで、読み上げソフトの利用者も、セクションごとに移動しやすくなります。
 *
 * @param id 見出しの id（ページの中で重ならない名前）
 * @param title 見出しの文字
 * @param children 中身
 */
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mb-8">
      <h2 id={id} className="mb-3 text-lg font-bold text-navy">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * 有料会員向けの場所に出す、鍵マークと案内。
 *
 * @param text 何が見られるようになるかの説明
 */
function Locked({ text }: { text: string }) {
  return (
    <div className="rounded-md border border-line bg-paper p-4 text-sm">
      <p className="mb-2">🔒 {text}</p>
      <Link href="/pricing" className="text-navy underline">
        料金プランを見る
      </Link>
    </div>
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

  const now = new Date();
  // 月額プランが有効か（3か月パックの期限は除いて判定する。表示用）
  const subscriptionActive = !!ent && isPremium({ ...ent, passExpiresAt: null }, now);
  const passActive = !!ent?.passExpiresAt && Date.parse(ent.passExpiresAt) > now.getTime();

  return (
    <div className="rounded-md border border-line bg-paper p-4" data-testid="mypage-plan">
      {premium ? (
        <>
          <p className="mb-2 font-bold">◯ 有料会員です</p>
          {subscriptionActive && ent?.currentPeriodEnd && (
            <p>
              月額プラン：
              {ent.cancelAtPeriodEnd
                ? `解約の手続き済みです。${dateLabel(ent.currentPeriodEnd)}まで使えます。`
                : `次の更新日は ${dateLabel(ent.currentPeriodEnd)} です。`}
            </p>
          )}
          {passActive && ent?.passExpiresAt && <p>3か月パック：{dateLabel(ent.passExpiresAt)}まで使えます。</p>}
        </>
      ) : (
        <>
          <p className="mb-2">今は無料会員です。</p>
          <p className="mb-3 text-sm text-sub">有料会員になると、全履歴・得点の推移・苦手分野・解き直しが使えます。</p>
          <Link
            href="/pricing"
            className="inline-block rounded bg-navy px-4 py-2 font-bold text-white hover:bg-navy2"
          >
            料金プランを見る
          </Link>
        </>
      )}

      {/* 一度でも購入したことがある人（Stripe の Customer がある人）には、無料会員に戻っていても、領収書などを見られるように出す */}
      {ent?.stripeCustomerId && (
        <p className="mt-3 text-sm">
          解約・カードの変更・領収書：
          <button type="button" onClick={() => void manage()} disabled={busy} className="text-navy underline disabled:opacity-50">
            プランの管理（Stripe の画面が開きます）
          </button>
        </p>
      )}
      {error && (
        <p className="mt-2 text-sm text-ng" role="alert">
          {error}
        </p>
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
  const countdown = (
    <div className="mb-8">
      <ExamCountdown variant="card" />
    </div>
  );

  if (authStatus === "configuring") return <p className="text-sub">読み込んでいます…</p>;

  if (authStatus === "unauthenticated") {
    return (
      <div>
        {countdown}
        <div className="rounded-md border border-line bg-paper p-4" data-testid="mypage-login">
          <p className="mb-3">ログインすると、成績や間違えた問題を振り返れます。</p>
          <Link href="/login?next=/mypage" className="inline-block rounded bg-navy px-4 py-2 font-bold text-white">
            ログイン・新規登録
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {countdown}

      <Section id="mypage-plan" title="プランの状態">
        {stats === undefined || ent === undefined ? (
          <p className="text-sub">読み込んでいます…</p>
        ) : (
          // 成績が読めなかったときも、権利の状態から「プランの管理」には行けるようにする
          <PlanStatus premium={stats?.premium ?? false} ent={ent} />
        )}
      </Section>

      {stats === undefined && <p className="text-sub">成績を読み込んでいます…</p>}

      {stats === null && (
        <p className="text-sm text-ng" role="alert">
          成績を読み込めませんでした。時間をおいて、もう一度開いてください。{error && `（${error}）`}
        </p>
      )}

      {stats && (
        <>
          <Section id="mypage-history" title="受験の履歴">
            <AttemptHistory attempts={stats.attempts} />
            {!stats.premium && (
              <p className="mt-2 text-sm text-sub">
                🔒 無料会員は、直近1回の結果だけを表示しています。有料会員になると、全履歴を振り返れます。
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
    </div>
  );
}
