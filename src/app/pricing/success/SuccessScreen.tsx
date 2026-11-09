"use client";
/*
  ================================================================
  SuccessScreen：権利が反映されるのを待つ
  ================================================================
  3秒おきに本人の Entitlement を読み、有料になったら「ご利用いただけます」と表示します。
  1分たっても反映されなければ、「時間がかかっています」と表示して、確かめるのをやめます
  （Webhook が遅れて届くこともあるので、あとでもう一度開けば反映されている、と案内する）。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { isPremium } from "../../../../shared/entitlement";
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

  if (authStatus === "unauthenticated") {
    return (
      <p>
        <Link href="/login?next=/pricing/success" className="text-navy underline">
          ログイン
        </Link>
        すると、お申し込みの状態を確かめられます。
      </p>
    );
  }

  if (status === "done") {
    return (
      <div data-testid="success-done">
        <p className="mb-4 rounded-md border-2 border-ok bg-green-50 p-4 font-bold text-ok">
          ◯ 有料プランが使えるようになりました。
        </p>
        <p className="flex flex-wrap gap-4">
          <Link href="/mock" className="text-navy underline">
            模擬試験へ
          </Link>
          <Link href="/single" className="text-navy underline">
            1問ずつモードへ
          </Link>
        </p>
      </div>
    );
  }

  if (status === "slow") {
    return (
      <p data-testid="success-slow">
        反映に時間がかかっています。少し時間をおいてから、
        <Link href="/pricing" className="text-navy underline">
          料金プランのページ
        </Link>
        で状態を確かめてください。お支払いが二重になることはありません。
      </p>
    );
  }

  return (
    <p role="status" data-testid="success-waiting">
      お申し込みを反映しています。反映まで少し時間がかかることがあります…
    </p>
  );
}
