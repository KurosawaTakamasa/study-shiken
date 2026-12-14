/*
  ================================================================
  スマホ・タブレットの見せ方の部品（2026-12-06 開発者の依頼「note のアプリのような雰囲気に」。docs/design/brand.md の 10章）
  ================================================================
  ほかのアプリの絵・アイコン・色・言い回しは写さず、「形」（横に流れるカード、右に小さな絵のある行、文字と「＞」の行、
  設定の行など）だけを参考にして、このサイトの色（紺・試験のアクセント）と言葉で組んでいます。

  どの部品も、サーバーで HTML を作れる（"use client" が要らない）ように、状態を持たない形にしています。
  リンクは next/link（このサイトの中）か、ふつうの <a>（ほかのサイト。https:// で始まるもの）を、href を見て使い分けます。

  ■ スマホの見た目のときだけ出す・形を変える
    mob: ＝ スマホ・タブレットの見た目のときだけ効く Tailwind の書き方（view-mode.css）。
    HSCROLL を付けた並びは、スマホの見た目のときだけ「横に流れる1列」になり、PC の見た目では今までどおりのます目のまま。
*/

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { ArtPatternSvg, ExamMotif, PATTERN_OF_KIND, type ArtKind, type ArtMotif } from "./ExamArt";
import { Icon, type IconName } from "./icons";

/*
  横に流れる並び（スマホの見た目のときだけ）。今あるます目（grid）の並びに足して使う。
    mob:flex … ます目をやめて横1列に
    mob:overflow-x-auto … はみ出した分は、横に指でずらして見る
    mob:snap-x mob:snap-mandatory … 指を離すと、カードの頭でぴたりと止まる
    mob:-mx-4 mob:px-4 … 画面の端までカードを流し、最初のカードは本文の左の線にそろえる
    mob:scroll-px-4 … ぴたりと止まる位置も、左の余白（px-4）の分だけ内側にする（ないと、最初のカードが端に張りつく）
*/
export const HSCROLL =
  "mob:flex mob:gap-3 mob:overflow-x-auto mob:snap-x mob:snap-mandatory mob:-mx-4 mob:px-4 mob:scroll-px-4 mob:pb-2 mob:[scrollbar-width:none]";
/* 横に流れる並びの中の1枚（画面の幅の 78%。次のカードが少し見えて、横に続くことが分かる） */
export const HSCROLL_ITEM = "mob:w-[78%] mob:max-w-[320px] mob:shrink-0 mob:snap-start";

/** href がほかのサイトか（https:// などで始まる） */
function isExternal(href: string): boolean {
  return /^https?:\/\//.test(href);
}

/**
 * このサイトの中なら next/link、ほかのサイトならふつうの <a> にするリンク。
 *
 * @param props.href 移動先
 * @param props.className クラス
 * @param props.children 中身
 * @param props.testId テストの目印（data-testid）
 */
function SmartLink({ href, className, children, testId }: { href: string; className?: string; children: ReactNode; testId?: string }) {
  if (isExternal(href)) {
    return (
      <a href={href} className={className} data-testid={testId}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} data-testid={testId}>
      {children}
    </Link>
  );
}

/** フォーカスの枠（キーボードで選んだとき）。すべての押せる部品で同じにする */
const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * サムネイル（画像を作らず、色と記号・数字で組む。mobile.css の .thumb）。
 *
 * @param props.mark 大きく出す記号・数字（例 "01"・"模"）。飾りなので読み上げない
 * @param props.caption 小さく添える文字（例 "模擬試験"）。省略できる
 * @param props.color 色（CSS の値。例 "var(--color-exam-fe)"）。省略するとこのサイトのアクセントの色
 * @param props.className 大きさなど（例 "aspect-[16/10] w-full"）
 * @param props.art 重ねる試験のモチーフ（ExamArt.tsx。2026-12-06「カードが単調なので絵柄を」）。省略すると絵なし
 * @param props.kind カードの種類（模擬試験・練習・記事など）。模様（点・線・波・輪）を決める
 * @param props.seed 番号（回の番号など）。模様の位置とモチーフの傾きを少しずつ変える
 * @param props.small 小さなサムネイル（記事の行など）。記号・数字の文字を小さくする
 */
