/*
  解説の表示の部品（ExplanationView.tsx）のうち、画像の図（figure。2026-12-21）の描画テスト。
  部品を HTML の文字にして（react-dom/server の renderToStaticMarkup ＝ 部品を、ブラウザなしで HTML の文字に変える関数）、
  次を確かめます。
    1. <img> に src・alt・loading="lazy"・はみ出さない class（max-w-full）が付く。caption があれば下に出る
    2. 住所の頭（basePath。例 /gkentei）があるサイトでは、src の頭に付く
    3. 決まりの形でない src（ほかのサイトの画像など）は読み込まず、代わりの文だけを出す
    4. alt・caption の中の < > は、HTML として読まれず、ただの文字になる
  用語集へのリンク（ふつうの <a>）にも、住所の頭が付くことを確かめます（2026-12-29。付かずに 404 になっていた）。
  packages/cert-ui には Vitest の設定がないので、apps/gk などのアプリのテスト（vitest.config.ts の include）から一緒に動きます。
*/
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { CertExplBlock } from "@study-shiken/cert-core/explanation";

import { buildGlossaryMatcher } from "../lib/glossary-link";

/**
 * 解説の部品の並びを HTML の文字にする。
 * 住所の頭（BASE_PATH）は、部品を読み込んだときに環境変数から決まる（packages/ui/src/base-path.ts）ので、
 * 環境変数を入れてから、部品を読み込み直す（vi.resetModules ＝ 読み込んだ部品を忘れさせる）。
 *
 * @param expl 解説の部品の並び
 * @param basePath 住所の頭（省略すると、頭のないサイト）
 * @returns HTML の文字
 */
async function render(expl: CertExplBlock[], basePath?: string): Promise<string> {
  if (basePath !== undefined) vi.stubEnv("NEXT_PUBLIC_BASE_PATH", basePath);
  vi.resetModules();
  const { ExplanationView } = await import("./ExplanationView");
  return renderToStaticMarkup(<ExplanationView expl={expl} />);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

const FIG: CertExplBlock = { t: "figure", src: "/figures/gk/gk-1001.svg", alt: "畳み込み層とプーリング層が交互に並ぶ図", caption: "CNN の層の並び" };

describe("ExplanationView：画像の図（figure）", () => {
  it("<img> に src・alt・loading=lazy・max-w-full が付き、caption が下に出る", async () => {
    const html = await render([FIG]);
    expect(html).toContain('src="/figures/gk/gk-1001.svg"');
    expect(html).toContain('alt="畳み込み層とプーリング層が交互に並ぶ図"');
    expect(html).toContain('loading="lazy"');
    expect(html).toMatch(/<img [^>]*class="[^"]*max-w-full[^"]*"/);
    // caption は <img> のあとの figcaption に出る
    expect(html).toMatch(/<img [^>]*\/?>.*<figcaption[^>]*>.*CNN の層の並び.*<\/figcaption>/);
  });

  it("caption がなければ figcaption を出さない", async () => {
    const html = await render([{ t: "figure", src: "/figures/gk/gk-1001.png", alt: "図" }]);
    expect(html).toContain("<img ");
    expect(html).not.toContain("<figcaption");
  });

  it("住所の頭（basePath）があるサイトでは、src の頭に付ける", async () => {
    const html = await render([FIG], "/gkentei");
    expect(html).toContain('src="/gkentei/figures/gk/gk-1001.svg"');
  });

  it("決まりの形でない src は読み込まず、代わりの文だけを出す", async () => {
    const html = await render([{ t: "figure", src: "https://example.com/x.svg", alt: "外の画像" }]);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("example.com");
    expect(html).toContain("外の画像");
  });

  it("alt・caption の < > は、ただの文字として出る（HTML として流し込まない）", async () => {
    const html = await render([{ t: "figure", src: "/figures/gk/a.svg", alt: "<script>x</script>", caption: "<b>太</b>" }]);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;b&gt;太&lt;/b&gt;");
  });
});

describe("ExplanationView：用語集へのリンク", () => {
  it("住所の頭があるサイトでは、リンク先の頭に付く（付かないと入口のサイトの 404 になる）", async () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/sc");
    vi.resetModules();
    const { ExplanationView } = await import("./ExplanationView");
    const matcher = buildGlossaryMatcher([{ slug: "session-management", term: "セッション管理", aliases: [] }]);
    const html = renderToStaticMarkup(
      <ExplanationView expl={[{ t: "p", text: "セッション管理の不備を突く攻撃です。" }]} glossary={{ matcher, basePath: "/glossary", newTab: true }} />,
    );
    expect(html).toContain('href="/sc/glossary/session-management"');
  });
});
