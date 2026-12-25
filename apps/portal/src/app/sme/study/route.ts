import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";

// 画面だけをビルド時に生成し、問題は選んだ科目・年度ごとに読み込む。
async function studyPage() {
  "use cache";
  cacheLife("max");
  return readFile(join(process.cwd(), "src/app/sme/study.html"), "utf8");
}

export async function GET() {
  return new Response(await studyPage(), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
