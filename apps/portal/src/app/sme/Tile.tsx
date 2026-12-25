import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@study-shiken/ui/icons";

/*
  中小企業診断士のトップで使う「押せるパネル」。
  左に番号や年度のバッジ、真ん中に名前と補足、右に矢印。マウスを乗せると枠が試験の色になり、少し浮く。
  ログイン後の「次にやること」の行（RecordPanel の Row）と同じ角丸・枠線にそろえている。
*/
const TILE =
  "group relative flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-3 text-ink shadow-sm transition " +
  "hover:-translate-y-0.5 hover:border-brand-accent hover:shadow-md " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel motion-reduce:transition-none motion-reduce:hover:translate-y-0";

export function Tile({
  href,
  badge,
  title,
  meta,
  className = "",
  plain = false,
}: {
  href: string;
  badge?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  className?: string;
  /** true のときは Next.js の Link ではなく普通の a（/sme/study は Route Handler なので a で開く） */
  plain?: boolean;
}) {
  const body = (
    <>
      {badge !== undefined && (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-accent/15 text-sm font-bold text-brand-accent-ink tabular-nums">
          {badge}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-bold leading-snug">{title}</span>
        {meta && <span className="mt-0.5 block text-xs text-sub">{meta}</span>}
      </span>
      <Icon
        name="chevron"
        size={18}
        className="shrink-0 text-sub transition group-hover:translate-x-0.5 group-hover:text-brand-accent-ink"
      />
    </>
  );
  const cls = TILE + " " + className;
  return plain ? (
    <a href={href} className={cls}>
      {body}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {body}
    </Link>
  );
}
