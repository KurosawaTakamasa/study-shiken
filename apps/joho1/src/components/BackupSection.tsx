"use client";
/*
  ================================================================
  BackupSection：記録のページ（/record）の「記録の引っ越し・バックアップ」の欄（G-1）
  ================================================================
  画面の部品は、どのサイトでも同じもの（packages/ui/src/BackupPanel.tsx）を使い、
  このサイトの「どのキーをどう扱うか」（src/lib/backup.ts の joho1Backup）を渡すだけにします。

  ■ この小さな部品がある理由
    記録のページ（page.tsx）は、サーバーで作る部品（サーバーコンポーネント）です。
    サーバーの部品からブラウザの部品へは、関数（joho1Backup の中の exportFile など）を渡せない決まりがあるため、
    ブラウザで動くこの部品（"use client"）の中で読み込んで渡します。
*/

import { BackupPanel } from "@study-shiken/ui/BackupPanel";

import { joho1Backup } from "@/lib/backup";

/** 記録の引っ越し・バックアップの欄（受け取る値はない） */
export function BackupSection() {
  return <BackupPanel controller={joho1Backup} siteName="情報Ⅰ" />;
}
