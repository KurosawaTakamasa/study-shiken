import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
    共通の部品のパッケージ（packages/ui。中身は TypeScript のまま）を、このアプリのビルドで変換する指定（MX-4）。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  transpilePackages: ["@study-shiken/ui"],
  /*
    ■ www.study-shiken.com → study-shiken.com への転送（2026-11-29）
    同じページが2つの URL で見えると、検索エンジンが別のページと数えてしまうので、www のほうを転送します。
    has の type: "host" ＝ 「アクセスしてきたドメインが、この値のときだけ」という条件です。
    Amplify のアプリの転送ルールでは、サーバーで動くアプリの下のページ（/about など）が転送されなかったため、
    Next.js の設定で行います。permanent: true ＝ 恒久的な転送（308）。検索エンジンに「こちらに引っ越した」と伝える。
  */
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.study-shiken.com" }],
        destination: "https://study-shiken.com/:path*",
        permanent: true,
      },
    ];
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      /*
        CSS ファイルを Tailwind CSS で処理する設定です。
        ただし CSS Modules（〜.module.css）は除きます。
        除かないと、Tailwind の処理のあとに「ふつうの CSS」として扱われてしまい、
        部品の側で styles.blank のように読んだクラス名が空になって、見た目が効かなくなるためです
        （M0.5 の表示部品で確認）。
      */
      "*.css": {
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
