/*
  ================================================================
  WeaknessTable：細かい分野別・難易度別の正答率（マイページ。M9）
  ================================================================
  docs/spec/03-features.md 4-2「subCategory 別・difficulty 別の正答率（苦手が一目で分かる表示）」。

  データは Lambda getMyStats が集計したもの（MyStats の bySubCategory・byDifficulty）を、そのまま受け取ります。
  どちらも shared/my-stats.ts の tallyAnswers で「正答率の低い順（苦手な順）」に並べてあるので、
  この部品では並べ替えをせず、上から順に表示するだけです（並び順のルールを1か所にまとめるため）。

  この部品は状態（useState）もクリックの処理も持たないので、"use client" を付けていません。
  "use client" の付いた部品（マイページの MyPageScreen）から読み込まれると、その一部としてブラウザで動きます。
  サーバーコンポーネント（サーバーで HTML にしてから送る部品）から使うこともできます。
*/

import type { CategoryStat } from "../../../shared/grading";
import type { MyStats } from "../../../shared/types/mypage";
import { DIFFICULTY_LABELS, SUB_CATEGORY_LABELS, UNCLASSIFIED, type Difficulty } from "@/types/question";

/*
  「苦手」の印を付ける条件。
  正答率だけで決めると、1問解いて1問まちがえただけ（0%）でも「苦手」になってしまいます。
  たまたまの1問で決めつけないように、ある程度の数（5問以上）を解いたものだけを対象にします。
*/
/** 「苦手」とみなす正答率（これ未満）。科目Bの合格ライン（6割）に合わせる */
const WEAK_RATE = 0.6;
/** 「苦手」と判断するのに必要な、解いた問題の数（これ以上） */
const WEAK_MIN_TOTAL = 5;

/**
 * その成績が「苦手」かどうか。
 *
 * @param s 1つの分野（または難易度）の成績
 * @returns 正答率が60%未満で、かつ5問以上解いていれば true
 */
function isWeak(s: CategoryStat<string>): boolean {
  return s.total >= WEAK_MIN_TOTAL && s.rate < WEAK_RATE;
}

/**
 * 細かい分野別・難易度別の正答率を、2つの表で表示する。
 *
 * @param props.bySubCategory 細かい分野別の成績（苦手な順）。key は細かい分野の値（例："array"）
 * @param props.byDifficulty 難易度別の成績（苦手な順）。key は難易度の文字（"1"〜"3"）
 */
export function WeaknessTable({ bySubCategory, byDifficulty }: Pick<MyStats, "bySubCategory" | "byDifficulty">) {
  // どちらも同じ解答の記録から数えているので、片方が空ならもう片方も空のはず。念のため両方を確かめる
  if (bySubCategory.length === 0 && byDifficulty.length === 0) {
    return <p className="text-sm text-sub">まだ解答の記録がありません。</p>;
  }

  // 今は全問の細かい分野が「未分類」なので、表が「未分類」1行だけになることがある。
  // そのままだと意味の分からない表に見えるため、ひとこと添える
  const onlyUnclassified = bySubCategory.length === 1 && bySubCategory[0].key === UNCLASSIFIED;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <StatList
        title="細かい分野別"
        stats={bySubCategory}
        label={(k) => SUB_CATEGORY_LABELS[k]}
        note={onlyUnclassified ? "細かい分野の分類は準備中です。" : undefined}
      />
      <StatList
        title="難易度別"
        stats={byDifficulty}
        // key は "1"〜"3" の文字なので、数に直してから表示名を引く（DIFFICULTY_LABELS の key は数の 1〜3）
        label={(k) => DIFFICULTY_LABELS[Number(k) as Difficulty]}
      />
    </div>
  );
}

/**
 * 1つの表（見出し＋成績の行の並び）。
 * <K extends string> は「ジェネリクス」… 型を引数のように受け取るしくみです。
 * 細かい分野（"array" など）と難易度（"1" など）のどちらの成績にも、同じ部品を使えるようにしています。
 *
 * @param props.title 表の見出し
 * @param props.stats 成績の一覧（この順に表示する）
 * @param props.label key を画面に出す名前に変える関数
 * @param props.note 表の下に添える補足（なければ出さない）
 */
function StatList<K extends string>({
  title,
  stats,
  label,
  note,
}: {
  title: string;
  stats: CategoryStat<K>[];
  label: (key: K) => string;
  note?: string;
}) {
  return (
    // マイページでは白いカード（Card）の中に置かれるので、ここは影なしの枠だけにする（カードが二重に見えないように）
    <section className="min-w-0 rounded-md border border-line p-4">
      <h3 className="mb-3 font-bold">{title}</h3>
      {stats.length === 0 ? (
        <p className="text-sm text-sub">まだ解答の記録がありません。</p>
      ) : (
        <ul className="space-y-3">
          {stats.map((s) => {
            const percent = Math.round(s.rate * 100);
            const weak = isWeak(s);
            return (
              <li key={s.key} className="text-sm">
                <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="flex items-baseline gap-2">
                    <span>{label(s.key)}</span>
                    {weak && (
                      // 色だけで伝えると、色の見分けにくい人に伝わらないため、記号「▲」と文字「苦手」も出す
                      <span className="rounded border border-ng px-1.5 text-xs font-bold text-ng">
                        <span aria-hidden>▲ </span>苦手
                      </span>
                    )}
                  </span>
                  <span className="tabular-nums text-sub">
                    <span className="font-bold text-ink">{percent}%</span>（{s.correct}/{s.total}問）
                  </span>
                </div>
                {/*
                  正答率のバー。外側の枠が100%、内側の幅が正答率です。
                  数字は上の文字で読み上げられるので、バーは aria-hidden（読み上げソフトに読ませない）にしています。
                */}
                <div aria-hidden className="h-2.5 w-full overflow-hidden rounded-full bg-bg">
                  <div
                    className={`h-full rounded-full ${weak ? "bg-ng" : "bg-navy"}`}
                    // 幅は値によって変わるので、Tailwind のクラスではなく style で指定する
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {note && <p className="mt-3 text-xs text-sub">{note}</p>}
    </section>
  );
}
