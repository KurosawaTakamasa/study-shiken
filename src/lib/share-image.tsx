/*
  ================================================================
  SNS シェアの結果カードの画像（M12。docs/spec/03-features.md 7章）
  ================================================================
  /share/<カードの ID>/image（src/app/share/[shareId]/image/route.tsx）が返す PNG の中身です。
  この画像は、次の2つに使います。
    - シェアのページ（/share/<ID>）の OGP 画像。X に URL を貼ると、この画像つきのカードが出る
    - 結果画面の「画像を保存（Instagram 用）」で保存・共有する画像

  大きさは 1200×630（X の大きい画像つきカードの比率）。Instagram 用も同じ横長の1種類だけにする
  （2026-11-23 開発者の決定。縦長は作らない）。

  ■ 入れるもの・入れないもの
    入れる：モード、得点（模擬試験）か正解数（練習）、正答率、連続学習日数、受験日まであと何日、サイトの名前と URL
    入れない：名前・メールアドレスなどの個人情報（カードはだれでも見られるため）

  ImageResponse・Satori の決まり（並べ方は flex だけ、style に直接書く）と、日本語のフォントを同梱する理由は、
  src/lib/og-image.tsx の説明と同じです。フォントは JIS 第1水準の漢字をすべて含むので、ここの文言の漢字は表示できます。
*/

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { SITE_NAME, SITE_ORIGIN } from "../../shared/brand";
import {
  correctRate,
  SHARE_IMAGE_SIZE,
  SHARE_MODE_LABEL,
  shareMaxScore,
  type ShareCardContent,
} from "../../shared/share-card";

/** 色（src/app/globals.css の @theme と同じ値。og-image.tsx と合わせる） */
const COLOR = {
  navy: "#1f3a68",
  bg: "#eef1f5",
  paper: "#ffffff",
  ink: "#1a1a1a",
  sub: "#5b6470",
  line: "#c9d1dc",
  accent: "#e8833a",
};

/*
  フォントを読む（src/lib/sns-image.tsx と同じやり方）。
  1回読んだら、その結果を覚えておき、2回目からは読み直しません。
  関数の中で読むのは、カードが見つからないとき（404）には読まずに済ませるためです。
*/
let fontsPromise: Promise<{ regular: Buffer; bold: Buffer }> | null = null;
function loadFonts() {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      readFile(join(process.cwd(), "src/assets/fonts", "NotoSansJP-Regular-og.ttf")),
      readFile(join(process.cwd(), "src/assets/fonts", "NotoSansJP-Bold-og.ttf")),
    ]).then(([regular, bold]) => ({ regular, bold }));
  }
  return fontsPromise;
}

/**
 * 右側に並べる小さな札（「連続学習 3日」など）。
 *
 * @param props.label 上の小さな文字
 * @param props.value 下の大きな文字（数字）
 * @param props.unit 数字のあとの単位
 */
function Tile({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 300,
        padding: "18px 28px",
        marginBottom: 20,
        borderRadius: 16,
        background: COLOR.paper,
        border: `3px solid ${COLOR.line}`,
      }}
    >
      <div style={{ display: "flex", fontSize: 26, color: COLOR.sub }}>{label}</div>
      <div style={{ display: "flex", alignItems: "baseline", color: COLOR.navy }}>
        <span style={{ fontSize: 64, fontWeight: 700 }}>{value}</span>
        <span style={{ fontSize: 30, fontWeight: 700, marginLeft: 6 }}>{unit}</span>
      </div>
    </div>
  );
}

/**
 * 結果カードの画像（PNG）を作って返す。
 *
 * @param card カードの中身（DB の ShareCard から読み、parseShareCard で確かめたもの）
 * @returns ImageResponse（画像の Response。Route Handler がそのまま返す）
 */
