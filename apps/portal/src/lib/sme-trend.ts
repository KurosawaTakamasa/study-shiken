/*
  過去問の分野別の集計（sme-trend.json）を、画面で使いやすい形にする関数。
  分野の名前は、協会が決めたものではなく、このサイトが分けたものです。
  数は 2026-12-26 に、協会が公開している2007〜2026年度と2023年度再試験の問題を設問ごとに数えたものです。
  過去問そのものはサイトに載せていないので（同じ日に掲載を終えた）、入っているのは分野の名前と問題数だけです。
*/
import trend from "./sme-trend.json";

/** 1つの分野の集計（share・recentShare は、その科目の全問に占める割合。%） */
export type FieldTrend = { name: string; total: number; recent: number; share: number; recentShare: number };

/** 集計した問題の数（7科目の合計） */
export const TREND_TOTAL = trend.total;
/** 「最近」に入れる最初の年度 */
export const TREND_RECENT_FROM = trend.recentFrom;

/**
 * 科目の分野別の集計を、問題数の多い順に返す。
 *
 * @param id 科目の id（keizai など）
 */
export function subjectTrend(id: string): { total: number; recent: number; fields: FieldTrend[] } {
  const s = trend.subjects[id as keyof typeof trend.subjects];
  return {
    total: s.total,
    recent: s.recent,
    fields: s.fields.map((f) => ({ ...f, share: (f.total / s.total) * 100, recentShare: (f.recent / s.recent) * 100 })),
  };
}

/**
 * 全期間とくらべて、最近の割合がいちばん増えた分野を返す。
 *
 * @param fields subjectTrend の fields
 */
export function risingField(fields: FieldTrend[]): FieldTrend {
  return fields.reduce((best, f) => (f.recentShare - f.share > best.recentShare - best.share ? f : best));
}
