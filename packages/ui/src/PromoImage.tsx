"use client";
/*
  ================================================================
  PromoImage：差し込む枠の、商品の画像（Amazon などの画像のサーバーから読む。2026-12-07）
  ================================================================
  開発者の決定（2026-12-07「商品の画像入れる」→「Amazon の画像を出す」）で、本などの画像を出せるようにした部品です。
  画像は、Amazon の Creators API（Amazon が商品の情報を渡すしくみ）で取った、Amazon の画像のサーバー（m.media-amazon.com）の URL を使います。
  表紙を自分のサイトに置くことは、出版社の許可がないとできないため（openBD で許可のある表紙は、2026-12-07 の時点で0冊）。

  ■ 外へ送るものを、できるだけ少なくする
    画像を外のサーバーから読むと、そのサーバーに「この人（の IP アドレス）が画像を読んだ」ことが伝わります。そこで、
    - 見せているカード（PromoRotator.tsx の PromoShownContext が true）の画像だけを読む（見えない候補の画像は読まない）
    - loading="lazy" ＝ 画面に近づいてから読む（記事の最後まで読まない人には、読まない）
    - referrerPolicy="no-referrer" ＝ 「どのページから画像を読んだか」（リファラー）を送らない
    プライバシーポリシーの5章は、画像を使っているとき（config.ts の PROMO_USES_REMOTE_IMAGES）だけ、このことを書く文に変わります。

  ■ 読めなかったとき
    広告をブロックする機能などで画像が読めなかったときは、代わりの部品（試験の色と絵柄のサムネイル）を出します。
    サーバーで作った HTML の画像は、ブラウザの React が動き出す前に読み終わる（失敗する）ことがあり、そのときは onError が届きません。
    そこで、動き出したあとにも「読み終わっているのに幅が 0（＝失敗）」かを確かめます（useEffect）。
*/

import { useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { PromoShownContext } from "./PromoRotator";

/**
 * 商品の画像。見せていないとき・読めなかったときは、代わりの部品（fallback）を出す。
 *
 * @param props.src 画像の URL（config.ts の isAllowedRemoteImage で確かめたものだけを渡す）
 * @param props.fallback 代わりに出す部品（サムネイル）
 * @param props.className 画像の大きさなどのクラス（代わりの部品と同じ大きさにして、入れかわっても高さが変わらないように）
 */
export function PromoImage({ src, fallback, className = "" }: { src: string; fallback: ReactNode; className?: string }) {
  const shown = useContext(PromoShownContext);
  const [failed, setFailed] = useState(false);
  // useRef ＝ 描き直しても変わらない入れ物。ここでは画像の要素そのものを入れて、読み終わったかを調べる
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    // complete ＝ 読み込みが終わった（成功か失敗）。naturalWidth が 0 なら、失敗している
    // eslint-disable-next-line react-hooks/set-state-in-effect -- React が動く前に失敗した画像は onError が届かないので、ここで1度だけ確かめる
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [shown]);

  if (!shown || failed) return <>{fallback}</>;
  return (
    // 飾りなので alt="" で読み上げない（商品の名前は、となりの文字にある）
    // eslint-disable-next-line @next/next/no-img-element -- 外の画像サーバーの画像を1枚。next/image を通すと、このサイトのサーバーが画像を取りに行く形になるため使わない
    <img
      ref={ref}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`bg-white object-contain ${className}`}
      data-testid="promo-image"
    />
  );
}
