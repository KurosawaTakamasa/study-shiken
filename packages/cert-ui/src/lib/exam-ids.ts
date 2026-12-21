/*
  ================================================================
  試験の ID の読みかえ（cert-core の試験の ID → 道〈roadmap〉の ID・絵の模様の名前）
  ================================================================
  このサイトの部品は、試験の ID を3つの場所で使います。
    - cert-core の試験の設定（ExamId）      … 問題の ID の頭・API・DB の exam に使う短い ID（"clf"・"gk" など）
    - 道（packages/roadmap の ExamId）       … 入口の試験の一覧・「次のステップ」に使う ID
    - 絵の模様（packages/ui の ArtMotif）     … ページの頭の絵の模様の名前

  いままでの試験（CLF・SAA・AIB・SC）は、3つとも同じ文字でした。
  G検定（2026-12-12 に試験の設定へ足した）は、問題の ID を短くするため cert-core では "gk"、
  道では、先に予定として入っていた "g-kentei" です。そこで、ここで読みかえます。
  G検定の絵の模様はまだないので、模様なし（undefined）にします（サイトを作るとき〈docs/spec/21-g-kentei.md の GK-4〉に足す）。
  AWS デベロッパー アソシエイト（dva。2026-12-21）は、道の ID も "dva" で同じです。絵の模様はまだないので、模様なしにします。
*/
import type { ExamId } from "@study-shiken/cert-core/exam-spec";
import type { ExamId as RoadmapExamId } from "@study-shiken/roadmap/nodes";
import type { ArtMotif } from "@study-shiken/ui/ExamArt";

/**
 * cert-core の試験の ID を、道（roadmap）の試験の ID にする。
 *
 * @param exam cert-core の試験の ID
 * @returns 道の試験の ID（G検定は "g-kentei"、ほかは同じ文字）
 */
export function roadmapExamOf(exam: ExamId): RoadmapExamId {
  return exam === "gk" ? "g-kentei" : exam;
}

/**
 * cert-core の試験の ID を、ページの頭の絵の模様の名前にする。
 *
 * @param exam cert-core の試験の ID
 * @returns 模様の名前。模様がまだない試験（G検定・Python 3 実践試験・デベロッパー アソシエイト）は undefined（模様なしで出す）
 */
export function artMotifOf(exam: ExamId): ArtMotif | undefined {
  return exam === "gk" || exam === "pyj" || exam === "dva" ? undefined : exam;
}
