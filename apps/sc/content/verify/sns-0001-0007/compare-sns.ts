// 配信問題（apps/sc/content/sns）の検証の照合。比べ方は packages/sc-content/src/verify.ts と同じ。key はスクリプトだけが読む。
import fs from "node:fs";
import path from "node:path";
import { compareAnswers, expectedOf, reportMarkdown } from "/Users/KurosawaTakamasa/Library/CloudStorage/Dropbox/02_dev/study-shiken/packages/sc-content/src/verify";
const dir = "/Users/KurosawaTakamasa/Library/CloudStorage/Dropbox/02_dev/study-shiken/apps/sc/content/verify/sns-0001-0007";
const keyDir = "/Users/KurosawaTakamasa/Library/CloudStorage/Dropbox/02_dev/study-shiken/apps/sc/content/sns/key";
const ids = [1,2,3,4,5,6,7].map((n) => `sc-sns-000${n}`);
const answers = JSON.parse(fs.readFileSync(path.join(dir, "answers.json"), "utf8"));
const keys = Object.fromEntries(ids.map((id) => [id, expectedOf(JSON.parse(fs.readFileSync(path.join(keyDir, `${id}.json`), "utf8")))]));
const rows = compareAnswers(ids, answers, keys);
fs.writeFileSync(path.join(dir, "report.md"), reportMarkdown("sc-sns-0001〜0007", rows));
for (const r of rows) console.log(r.id, r.pass ? "合格" : "要確認");
