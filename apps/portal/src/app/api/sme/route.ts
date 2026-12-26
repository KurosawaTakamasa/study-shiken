import { proxyToApi } from "@study-shiken/ui/api/proxy";
import index from "@/lib/sme-index.json";

type Range = { offset: number; length: number };
type Bucket = {
  get(
    key: string,
    options: { range: Range },
  ): Promise<{ body: ReadableStream } | null>;
};
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const subject = params.get("subject");
  const file = params.get("file");
  const ranges: Record<string, Range> = subject ? index.subjects : index.files;
  const name = subject || file;
  if (!name || !Object.hasOwn(ranges, name))
    return new Response(null, { status: 404, headers });
  const cookie = request.headers.get("cookie");
  if (cookie) {
    const response = await proxyToApi(
      new Request(new URL("/api/auth/get-session", request.url), {
        headers: { cookie },
      }),
    );
    if (response.ok && (await response.json())?.user?.id) {
      const range = ranges[name];
      const json = {
        ...headers,
        "Content-Type": "application/json; charset=utf-8",
      };
      if (process.env.NODE_ENV === "development") {
        const { readFile } = await import("node:fs/promises");
        const read = (path: string) => readFile("content/sme/" + path, "utf8");
        const body = subject
          ? "[" +
            (
              await Promise.all(
                Object.keys(index.files)
                  .filter((path) => path.startsWith(subject + "_"))
                  .map(read),
              )
            ).join(",") +
            "]"
          : await read(name);
        return new Response(body, {
          headers: json,
        });
      }
      const { getCloudflareContext } = await import("@opennextjs/cloudflare");
      const { env } = await getCloudflareContext({ async: true });
      const bucket = (env as unknown as { NEXT_INC_CACHE_R2_BUCKET: Bucket })
        .NEXT_INC_CACHE_R2_BUCKET;
      const object = await bucket.get(index.key, { range });
      if (object) return new Response(object.body, { headers: json });
      return new Response(null, { status: 503, headers });
    }
  }
  return new Response(null, { status: 401, headers });
}
