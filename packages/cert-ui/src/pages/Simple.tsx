/*
  ================================================================
  小さなページの中身（ログイン・マイページ・1問ずつ・見直し・見つからない・オフライン。AWS 認定 CLF・SAA で共通）
  ================================================================
  AWS AI のアプリ（apps/aif/src/app/ の login・mypage・single・result・not-found・offline）と同じ形です。
  各アプリの src/app/<名前>/page.tsx から、サイトの設定を渡して使います。
  ログインした人だけのページ（マイページ・1問ずつ・見直し）の中身は、ブラウザ側の部品が API から読みます。
  API はログインの印（cookie）から本人を決めて、本人の分だけを返します（CLAUDE.md のルール2）。
*/

import type { PoolFile } from "@study-shiken/cert-core/build-files";
import { getExamSpec } from "@study-shiken/cert-core/exam-spec";
import { countByDomain } from "@study-shiken/cert-core/single";
import type { SetRef } from "@study-shiken/cert-core/next-set";
import type { CertSet } from "@study-shiken/cert-core/sets";
import { OfflineNotice } from "@study-shiken/ui/OfflineNotice";
import { Suspense } from "react";

import { LoginScreen } from "../components/LoginScreen";
import { MyPageView } from "../components/mypage/MyPageView";
import { ReviewView } from "../components/mypage/ReviewView";
import { SingleView } from "../components/single/SingleView";
import { LinkButton } from "../components/ui/Button";
import { PageHeader } from "../components/ui/Card";
import { privacyUrl, termsUrl, type CertSite } from "../site";

/** 読み込み中に出す文（<Suspense> の fallback） */
const LOADING = <p className="text-sub">読み込んでいます…</p>;

/**
 * ログインのページの中身。
 * LoginScreen は URL のクエリ（?next=）を読む（useSearchParams）ので、<Suspense> で囲む
 * （クエリはビルドで HTML を作るときには分からないため）。
 *
 * @param props.site サイトの設定
 */
export function LoginPageBody({ site }: { site: CertSite }) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <PageHeader
        title="ログイン・新規登録"
        description="登録すると、解いた結果が保存され、マイページで成績や苦手な分野を振り返れます。基本情報 科目B・AWS AI プラクティショナーのアカウントをお持ちの方は、同じメールアドレスとパスワードでログインできます。登録は無料です。"
      />
      <Suspense fallback={LOADING}>
        <LoginScreen termsHref={termsUrl(site)} privacyHref={privacyUrl(site)} />
      </Suspense>
    </main>
  );
}

/**
 * マイページの中身。回の一覧は、名前を出すための項目（ID・種類・分野・番号・名前）だけに絞って渡す。
 *
 * @param props.site サイトの設定
 * @param props.sets すべての回
 */
export function MyPageBody({ site, sets }: { site: CertSite; sets: readonly CertSet[] }) {
  const refs: SetRef[] = sets.map(({ id, mode, domain, number, title }) => ({ id, mode, domain, number, title }));
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader title="マイページ" description={`${site.examLabel}の成績です。`} />
      <MyPageView exam={site.exam} sets={refs} portalOrigin={site.portalOrigin} />
    </main>
  );
}

/**
 * 1問ずつのモードのページの中身。
 * SingleView は URL のクエリ（?order=wrong など）を読むので、<Suspense> で囲む。
 *
 * @param props.site サイトの設定
 */
export function SinglePageBody({ site, pool }: { site: CertSite; pool: PoolFile }) {
  // 問題データはサーバー内で集計し、ブラウザには件数だけを渡す。
  const spec = getExamSpec(site.exam);
  const questions = Object.values(pool.questions);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader
        title="1問ずつ"
        description="出題範囲と出し方を選んで「開始する」を押すと、問題が1問ずつ出ます。1問解くごとに、正解と解説を確かめられます。「終了する」を押すと、解いた数と正答率、解いた問題の一覧が出ます。"
      />
      <Suspense fallback={LOADING}>
        <SingleView
          exam={site.exam}
          allCounts={countByDomain(spec, questions)}
          appliedCounts={countByDomain(spec, questions.filter((q) => q.applied === true))}
        />
      </Suspense>
    </main>
  );
}

/**
 * 過去の受験の見直しのページの中身（外枠）。URL の値（Promise）は <Suspense> の中で読む。
 *
 * @param props.site サイトの設定
 * @param props.attemptId URL の [attemptId] の値（Promise。Next.js 16 では params は Promise）
 */
export function ResultPageBody({ site, attemptId }: { site: CertSite; attemptId: Promise<string> }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Suspense fallback={LOADING}>{attemptId.then((id) => <ReviewView exam={site.exam} attemptId={id} />)}</Suspense>
    </main>
  );
}

/** ページが見つからないとき（404）の中身。リンク切れなどで来た人が行き止まりにならないよう、よく使う画面へのリンクを置く */
export function NotFoundBody() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageHeader
        title="ページが見つかりません"
        description="URL がまちがっているか、ページが移動・削除された可能性があります。下のリンクから、ほかの画面に移れます。"
      />
      <nav aria-label="おもな画面">
        <ul className="flex flex-wrap gap-3">
          <li>
            <LinkButton href="/">トップページへ</LinkButton>
          </li>
          <li>
            <LinkButton href="/mock" variant="secondary">
              模擬試験
            </LinkButton>
          </li>
          <li>
            <LinkButton href="/practice" variant="secondary">
              分野別の練習
            </LinkButton>
          </li>
        </ul>
      </nav>
    </main>
  );
}

/**
 * オフラインの案内のページの中身（Service Worker が、つながらないときに出す。中身は共通の部品 OfflineNotice）。
 *
 * @param props.site サイトの設定
 */
export function OfflineBody({ site }: { site: CertSite }) {
  return <OfflineNotice appName={site.appName} />;
}
