"use client";
/*
  ================================================================
  BackupSection：記録のページ（/record）の「記録の引っ越し・バックアップ」と「アカウントに保存（任意）」の欄（G-1・G-6）
  ================================================================
  画面の部品は、どのサイトでも同じもの（packages/ui の BackupPanel・AccountSyncPanel）を使い、
  このサイトの「どのキーをどう扱うか」（src/lib/backup.ts の joho1Backup）を渡すだけにします。
    BackupPanel      … 記録をファイルに保存し、ファイルから入れ直す（G-1）
    AccountSyncPanel … ログインしている人は、記録をアカウントにも保存し、ほかの端末で読み込める（G-6）。
                       ログインしていなければ、入口のサイトのログインへの小さな案内だけを出す（登録なしで使える形はそのまま）

  ■ この小さな部品がある理由
    記録のページ（page.tsx）は、サーバーで作る部品（サーバーコンポーネント）です。
    サーバーの部品からブラウザの部品へは、関数（joho1Backup の中の exportFile など）を渡せない決まりがあるため、
    ブラウザで動くこの部品（"use client"）の中で読み込んで渡します。
*/

import { AccountSyncPanel } from "@study-shiken/ui/AccountSyncPanel";
import { BackupPanel } from "@study-shiken/ui/BackupPanel";

import { joho1Backup } from "@/lib/backup";
import { PORTAL_ORIGIN } from "@/lib/brand";

/** 記録の引っ越し・バックアップの欄と、アカウントに保存の欄（受け取る値はない） */
export function BackupSection() {
  return (
    <div className="space-y-10">
      <BackupPanel controller={joho1Backup} siteName="情報Ⅰ" />
      {/* ログインは入口のサイト（study-shiken.com）で行う。このサイトにはログインの画面を置かない（docs/spec/17-growth.md 4-5） */}
      <AccountSyncPanel controller={joho1Backup} site="joho1" loginUrl={`${PORTAL_ORIGIN}/login`} />
    </div>
  );
}
