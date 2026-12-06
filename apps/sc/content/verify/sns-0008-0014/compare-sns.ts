// 配信問題（sns）の照合：key は読ませるだけで，中身は表示しない（一致・不一致だけを出す）
import fs from "node:fs";
import path from "node:path";
import { compareAnswers, expectedOf, reportMarkdown, type VerifyAnswer } from "../../../../../packages/sc-content/src/verify";
const dir = path.dirname(new URL(import.meta.url).pathname);
const sns = path.resolve(dir, "../../sns");
const answers = JSON.parse(fs.readFileSync(path.join(dir, "answers.json"), "utf8")) as VerifyAnswer[];
const ids = answers.map((a) => a.id);
const keys = Object.fromEntries(ids.map((id) => [id, expectedOf(JSON.parse(fs.readFileSync(path.join(sns, "key", `${id}.json`), "utf8")))]));
const rows = compareAnswers(ids, answers, keys);
fs.writeFileSync(path.join(dir, "report.md"), reportMarkdown("sns-0008-0014", rows));
for (const r of rows) console.log(r.id, r.pass ? "合格" : "要確認");
