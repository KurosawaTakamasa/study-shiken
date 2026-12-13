/*
  ================================================================
  トップの分野1つ分のまとまり（2026-12-06 G-3 で src/app/page.tsx から分けた。docs/spec/17-growth.md 3章）
  ================================================================
  上から：
    1. 見出し（h2）と、だれ向けか（lead）
    2. おすすめの順番（path があれば。今は AWS 認定だけ）
    3. 試験のカード（PC は2列、スマホ・タブレットは横に流れる1列）
    4. 比べる表（その分野の表があれば。押すと開く。G-3 で、トップの下の「試験を比べる」から、関係する分野の中へ移した）
    5. 記事の段（試験ごとに「まず読む」記事を開いた形で。ArticleShelf.tsx。2026-12-13 から1本めだけを文字のリンクで、PC は2列）
    6. ほかの記事（開いて見せた記事のほかの全部。押すと開く。HTML には入っているので、検索エンジンは読める）

  2026-12-13（開発者の決定「案B」）：ページの上に「試験を選ぶ」の一覧（ExamPicker.tsx）ができたので、
  ここは「くわしく見る」場所になりました。スマホで横に流れるカードには、右の端をうすくする印（hscroll-hint。globals.css）を付け、
  横に続きがあると分かるようにしました。

  見出しの id（#cat-<id>）は、上に貼りつく分野の札（CategoryChips.tsx）の移動先です。
  札の列が上に貼りつくので、移ってきた見出しが札に隠れないよう、scroll-margin-top（scroll-mt-20 ＝ 80px）を付けています
  （札の列の高さは 60px ほど。ヘッダーは貼りつかないので、札の列の分だけをあければよい）。

  だれが見ても同じ中身なので、サーバーで HTML を作る部品（"use client" なし）です。
*/

import { HSCROLL, HSCROLL_ITEM } from "@study-shiken/ui/MobileParts";

import { ArticleShelf } from "@/components/home/ArticleShelf";
import { CompareView } from "@/components/home/CompareView";
import { ExamCard } from "@/components/home/ExamCard";
import { Fold } from "@/components/home/Fold";
import { examHref, type ExamCategory, type ExamEntry } from "@/lib/exams";
import { articleShelf, comparesOf } from "@/lib/home-content";

/** 記事のリンクの見た目（下線つき。マウスを乗せると下線を消す） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/**
 * 分野の見出しの、ページの中の移動先（#cat-ipa など）。札の列（CategoryChips）も同じ名前を使う。
 *
 * @param c 分野
 * @returns 見出しの id
 */
export const catAnchor = (c: Pick<ExamCategory, "id">) => `cat-${c.id}`;

/**
 * おすすめの順番（「A → B → C」）。各段は、下にあるその試験のカードへのページの中のリンク。
 * <ol>（番号つきの並び）にするのは、順番に意味があることを、読み上げソフトにも伝えるため。
 *
 * @param props.path 分野のおすすめの順番
 * @param props.category 分野（印の色）
 */
