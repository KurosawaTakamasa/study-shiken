import { expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { GET } from "./route";
import index from "@/lib/sme-index.json";

const { session, get } = vi.hoisted(() => ({ session: vi.fn(), get: vi.fn() }));
// "server-only" は Next.js のビルドの中だけの印なので、テストでは空のものに置きかえる
vi.mock("server-only", () => ({}));
vi.mock("@study-shiken/ui/api/proxy", () => ({ proxyToApi: session }));
vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: async () => ({
    env: { NEXT_INC_CACHE_R2_BUCKET: { get } },
  }),
}));
const request = (file: string) =>
  new Request(
    "https://study-shiken.com/api/sme?file=" + encodeURIComponent(file),
    { headers: { cookie: "session=test" } },
  );

it("未認証・期限切れでは限定データを取得しない", async () => {
  session.mockResolvedValueOnce(Response.json(null));
  expect((await GET(request("keizai_02.json"))).status).toBe(401);
  expect((await GET(request("../other"))).status).toBe(404);
  expect(get).not.toHaveBeenCalled();
});

it("ログイン後は指定範囲だけを返し、共有キャッシュに残さない", async () => {
  const file = "zaimu_02.json";
  session.mockResolvedValueOnce(Response.json({ user: { id: "member" } }));
  const body = readFileSync("content/sme/" + file);
  get.mockResolvedValueOnce({ body });
  const response = await GET(request(file));
  expect(get).toHaveBeenCalledWith(index.key, { range: index.files[file] });
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(await response.text()).toBe(body.toString());
});

it("科目単位でも認証し、1回の読み出しで会員分を取得する", async () => {
  const batch = (subject: string) =>
    new Request("https://study-shiken.com/api/sme?subject=" + subject, {
      headers: { cookie: "session=test" },
    });
  vi.clearAllMocks();
  expect((await GET(batch("__proto__"))).status).toBe(404);
  session.mockResolvedValueOnce(Response.json(null));
  expect((await GET(batch("zaimu"))).status).toBe(401);
  expect(get).not.toHaveBeenCalled();
  session.mockResolvedValueOnce(Response.json({ user: { id: "member" } }));
  get.mockResolvedValueOnce({ body: "[[]]" });
  const response = await GET(batch("zaimu"));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(get).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith(index.key, { range: index.subjects.zaimu });
});