export function Thumb({
  mark,
  caption,
  color,
  className = "",
  art,
  kind = "exam",
  seed,
  small = false,
}: {
  mark: ReactNode;
  caption?: ReactNode;
  color?: string;
  className?: string;
  art?: ArtMotif;
  kind?: ArtKind;
  seed?: number;
  small?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`thumb p-3 ${className}`}
      style={color ? ({ "--thumb-color": color } as CSSProperties) : undefined}
    >
      {/*
        絵柄：うしろに模様、右上にモチーフ（どちらも白をうすく重ねる）。
        文字（番号など）は左下にあり、模様は 16%・モチーフは 34% の濃さなので、白い文字の読みやすさは変わらない。
        文字の span に relative を付けて、絵より上に重ねる（位置を決めた要素は、決めていない要素より上に描かれるため）。
      */}
      {art && (
        <>
          <ArtPatternSvg pattern={PATTERN_OF_KIND[kind]} seed={seed} className="absolute inset-0 size-full opacity-[0.16]" />
          <ExamMotif motif={art} seed={seed} className="absolute top-[12%] right-[8%] h-[58%] w-auto opacity-[0.34]" />
        </>
      )}
      <span className={`relative ${small ? "text-xl" : "text-[1.75rem]"} leading-none font-bold tracking-tight`}>{mark}</span>
      {caption && <span className="relative mt-1 text-[11px] font-bold opacity-90">{caption}</span>}
    </span>
  );
}

/**
 * まとまりの見出し（note の「フォロー中 ＞」の形）。href があると、見出しの右に「＞」の付いたリンクを置く。
 *
 * @param props.title 見出しの文字
 * @param props.href 「すべて見る」の移動先（省略できる）
 * @param props.linkLabel リンクの文字（既定「すべて見る」。読み上げでは「◯◯をすべて見る」と読む）
 * @param props.id 見出しの id（section の aria-labelledby に使う）
 */
export function SectionHead({ title, href, linkLabel = "すべて見る", id }: { title: ReactNode; href?: string; linkLabel?: string; id?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 id={id} className="section-title">
        {title}
      </h2>
      {href && (
        <SmartLink href={href} className={`inline-flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-bold text-sub hover:text-ink ${FOCUS}`}>
          {linkLabel}
          <Icon name="chevron" size={18} />
        </SmartLink>
      )}
    </div>
  );
}

/**
 * サムネイルつきのカード（横に流れる並びの1枚。note の「フォロー中」のカードの形）。
 *
 * @param props.href 移動先
 * @param props.title 題名（2行まで。長ければ「…」で切る）
 * @param props.meta 小さな補足の行（例 "60問・150分"）
 * @param props.mark サムネイルの記号・数字
 * @param props.caption サムネイルに添える文字
 * @param props.color サムネイルの色（省略するとこのサイトのアクセントの色）
 * @param props.className 外側に足すクラス（HSCROLL_ITEM など）
 * @param props.testId テストの目印
 * @param props.compact サムネイルを低く（横長 3:1）する。カードがたくさん並ぶ所で、画面の大半を占めないように
 * @param props.art・kind・seed サムネイルの絵柄（Thumb と同じ）
 */
export function ThumbCard({
  href,
  title,
  meta,
  mark,
  caption,
  color,
  className = "",
  testId,
  compact = false,
  art,
  kind,
  seed,
}: {
  href: string;
  title: ReactNode;
  meta?: ReactNode;
  mark: ReactNode;
  caption?: ReactNode;
  color?: string;
  className?: string;
  testId?: string;
  compact?: boolean;
  art?: ArtMotif;
  kind?: ArtKind;
  seed?: number;
}) {
  return (
    <SmartLink href={href} testId={testId} className={`group block rounded-2xl ${FOCUS} ${className}`}>
      <Thumb
        mark={mark}
        caption={caption}
        color={color}
        art={art}
        kind={kind}
        seed={seed}
        className={`${compact ? "aspect-[3/1]" : "aspect-[16/10]"} w-full`}
      />
      <span className="mt-2 line-clamp-2 block leading-snug font-bold text-ink group-hover:underline">{title}</span>
      {meta && <span className="mt-1 block text-xs text-sub">{meta}</span>}
    </SmartLink>
  );
}