function PathGuide({ path, category }: { path: NonNullable<ExamCategory["path"]>; category: ExamCategory }) {
  return (
    <div className="mb-4 rounded-lg border border-line bg-paper px-4 py-3" data-testid={`path-${category.id}`}>
      <p className="text-sm font-bold text-navy">おすすめの順番</p>
      <ol className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2 text-sm">
        {path.steps.map((step, i) => (
          <li key={step.examId} className="flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden="true" className="text-sub">
                →
              </span>
            )}
            <a href={`#exam-card-${step.examId}`} className={`rounded border px-2 py-1 font-bold hover:bg-bg ${category.accent.chip}`}>
              <span className="sr-only">{i + 1}番め：</span>
              {step.label}
            </a>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-sub">{path.note}</p>
    </div>
  );
}

/**
 * 分野1つ分のまとまり。
 *
 * @param props.category 分野
 * @param props.exams その分野の試験（並びの順）
 */
export function CategorySection({ category, exams }: { category: ExamCategory; exams: ExamEntry[] }) {
  /*
    記事の段：公開中の試験のうち、記事のあるもの（試験の並びの順）。
    2026-12-13（案B）から、開いて見せるのは「まず読む」の1本めだけにし、2本め・3本めは「ほかの記事」の欄の先頭に入れる。
    3本ずつ開いていたときは、記事の段だけでスマホで約 1,700px あり、ページが長くなる大きな原因だったため。
    記事のリンクは、どれも HTML のどこかにちょうど1つずつある（検索エンジンがたどれる。E2E の SEO のテストで確かめている）。
  */
  const shelves = exams
    .filter((exam) => examHref(exam) !== null)
    .map((exam) => {
      const s = articleShelf(exam.id);
      return { exam, featured: s.featured.slice(0, 1), rest: [...s.featured.slice(1), ...s.rest], total: s.total };
    })
    .filter((s) => s.total > 0);
  // 開いて見せなかった記事（分野ごとに1つの欄にまとめる。試験ごとに欄を作ると、欄が8つ並んで長くなるため）
  const restGroups = shelves.filter((s) => s.rest.length > 0);
  const restCount = restGroups.reduce((n, s) => n + s.rest.length, 0);
  const compares = comparesOf(category.id);
  const headId = catAnchor(category);
  return (
    <section aria-labelledby={headId} className="mb-12" data-testid={`category-${category.id}`}>
      <div className={`mb-4 border-l-4 pl-3 ${category.accent.headLeft}`}>
        {/* scroll-mt-20 ＝ 札の列から移ってきたとき、上に貼りついた札の列に見出しが隠れないよう、上を 80px あける */}
        <h2 id={headId} className="scroll-mt-20 text-xl font-bold text-navy">
          {category.title}
        </h2>
        <p className="mt-1 text-sm text-sub">{category.lead}</p>
      </div>
      {category.path && <PathGuide path={category.path} category={category} />}
      {/*
        PC の見た目では2列のます目。スマホ・タブレットの見た目では、カードが横に流れる1列（HSCROLL。2026-12-06）。
        カードは同じものの見た目を変えるだけなので、リンクの数・名前・data-testid は変わらない。
        hscroll-hint ＝ スマホの見た目のときだけ、右の端をうすく消えていく形にして「横にずらすと続きがある」と分かるようにする（globals.css）
      */}
      <ul className={`hscroll-hint grid gap-4 sm:grid-cols-2 ${HSCROLL}`}>
        {exams.map((e) => (
          // id ＝ おすすめの順番からのページの中の移動先。scroll-mt-20 で、上に貼りついた札の列にカードの上が隠れないようにする
          <li key={e.id} id={`exam-card-${e.id}`} className={`scroll-mt-20 ${HSCROLL_ITEM}`}>
            <ExamCard exam={e} category={category} />
          </li>
        ))}
      </ul>

      {compares.length > 0 && (
        // 比べる表（その分野の試験を、どれから受けるか迷う人のため）。表は長いので、押すと開く
        <div className="mt-4 space-y-3" data-testid={`compares-${category.id}`}>
          {compares.map((t) => (
            <Fold key={t.title} summary={<h3 className="text-base">{t.title}</h3>}>
              <CompareView table={t} />
            </Fold>
          ))}
        </div>
      )}

      {/*
        記事の段。PC は2列（試験が2つの分野なら1段で収まる）、スマホは1列。
        items-stretch（ます目の既定）で、同じ段の枠の高さをそろえる（題名の長さが違っても、枠の下の線がそろうように）。
        サムネイルをやめて文字のリストにしたので、横に流す形（HSCROLL）にはしない（隠れた記事があると探しにくいため）
      */}
      {shelves.length > 0 && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {shelves.map((s) => (
            <ArticleShelf key={s.exam.id} exam={s.exam} featured={s.featured} total={s.total} />
          ))}
        </div>
      )}

      {restCount > 0 && (
        <div className="mt-4">
          <Fold summary={`${category.title}のほかの記事（${restCount}本）`} testId={`articles-${category.id}`}>
            <div className="grid gap-5 sm:grid-cols-2">
              {restGroups.map(({ exam, rest }) => (
                <div key={exam.id}>
                  <h4 className="mb-2 text-sm font-bold text-navy">{exam.name}</h4>
                  {/* 別のサイト（サブドメイン）の記事なので、ふつうの <a> を使う */}
                  <ul className="list-disc space-y-2 pl-5 text-sm">
                    {rest.map((a) => (
                      <li key={a.slug}>
                        <a href={`${exam.url}/articles/${a.slug}`} className={LINK}>
                          {a.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Fold>
        </div>
      )}
    </section>
  );
}
