"use client";
/*
  ================================================================
  DeleteAccountScreen：退会の確認と実行（M6）
  ================================================================
  docs/spec/05-operations.md 5章。次の流れで退会します。

    1) 注意の3点を表示する（今のプランが分かれば、更新日・期限も添えて具体的に）
    2) 「上の内容を理解しました」にチェックを入れると、「退会する」ボタンが押せるようになる
    3) 「退会する」で、サーバー（Lambda deleteAccount）が Stripe の解約・データの削除・アカウントの削除を行う
    4) 成功したら、このブラウザに保存したこのアプリのデータを消し、ログアウトして /account-deleted へ移動する
    5) 失敗したら、エラーを表示する。サーバーは「もう一度実行すれば残りが消える」作りなので、もう一度押せる
       （エラーの文は deleteMyAccount が1つにまとめて返す。この画面では文を足さない）

  ■ なぜ「チェックを入れてからボタン」にするか
    退会は元に戻せない操作です。ボタン1つで実行できると、うっかり押したときに取り返しがつきません。
    注意を読んだことを、チェックで1回、ボタンでもう1回、と2段階で確かめます（開発者の決定）。

  ■ セキュリティ
    「だれを退会させるか」は、サーバーがログイン情報（トークン）から決めます。この画面からは ID などを送りません。
    チェックを入れないとボタンが押せないのは「うっかり」を防ぐためで、安全のしくみではありません
    （開発者ツールで外せても、消えるのは本人のデータだけなので問題ない）。

  "use client" にしているのは、ログイン状態と本人のプランを、ブラウザ側で読むためです。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import { signOut } from "aws-amplify/auth";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { planStatus } from "../../../../shared/entitlement";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { deleteMyAccount, fetchMyEntitlement, type MyEntitlement } from "@/lib/api";
import { dateLabel } from "@/lib/format";
import { clearAllAppStorage } from "@/lib/guest-storage";
import { useMounted } from "@/lib/use-mounted";

/**
 * 退会の手続きの進み具合。
 *   idle     … まだ押していない（または失敗して、もう一度押せる）
 *   deleting … サーバーで消している途中
 *   done     … 消し終わり、終了画面へ移動している途中
 */
type Phase = "idle" | "deleting" | "done";

/**
 * 注意の1項目（見出しの文と、今のプランに合わせた補足）。
 *
 * @param title 仕様で決まった注意の文
 * @param detail 本人のプランに合わせた補足（なければ出さない）
 */
function Caution({ title, detail }: { title: string; detail?: string }) {
  return (
    <li className="rounded-md bg-bg px-4 py-3">
      {/* 色だけで伝えないよう、「⚠︎」の記号を添える（記号は飾りなので読み上げない） */}
      <p className="font-bold">
        <span aria-hidden="true" className="mr-1 text-accent">
          ⚠︎
        </span>
        {title}
      </p>
      {detail && <p className="mt-1 text-sm text-sub">{detail}</p>}
    </li>
  );
}

