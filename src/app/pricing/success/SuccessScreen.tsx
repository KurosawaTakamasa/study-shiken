"use client";
/*
  ================================================================
  SuccessScreen：権利が反映されるのを待つ
  ================================================================
  3秒おきに本人の Entitlement を読み、有料になったら「ご利用いただけます」と表示します。
  1分たっても反映されなければ、「時間がかかっています」と表示して、確かめるのをやめます
  （Webhook が遅れて届くこともあるので、あとでもう一度開けば反映されている、と案内する）。
  見た目は共通の部品（Notice・Card・LinkButton）を使います（M5。docs/design/guidelines.md）。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import { useEffect, useState } from "react";

import { isPremium } from "../../../../shared/entitlement";
import { LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { fetchMyEntitlement } from "@/lib/api";
import { useMounted } from "@/lib/use-mounted";

/** 確かめる間隔（ミリ秒）と回数（3秒 × 20回 ＝ 1分） */
const INTERVAL_MS = 3000;
const MAX_TRIES = 20;

type Status = "waiting" | "done" | "slow";

/** 支払いのあとの画面の本体 */
export function SuccessScreen() {
  const mounted = useMounted();
  const { authStatus: rawStatus } = useAuthenticator((ctx) => [ctx.authStatus]);
  const authStatus = mounted ? rawStatus : "configuring";
  const [status, setStatus] = useState<Status>("waiting");

  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let cancelled = false;
    let tries = 0;

    /** 1回確かめて、まだなら少し待ってもう一度 */
    async function check() {
      tries += 1;
      try {
        const ent = await fetchMyEntitlement();
        if (cancelled) return;
        if (ent && isPremium(ent, new Date())) {
          setStatus("done");
          return;
        }
      } catch {
        // 読めなかったときも、もう一度試す
      }
      if (tries >= MAX_TRIES) setStatus("slow");
      else setTimeout(() => void check(), INTERVAL_MS);
    }
    void check();

    return () => {
      cancelled = true;
    };
  }, [authStatus]);

  if (authStatus === "configuring") return <p className="text-sub">読み込んでいます…</p>;

  if (authStatus === "unauthenticated") {
    return (
      <Notice kind="info" title="ログインが必要です">
        <p className="mb-4">ログインすると、お申し込みの状態を確かめられます。</p>
        <LinkButton href="/login?next=/pricing/success">ログイン</LinkButton>
      </Notice>
    );
  }

  if (status === "done") {
    return (
      <div data-testid="success-done">
        <Notice kind="success" title="有料プランが使えるようになりました" className="mb-6">
          <p>すべての模擬試験・練習と、1問ずつモード・間違えた問題の解き直しが使えます。</p>
        </Notice>
        <div className="flex flex-col gap-3 sm:flex-row">
          <LinkButton href="/mock" size="lg">
            模擬試験へ
          </LinkButton>
          <LinkButton href="/single" variant="secondary" size="lg">
            1問ずつモードへ
          </LinkButton>
        </div>
      </div>
    );
  }

  if (status === "slow") {
    return (
      <Notice kind="warning" title="反映に時間がかかっています" data-testid="success-slow">
        <p className="mb-4">
          少し時間をおいてから、料金プランのページで状態を確かめられます。お支払いが二重になることはありません。
        </p>
        <LinkButton href="/pricing" variant="secondary">
          料金プランのページへ
        </LinkButton>
      </Notice>
    );
  }

  // role="status" ＝ 中身が変わったときに、読み上げソフトが読んでくれる場所
  return (
    <Card>
      <p role="status" data-testid="success-waiting" className="flex items-center gap-3">
        {/* くるくる回る印（motion-safe ＝ 動きを減らす設定の人には回さない） */}
        <span
          aria-hidden="true"
          className="inline-block size-5 shrink-0 rounded-full border-3 border-line border-t-navy motion-safe:animate-spin"
        />
        お申し込みを反映しています。反映まで少し時間がかかることがあります…
      </p>
    </Card>
  );
}