export async function renderShareImage(card: ShareCardContent): Promise<ImageResponse> {
  const fonts = await loadFonts();
  const maxScore = shareMaxScore(card.mode);
  const rate = correctRate(card.correctCount, card.total);
  const isMock = card.mode === "mock" && card.score !== null && maxScore !== null;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: COLOR.bg,
          fontFamily: "Noto Sans JP",
          color: COLOR.ink,
        }}
      >
        {/* 上の紺の帯：サイトの名前と試験の名前 */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: 90,
            padding: "0 56px",
            background: COLOR.navy,
            color: COLOR.paper,
          }}
        >
          <div style={{ display: "flex", fontSize: 38, fontWeight: 700, letterSpacing: 2 }}>{SITE_NAME}</div>
          <div style={{ display: "flex", fontSize: 28 }}>基本情報技術者試験 科目B</div>
        </div>

        {/* 本体：左に得点、右に連続学習日数・受験日までの日数 */}
        <div style={{ display: "flex", flex: 1, alignItems: "center", padding: "0 56px" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            {/* モードの札（オレンジ） */}
            <div style={{ display: "flex" }}>
              <div
                style={{
                  display: "flex",
                  padding: "6px 26px",
                  borderRadius: 999,
                  background: COLOR.accent,
                  color: COLOR.paper,
                  fontSize: 32,
                  fontWeight: 700,
                }}
              >
                {`${SHARE_MODE_LABEL[card.mode]}の結果`}
              </div>
            </div>

            {/* 大きな数字：模擬試験は得点、練習は正解数 */}
            {isMock ? (
              <div style={{ display: "flex", alignItems: "baseline", marginTop: 8, color: COLOR.navy }}>
                <span style={{ fontSize: 170, fontWeight: 700, lineHeight: 1.1 }}>{String(card.score)}</span>
                <span style={{ fontSize: 56, fontWeight: 700, marginLeft: 12 }}>点</span>
                <span style={{ fontSize: 36, color: COLOR.sub, marginLeft: 16 }}>{`/ ${maxScore}点`}</span>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "baseline", marginTop: 8, color: COLOR.navy }}>
                <span style={{ fontSize: 170, fontWeight: 700, lineHeight: 1.1 }}>{String(card.correctCount)}</span>
                <span style={{ fontSize: 56, fontWeight: 700, marginLeft: 12 }}>問正解</span>
                <span style={{ fontSize: 36, color: COLOR.sub, marginLeft: 16 }}>{`/ ${card.total}問`}</span>
              </div>
            )}

            <div style={{ display: "flex", marginTop: 4, fontSize: 36 }}>
              {isMock
                ? `正答率 ${rate}%（${card.total}問中${card.correctCount}問正解）`
                : `正答率 ${rate}%`}
            </div>
          </div>

          {/* 右側の札。どちらもない（ゲスト・未設定）ときは、サイトの案内を出す */}
          <div style={{ display: "flex", flexDirection: "column" }}>
            {card.streak !== null && <Tile label="連続学習" value={String(card.streak)} unit="日" />}
            {card.daysToExam !== null && <Tile label="受験日まで あと" value={String(card.daysToExam)} unit="日" />}
            {card.streak === null && card.daysToExam === null && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  width: 300,
                  padding: "24px 28px",
                  borderRadius: 16,
                  background: COLOR.paper,
                  border: `3px solid ${COLOR.line}`,
                  fontSize: 30,
                  fontWeight: 700,
                  color: COLOR.navy,
                  lineHeight: 1.5,
                }}
              >
                <span>本番CBTに近い画面で</span>
                <span>全問無料で練習</span>
              </div>
            )}
          </div>
        </div>

        {/* 下の帯：URL */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            height: 70,
            padding: "0 56px",
            borderTop: `4px solid ${COLOR.accent}`,
            background: COLOR.paper,
            fontSize: 28,
            color: COLOR.sub,
          }}
        >
          {SITE_ORIGIN.replace("https://", "")}
        </div>
      </div>
    ),
    {
      ...SHARE_IMAGE_SIZE,
      // fontFamily の "Noto Sans JP" に、太さごとのファイルを結び付ける
      fonts: [
        { name: "Noto Sans JP", data: fonts.regular, weight: 400, style: "normal" },
        { name: "Noto Sans JP", data: fonts.bold, weight: 700, style: "normal" },
      ],
    },
  );
}
