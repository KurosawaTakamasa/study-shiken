/*
  過去の受験の見直し（/result/[attemptId]）。本人の受験だけを、API の操作 getCertReview が返す
  （ほかの人の受験の ID を開いても、API が「見つかりません」と断る）。中身は共有の部品（ResultPageBody）。
*/

import { ResultPageBody } from "@study-shiken/cert-ui/pages/Simple";

import { SITE } from "@/lib/site";

export const metadata = { title: "受験の見直し", robots: { index: false, follow: false } };

/**
 * 見直しのページ。params は Promise なので、そのまま中身の部品に渡し、<Suspense> の中で読む。
 *
 * @param props.params URL の [attemptId] の値（Promise）
 */
export default function ResultPage({ params }: PageProps<"/result/[attemptId]">) {
  return <ResultPageBody site={SITE} attemptId={params.then((p) => p.attemptId)} />;
}
