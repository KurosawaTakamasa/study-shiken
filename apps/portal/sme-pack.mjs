// 非公開の問題を一つのオブジェクトにまとめ、必要な範囲だけ R2 から読む。
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { unlinkSync } from "node:fs";

const files = {};
const chunks = [];
let offset = 0;
// 科目単位でも、従来のファイル単位でも、そのままJSONとして配信できるようにする。
const subjects = {};
function append(bytes) {
  chunks.push(bytes);
  offset += bytes.length;
}
const names = readdirSync("content/sme")
  .filter((name) => name.endsWith(".json"))
  .sort();
for (const [subject, group] of Object.entries(
  Object.groupBy(names, (name) => name.split("_")[0]),
)) {
  const start = offset;
  append(Buffer.from("["));
  for (const [i, file] of group.entries()) {
    if (i) append(Buffer.from(","));
    const data = readFileSync(join("content/sme", file));
    files[file] = { offset, length: data.length };
    append(data);
  }
  append(Buffer.from("]"));
  subjects[subject] = { offset: start, length: offset - start };
}
const pack = Buffer.concat(chunks);
const key = "sme/" + createHash("sha256").update(pack).digest("hex");
const index = JSON.stringify({ key, files, subjects }, null, 2) + "\n";
const path = "src/lib/sme-index.json";
const mode = process.argv[2];
if (!mode) writeFileSync(path, index);
else {
  if (readFileSync(path, "utf8") !== index)
    throw Error("Run node sme-pack.mjs and commit the updated index");
  if (!["production", "dev"].includes(mode)) throw Error("Invalid environment");
  const file = join(tmpdir(), "sme-" + process.pid + ".bin");
  writeFileSync(file, pack, { flag: "wx", mode: 0o600 });
  try {
    const bucket = "study-shiken-portal-cache" + (mode === "dev" ? "-dev" : "");
    execFileSync(
      "npx",
      [
        "wrangler",
        "r2",
        "object",
        "put",
        bucket + "/" + key,
        "--file",
        file,
        "--remote",
      ],
      { stdio: "inherit" },
    );
  } finally {
    unlinkSync(file);
  }
}