/**
 * 右に小さなサムネイルのある行（note の「今日のあなたに」の行の形）。記事の一覧などに使う。
 *
 * @param props.href 移動先
 * @param props.title 題名（2行まで）
 * @param props.meta 小さな補足の行
 * @param props.mark サムネイルの記号
 * @param props.color サムネイルの色
 * @param props.art・seed サムネイルの絵柄（模様は記事の波）
 */
export function ThumbRow({
  href,
  title,
  meta,
  mark,
  color,
  art,
  seed,
}: {
  href: string;
  title: ReactNode;
  meta?: ReactNode;
  mark: ReactNode;
  color?: string;
  art?: ArtMotif;
  seed?: number;
}) {
  return (
    <SmartLink href={href} className={`group flex items-center gap-4 rounded-xl py-3 ${FOCUS}`}>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 block leading-snug font-bold text-ink group-hover:underline">{title}</span>
        {meta && <span className="mt-1 block text-xs text-sub">{meta}</span>}
      </span>
      <Thumb mark={mark} color={color} art={art} kind="article" seed={seed} small className="size-[4.5rem] shrink-0 !p-2" />
    </SmartLink>
  );
}

/**
 * マイページのいちばん上の、丸い印と名前の行（note のマイページのアバターの行の形）。
 * 印は、表示名かメールアドレスの頭の1文字（メールアドレスを画面に全部は出さない）。
 *
 * @param props.initial 丸の中の1文字（なければ人のアイコン）
 * @param props.name 名前の行（例「マイページ」）
 * @param props.sub 小さな補足（例「ログイン中」）
 * @param props.href 押したときの移動先（例 アカウントの設定）。省略すると押せない行
 */