/** 退会の確認と実行の画面（受け取る値はない） */
export function DeleteAccountScreen() {
  const router = useRouter();
  const mounted = useMounted();
  /*
    ログイン状態（Header・MyPageScreen と同じ書き方）。
    ブラウザで表示が始まるまでは "configuring"（確認中）として扱い、サーバーの HTML と食い違わないようにする。
  */
  const { authStatus: rawStatus } = useAuthenticator((ctx) => [ctx.authStatus]);
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";

  /*
    useState ＝ 部品の中で「変わる値」を覚えておくしくみ。値を変えると、画面が描き直されます。
    ent は undefined が「読み込み中」、null が「申し込んだことがない（または読めなかった）」。
  */
  const [ent, setEnt] = useState<MyEntitlement | null | undefined>(undefined);
  const [agreed, setAgreed] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  /*
    useRef ＝ 描き直しをまたいで値を覚えておく箱（値を変えても、画面は描き直されない）。
    ボタンをすばやく2回押すと、disabled が画面に反映される前に2回目が届くことがあるので、
    「今、処理中か」をここにも覚えて、2回目は何もしないようにします（二重送信の防止）。
  */
  const runningRef = useRef(false);

  /*
    本人のプランを読む（注意の文を具体的にするため。表示にだけ使う）。
    useEffect ＝ 画面を表示したあとに動かす処理。cancelled は、読み込みの途中で画面を離れたときに、
    古い結果で画面を書き換えないための目印です。
  */
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchMyEntitlement()
      .then((e) => {
        if (!cancelled) setEnt(e);
      })
      .catch(() => {
        // 読めなくても退会はできる。補足の文を出さないだけにする
        if (!cancelled) setEnt(null);
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  /*
    「退会する」を押したときの処理。
    async/await ＝ サーバーの返事を待ってから次の行に進む書き方です。
  */
  async function handleDelete() {
    if (runningRef.current || !agreed) return;
    runningRef.current = true;
    setPhase("deleting");
    setError("");
    try {
      await deleteMyAccount();
    } catch (e) {
      // 失敗したら、もう一度押せる状態に戻す（チェックはそのまま残す）
      setError((e as Error).message);
      setPhase("idle");
      runningRef.current = false;
      return;
    }

    /*
      ここまで来たら、サーバー側の退会は終わっています。
      先に phase を done にするのは、このあとログアウトしてログイン状態が「ゲスト」に変わったときに、
      「ログインしてください」の案内が一瞬出てしまわないようにするためです。
    */
    setPhase("done");
    // ブラウザに残ったこのアプリのデータ（解答中のセッション・受験日など）も消す
    clearAllAppStorage();
    try {
      /*
        ログアウトして、このブラウザに残っているログイン情報（トークン）を消す。
        アカウントはもうサーバーにないので、ここで失敗しても困らない（終了画面へは進む）。
      */
      await signOut();
    } catch {
      // 何もしない
    }
    /*
      replace ＝ 今の画面の履歴を、移動先で置き換える移動のしかた。
      push だと、ブラウザの「戻る」で、もう使えない退会の画面に戻れてしまうため、replace にします。
    */
    router.replace("/account-deleted");
  }

  if (phase === "done") {
    return (
      <p role="status" className="text-sub">
        退会の手続きが終わりました。画面を移動しています…
      </p>
    );
  }

  if (authStatus === "configuring") return <p className="text-sub">読み込んでいます…</p>;

  if (authStatus === "unauthenticated") {
    return (
      <Notice kind="info" title="ログインすると、退会の手続きができます">
        <p className="mb-3 text-sm">退会の手続きは、退会するアカウントでログインしてから行えます。</p>
        <LinkButton href="/login?next=/mypage/delete">ログイン</LinkButton>
      </Notice>
    );
  }

  /*
    今のプランに合わせた補足（表示のためだけ）。
    月額プラン・3か月パックが有効か、いつまでかは、マイページの「プランの状態」と同じ関数
    （shared/entitlement.ts の planStatus）で調べます。期限は、有効なときだけ入っています。
  */
  const plan = planStatus(ent, new Date());
  const subscriptionDetail = plan.subscriptionEnd
    ? `今の月額プラン（${dateLabel(plan.subscriptionEnd)}まで）は、退会と同時に解約され、その日を待たずに使えなくなります。`
    : undefined;
  const passDetail = plan.passExpiresAt
    ? `今の3か月パックは${dateLabel(plan.passExpiresAt)}まで使えますが、退会するとその時点で使えなくなります。`
    : undefined;

  const deleting = phase === "deleting";

  return (
    <div className="space-y-6">
      <Card as="section" aria-labelledby="delete-caution">
        <h2 id="delete-caution" className="mb-3 text-lg font-bold text-navy">
          退会の前に、確かめておきたいこと
        </h2>
        <ul className="space-y-2">
          <Caution title="月額プランは解約されます" detail={subscriptionDetail} />
          <Caution title="3か月パックの残り期間は失われ、返金はありません" detail={passDetail} />
          {/*
            仕様（docs/spec/05-operations.md 5章）の文は「学習履歴」ですが、画面ではマイページ・退会の完了画面などと
            同じ「学習の記録」にそろえています。画面ごとに言葉が違うと、別のものが消えるのかと迷わせてしまうためです。
          */}
          <Caution
            title="学習の記録はすべて削除され、元に戻せません"
            detail="受験の履歴・得点の推移・間違えた問題・受験日などの設定が消えます。同じメールアドレスで登録し直しても、元の記録は戻りません。"
          />
        </ul>
        {/*
          退会すると「プランの管理」（Stripe の画面）が開けなくなるので、購入したことがある人には、先に案内しておく。
          （購入の記録そのものは Stripe 側に残る。docs/spec/05-operations.md 5章）
        */}
        {ent?.stripeCustomerId && (
          <p className="mt-4 text-sm text-sub">
            領収書が必要なときは、退会の前に、マイページの「プランの管理」から確かめておくと安心です。
          </p>
        )}
      </Card>

      <Card as="section" aria-labelledby="delete-confirm">
        <h2 id="delete-confirm" className="mb-3 text-lg font-bold text-navy">
          最後の確認
        </h2>
        {/*
          チェックボックスと文字を <label> で結ぶと、文字を押してもチェックが入り、読み上げソフトにも名前が伝わる。
          label 全体を min-h-11（44px 以上）にして、指でも押しやすくする。
        */}
        <label htmlFor="delete-agree" className="mb-4 flex min-h-11 cursor-pointer items-center gap-3">
          <input
            id="delete-agree"
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            disabled={deleting}
            className="size-5 shrink-0 accent-ng focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
          />
          <span className="font-bold">上の内容を理解しました</span>
        </label>

        <div className="flex flex-wrap gap-3">
          {/*
            danger（赤い枠）＝ 消す操作の見た目（docs/design/guidelines.md）。
            チェックを入れるまで、または処理中は押せない（disabled）。
            aria-busy ＝ 「今、処理中です」と読み上げソフトに伝える属性。
          */}
          <Button
            variant="danger"
            onClick={() => void handleDelete()}
            disabled={!agreed || deleting}
            aria-busy={deleting}
          >
            {deleting ? "退会の手続きをしています…" : "退会する"}
          </Button>
          {!deleting && (
            <LinkButton href="/mypage" variant="secondary">
              マイページに戻る
            </LinkButton>
          )}
        </div>

        {/*
          失敗の説明は、deleteMyAccount（src/lib/api.ts）が「何が起きたか」と「もう一度押すとどうなるか」を
          1つの文にまとめて返します。ここで別の文を足すと同じことを二度言うことになるので、その文だけを出します。
        */}
        {error && (
          <Notice kind="error" title="退会できませんでした" className="mt-4">
            <p className="text-sm">{error}</p>
          </Notice>
        )}
      </Card>
    </div>
  );
}
