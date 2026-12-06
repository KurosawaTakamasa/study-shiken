// 配信問題（apps/aib/content/sns）の検証の照合。比べ方は packages/cert-content/src/verify.ts と同じ。key はスクリプトだけが読む。
import fs from "node:fs";
import path from "node:path";
import { compareAnswers, reportMarkdown } from "/Users/KurosawaTakamasa/Library/CloudStorage/Dropbox/02_dev/study-shiken/packages/cert-content/src/verify";
const dir = "/Users/KurosawaTakamasa/Library/CloudStorage/Dropbox/02_dev/study-shiken/apps/aib/content/sns/verify/aib-sns-0008-0014";
const keyDir = "/Users/KurosawaTakamasa/Library/CloudStorage/Dropbox/02_dev/study-shiken/apps/aib/content/sns/key";
const ids = [8, 9, 10, 11, 12, 13, 14].map((n) => `aib-sns-${String(n).padStart(4, "0")}`);
const answers = JSON.parse(fs.readFileSync(path.join(dir, "answers.json"), "utf8"));
const keys = Object.fromEntries(ids.map((id) => [id, JSON.parse(fs.readFileSync(path.join(keyDir, `${id}.json`), "utf8")).answer]));
const rows = compareAnswers(ids, answers, keys);
fs.writeFileSync(path.join(dir, "report.md"), reportMarkdown("aib-sns-0008〜0014", rows));
for (const r of rows) console.log(r.id, r.pass ? "合格" : `要確認（${r.reasons.join("／")}）`);