export function ProfileHeader({ initial, name, sub, href }: { initial?: string; name: ReactNode; sub?: ReactNode; href?: string }) {
  const body = (
    <>
      <span
        aria-hidden="true"
        className="flex size-14 shrink-0 items-center justify-center rounded-full bg-navy text-2xl font-bold text-white ring-4 ring-[color-mix(in_srgb,var(--color-brand-accent)_35%,transparent)]"
      >
        {initial ? initial : <Icon name="user" size={28} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-lg font-bold text-ink">{name}</span>
        {sub && <span className="block truncate text-sm text-sub">{sub}</span>}
      </span>
      {href && <Icon name="chevron" size={22} className="text-sub" />}
    </>
  );
  return href ? (
    <SmartLink href={href} className={`flex min-h-16 items-center gap-4 rounded-2xl ${FOCUS}`}>
      {body}
    </SmartLink>
  ) : (
    <div className="flex min-h-16 items-center gap-4">{body}</div>
  );
}

/** 丸い枠のボタン1つ分（PillLinks） */
export type PillLink = { href: string; label: string; icon?: IconName; testId?: string };

/**
 * 丸い枠のボタンを横に並べる（note のマイページの「アカウント設定」などのボタンの形）。
 * @param props.items ボタンの一覧（2つくらい）
 */
export function PillLinks({ items }: { items: PillLink[] }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {items.map((it) => (
        <SmartLink
          key={it.href}
          href={it.href}
          testId={it.testId}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-line bg-paper px-3 text-sm font-bold text-ink hover:bg-bg ${FOCUS}`}
        >
          {it.icon && <Icon name={it.icon} size={18} />}
          {it.label}
        </SmartLink>
      ))}
    </div>
  );
}

/**
 * 数字の行（note のマイページの「P 0 ＞」の行の形）。左にアイコンと数字、右に小さな札。
 *
 * @param props.icon アイコン
 * @param props.label 数字の名前（例「連続学習」）
 * @param props.value 数字（例「12日」）
 * @param props.badge 右の札（例「今日は済み」）
 * @param props.badgeTone 札の色（done ＝ 済み〈緑〉、todo ＝ まだ〈灰色〉）
 * @param props.testId テストの目印
 */
export function StatRow({
  icon,
  label,
  value,
  badge,
  badgeTone = "todo",
  testId,
}: {
  icon: IconName;
  label: ReactNode;
  value: ReactNode;
  badge?: ReactNode;
  badgeTone?: "done" | "todo";
  testId?: string;
}) {
  return (
    <div className="flex min-h-14 items-center gap-3 border-y border-line/70 py-2" data-testid={testId}>
      <Icon name={icon} size={24} className="text-[var(--color-brand-accent)]" />
      <span className="text-sm text-sub">{label}</span>
      <span className="num-display text-2xl text-ink">{value}</span>
      {badge && (
        <span
          className={`ml-auto rounded-full px-3 py-1 text-xs font-bold ${
            /*
              「今日は済み」の札は、緑の地に紙の色の文字（2026-12-14）。前の「うすい緑の地に緑の文字」は、
              背景が灰色（--color-bg）の画面では文字との差が 4.5:1（読みやすさの目安）に届かなかった。
              明るい表示：白の文字と緑 #177a42 で約 5.4:1。暗い表示：紙の色 #191d25 と緑 #5cc98d で約 8:1
            */
            badgeTone === "done" ? "bg-ok text-paper" : "border border-line bg-paper text-sub"
          }`}
        >
          {badge}
        </span>
      )}
    </div>
  );
}

/** 文字と「＞」だけの行1つ分（LinkList） */
export type LinkListItem = {
  href?: string;
  label: ReactNode;
  icon?: IconName;
  /** 押したときの動き（ログアウトなど、移動ではないもの）。href とどちらか一方 */
  action?: ReactNode;
  testId?: string;
};

/**
 * 文字と右の「＞」だけの行の一覧（note のマイページの下の「購入した記事 ＞」の一覧の形）。
 * 行と行の間に線は引かず、行の高さを広く（56px）取る。まとまり（groups）の間にだけ、細い線を引く。
 *
 * @param props.groups まとまりの一覧（それぞれ行の一覧）
 * @param props.label 一覧の名前（読み上げ用。<nav aria-label>）
 */
export function LinkList({ groups, label }: { groups: LinkListItem[][]; label: string }) {
  return (
    <nav aria-label={label}>
      {groups.map((items, gi) => (
        <ul key={gi} className={gi > 0 ? "mt-2 border-t border-line/70 pt-2" : ""}>
          {items.map((it, i) => (
            <li key={i}>
              {it.action ? (
                it.action
              ) : (
                <SmartLink href={it.href ?? "/"} testId={it.testId} className={`${LINK_ROW} ${FOCUS}`}>
                  {it.icon && <Icon name={it.icon} size={22} className="text-sub" />}
                  {/* 長い名前（「AWS 認定 AI プラクティショナーの記録」など）は、2行まで折り返し、それより長いときだけ「…」にする */}
                  <span className="line-clamp-2 min-w-0 flex-1 leading-snug">{it.label}</span>
                  <Icon name="chevron" size={20} className="text-sub" />
                </SmartLink>
              )}
            </li>
          ))}
        </ul>
      ))}
    </nav>
  );
}

/** LinkList の行の見た目（ログアウトのボタンなど、リンクでない行にも同じ見た目を付けられるように出しておく） */
export const LINK_ROW = "flex min-h-14 w-full items-center gap-3 rounded-xl px-1 text-left text-[16px] font-bold text-ink hover:bg-bg";

/**
 * 設定の行のまとまり（note の設定の画面の「ソーシャル連携」などの帯の形）。
 * 見出しは、行より一段暗い背景の帯に、小さめの灰色の文字で出す。
 *
 * @param props.title まとまりの見出し
 * @param props.children 行（SettingsRow）
 * @param props.testId テストの目印
 */
export function SettingsGroup({ title, children, testId }: { title: ReactNode; children: ReactNode; testId?: string }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-line/70 bg-paper" data-testid={testId}>
      <h2 className="bg-bg px-4 py-2 text-xs font-bold tracking-wide text-sub">{title}</h2>
      <ul className="divide-y divide-line/70 pl-4">{children}</ul>
    </section>
  );
}

/**
 * 設定の行。左に項目の名前、右に今の値（灰色・長ければ「…」で切る）と「＞」。
 * href があれば押せる行（その項目の変更へ）、なければ見るだけの行。
 *
 * @param props.label 項目の名前
 * @param props.value 今の値
 * @param props.href 変更の画面・場所（"#password" のようなページの中の場所でもよい）
 * @param props.danger 赤い文字の行（アカウントの削除など）
 * @param props.testId テストの目印
 */
export function SettingsRow({
  label,
  value,
  href,
  danger = false,
  testId,
}: {
  label: ReactNode;
  value?: ReactNode;
  href?: string;
  danger?: boolean;
  testId?: string;
}) {
  const body = (
    <>
      <span className={`shrink-0 font-bold ${danger ? "text-ng" : "text-ink"}`}>{label}</span>
      {value !== undefined && <span className="ml-auto min-w-0 truncate text-right text-sm text-sub">{value}</span>}
      {href && <Icon name="chevron" size={20} className={`shrink-0 text-sub ${value === undefined ? "ml-auto" : ""}`} />}
    </>
  );
  return (
    <li data-testid={testId}>
      {href ? (
        href.startsWith("#") ? (
          <a href={href} className={`flex min-h-14 items-center gap-3 pr-4 hover:bg-bg ${FOCUS}`}>
            {body}
          </a>
        ) : (
          <SmartLink href={href} className={`flex min-h-14 items-center gap-3 pr-4 hover:bg-bg ${FOCUS}`}>
            {body}
          </SmartLink>
        )
      ) : (
        <div className="flex min-h-14 items-center gap-3 pr-4">{body}</div>
      )}
    </li>
  );
}

/**
 * 上に残る、すりガラスの題の帯（スマホの見た目のときだけ。note のマイページの「マイページ」の帯の形）。
 * 下へスクロールしても、ページの題と右上のボタン（設定など）が上に残る。
 * すりガラス（backdrop-filter）に対応していないブラウザでは、透けない紙の色になる（mobile.css の .title-bar）。
 *
 * @param props.title 真ん中に出す題（ページの h1 とは別。見た目だけの帯なので、読み上げでは h1 を読む）
 * @param props.backHref 左の「＜」戻るボタンの移動先（省略すると出さない）
 * @param props.backLabel 戻るボタンの読み上げの名前
 * @param props.action 右上に置くもの（歯車のボタンなど）
 */
export function TitleBar({
  title,
  backHref,
  backLabel = "戻る",
  action,
}: {
  title: ReactNode;
  backHref?: string;
  backLabel?: string;
  action?: ReactNode;
}) {
  return (
    <div className="title-bar sticky top-0 z-30 -mx-4 mb-4 hidden grid-cols-[3rem_1fr_3rem] items-center px-2 py-1.5 mob:grid">
      <span>
        {backHref && (
          <SmartLink href={backHref} className={`flex size-11 items-center justify-center rounded-full border border-line/70 bg-paper text-ink ${FOCUS}`}>
            <Icon name="back" size={22} />
            <span className="sr-only">{backLabel}</span>
          </SmartLink>
        )}
      </span>
      <p className="truncate text-center font-bold text-ink" aria-hidden="true">
        {title}
      </p>
      <span className="flex justify-end">{action}</span>
    </div>
  );
}

/**
 * 丸いアイコンのボタン（題の帯の右上の歯車など）。
 *
 * @param props.href 移動先
 * @param props.icon アイコン
 * @param props.label 読み上げの名前（例「アカウントの設定」）
 * @param props.testId テストの目印
 */
export function RoundIconLink({ href, icon, label, testId }: { href: string; icon: IconName; label: string; testId?: string }) {
  return (
    <SmartLink href={href} testId={testId} className={`flex size-11 items-center justify-center rounded-full border border-line/70 bg-paper text-ink hover:bg-bg ${FOCUS}`}>
      <Icon name={icon} size={22} />
      <span className="sr-only">{label}</span>
    </SmartLink>
  );
}
