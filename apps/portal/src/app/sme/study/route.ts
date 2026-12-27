import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";

// 画面だけをビルド時に生成し、問題は選んだ科目・年度ごとに読み込む。
async function studyPage() {
  "use cache";
  cacheLife("max");
  return readFile(join(process.cwd(), "src/app/sme/study.html"), "utf8");
}

/*
  Cache-Control: no-cache ＝「取っておいてもよいが、使う前に必ずサーバーへ新しいかどうかを確かめる」という指定。
  書かないと、Next.js が stale-while-revalidate（古くてもまず見せて、裏で新しくする）を30日ぶん付けます。
  すると Safari などが更新前の画面を出し、その画面がもうない問題ファイルを取りに行って
  「読み込めませんでした」になるため、はっきり書きます（2026-12-27 に /sme で実際に起きた）。
*/
export async function GET() {
  return new Response(await studyPage(), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
