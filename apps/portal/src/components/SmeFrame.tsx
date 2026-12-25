import Link from "next/link";
import { Logo } from "@study-shiken/ui/Logo";
import { Icon } from "@study-shiken/ui/icons";
import { SiteFooter } from "@study-shiken/ui/SiteFooter";
import { BottomTabBar } from "@study-shiken/ui/BottomTabBar";
import {
  HEADER_BRAND_LINK,
  HEADER_INNER,
  HEADER_NAV_LINK,
} from "@study-shiken/ui/header-styles";
import { HeaderAuth } from "./HeaderAuth";
import { MobileMenu } from "./MobileMenu";
import { SITE_NAME, LEGAL_LINKS } from "@/lib/brand";
const exam = "中小企業診断士 第1次試験";
const nav = [
  { href: "/sme#mock", label: "模擬試験", icon: "exam" as const },
  { href: "/sme#practice", label: "練習", icon: "practice" as const },
  { href: "/sme#single", label: "1問ずつ", icon: "retry" as const },
  { href: "/sme/articles", label: "試験対策記事", icon: "history" as const },
];
export function SmeHeader() {
  return (
    <header className="site-header safe-x relative" data-sme-header="">
      <div
        className={
          HEADER_INNER +
          " max-w-5xl gap-x-4 gap-y-0 mob:flex-nowrap mob:gap-x-3"
        }
      >
        <Link href="/sme" className={HEADER_BRAND_LINK}>
          <Logo
            tone="onDark"
            siteName={SITE_NAME}
            examName={exam}
            examNameShort="中小企業診断士/1次試験"
          />
        </Link>
        <nav
          aria-label="出題モード"
          className="order-last -ml-2.5 flex w-[calc(100%+0.625rem)] flex-wrap gap-x-1 text-[15px] font-bold mob:hidden sm:text-base lg:order-none lg:ml-0 lg:w-auto"
        >
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={HEADER_NAV_LINK + " gap-1.5 whitespace-nowrap"}
            >
              <Icon name={n.icon} size={18} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 text-sm whitespace-nowrap mob:hidden sm:gap-3">
          <HeaderAuth />
        </div>
        <MobileMenu nav={nav} />
      </div>
    </header>
  );
}
export function SmeFooter() {
  return (
    <>
      <BottomTabBar
        items={[
          { href: "/sme", label: "ホーム", icon: "home" },
          { href: "/sme#mock", label: "問題", icon: "grid" },
          { href: "/sme/articles", label: "記事", icon: "bell" },
          { href: "/mypage", label: "マイページ", icon: "user" },
        ]}
      />
      <SiteFooter
        siteName={SITE_NAME}
        examName={exam}
        examId="sme"
        portalHref="/"
        className="safe-bottom"
        links={[
          { href: "/sme/articles", label: "試験対策記事" },
          { href: "/sme#practice", label: "科目別の練習" },
          { href: "/sme#years", label: "年度別の過去問" },
          { href: "/about", label: "運営者について" },
          ...LEGAL_LINKS.map((l) => ({ ...l, external: true })),
        ]}
        disclaimer="本サイトは中小企業診断士試験の実施機関とは関係ありません。"
      />
    </>
  );
}
