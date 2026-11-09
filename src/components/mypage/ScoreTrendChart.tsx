/*
  ================================================================
  ScoreTrendChart：模擬試験の得点の推移グラフ（マイページ）
  ================================================================
  docs/spec/03-features.md 4-2 の「模擬試験の得点推移グラフ（600点の合格ラインを線で表示）」です。

  グラフのライブラリは使わず、SVG で描いています。
    - SVG（Scalable Vector Graphics）は、線・点・文字を「座標」で指定して絵を描く、HTML の仲間の書き方です。
      拡大・縮小しても絵がぼやけません。
    - viewBox="0 0 360 220" は「この絵の中では、横 360・縦 220 の座標で描く」という指定です。
      実際の表示の大きさは CSS（w-full）で決まり、座標は自動で拡大・縮小されます。
      そのため、パソコンでもスマホ（幅 375px）でも、画面の横幅に合わせて伸び縮みします。
  ライブラリを使わないのは、読み込むファイルを増やさないためと、
  「座標を計算して線を引く」というしくみを、コードを読んで学べるようにするためです。

  状態（useState）もイベント（onClick など）も使わない、受け取った値を表示するだけの部品です。
  そのため "use client" を付けておらず、サーバーコンポーネントからもクライアントコンポーネントからも使えます。

  色だけで意味を伝えないようにしています（色の見分けがつきにくい人もいるため）。
  合格ラインは「破線」と「合格ライン 600点」という文字の両方で示します。
*/

import type { MyStats } from "../../../shared/types/mypage";
import { SCORING_RULES } from "../../../shared/grading";

/* ---------- グラフの大きさと余白（viewBox の座標の単位） ---------- */

const WIDTH = 360; //         絵全体の横幅
const HEIGHT = 220; //        絵全体の高さ
const LEFT = 40; //           左の余白（縦軸の目盛りの数字を書く場所）
const RIGHT = 16; //          右の余白（最後の点の数字がはみ出さないように）
const TOP = 20; //            上の余白（1000点近くの点の数字を書く場所）
const BOTTOM = 30; //         下の余白（横軸の日付を書く場所）
const PLOT_W = WIDTH - LEFT - RIGHT; //  線を描く部分の横幅
const PLOT_H = HEIGHT - TOP - BOTTOM; // 線を描く部分の高さ

/*
  得点の上限と合格ライン。数字を直接書かず、採点のルール（shared/grading.ts）から読みます。
  配点を変えたときに、グラフだけ古い値のまま、ということが起きないようにするためです。
*/
const MOCK_RULE = SCORING_RULES.mock;
const MAX_SCORE = MOCK_RULE.kind === "points" ? MOCK_RULE.maxScore : 1000;
const PASS_LINE = MOCK_RULE.kind === "points" ? MOCK_RULE.passLine : 600;

/** 縦軸の目盛り（0・200・…・1000） */
const Y_TICKS = [0, 200, 400, 600, 800, 1000].filter((t) => t <= MAX_SCORE);

/** 横軸の日付を、最大でいくつまで書くか（多すぎると文字が重なって読めないため） */
const MAX_X_LABELS = 6;

/** 各点の上に得点の数字を書くのは、点がこの数以下のときだけ（多いときは最後の点だけ） */
const MAX_SCORE_LABELS = 8;

/**
 * 日付を「11/9」の形にする。
 *
 * timeZone を Asia/Tokyo に固定しているのは、サーバー（Lambda や Amplify Hosting は UTC で動く）と
 * 利用者のブラウザ（日本時間）で日付がずれないようにするためです。
 * 例えば日本時間の 11/9 午前8時は、UTC ではまだ 11/8 です。
 *
 * @param iso ISO 形式の日時（例："2026-11-08T23:00:00.000Z"）
 * @returns 「月/日」の文字列（例："11/9"）
 */
function formatMonthDay(iso: string): string {
  return new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric" }).format(
    new Date(iso),
  );
}

/**
 * 日付を「2026/11/9」の形にする（読み上げ用の表で使う。年もあると分かりやすいため）。
 *
 * @param iso ISO 形式の日時
 * @returns 「年/月/日」の文字列
 */
function formatFullDate(iso: string): string {
  return new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", dateStyle: "medium" }).format(new Date(iso));
}

/**
 * 得点を、SVG の縦の座標（y）に変える。
 * SVG の y は「上が 0、下に行くほど大きい」ので、得点が高いほど y を小さく（上に）します。
 *
 * @param score 得点（0〜MAX_SCORE。範囲の外の値は端にそろえる）
 * @returns y 座標
 */
function scoreToY(score: number): number {
  const clamped = Math.min(Math.max(score, 0), MAX_SCORE);
  return TOP + PLOT_H * (1 - clamped / MAX_SCORE);
}

/**
 * 何回目の受験かを、SVG の横の座標（x）に変える。
 * 横軸は「日付の間隔」ではなく「受験の順」で等間隔に並べます。
 * 日付の間隔で並べると、続けて受けた回が重なって読めなくなるためです。
 *
 * @param index 0 から数えた順番（古い順）
 * @param count 点の数
 * @returns x 座標（点が1つだけのときは真ん中）
 */
function indexToX(index: number, count: number): number {
  if (count <= 1) return LEFT + PLOT_W / 2;
  return LEFT + (PLOT_W * index) / (count - 1);
}

/**
 * 模擬試験の得点の推移を、折れ線グラフで表示する。
 *
 * @param props.points 模擬試験の得点（古い順）。各点は { attemptId, submittedAt, score, title }
 * @returns グラフ（0件のときは「まだ模擬試験の記録がありません」という文）
 */
export function ScoreTrendChart({ points }: { points: MyStats["mockTrend"] }) {
  if (points.length === 0) {
    return <p className="text-sm text-sub">まだ模擬試験の記録がありません</p>;
  }

  const count = points.length;
  const latest = points[count - 1];

  // 各点の座標を先に計算しておく（線・点・数字・日付で同じ座標を使うため）
  const coords = points.map((p, i) => ({ ...p, x: indexToX(i, count), y: scoreToY(p.score) }));

  /*
    横軸の日付の間引き。最新の回から数えて step 回ごとに日付を書きます。
    最新から数えるのは、いちばん見たい「最新の回」の日付が必ず書かれるようにするためです。
  */
  const step = Math.ceil(count / MAX_X_LABELS);
  const showDate = (i: number) => (count - 1 - i) % step === 0;
  const showScore = (i: number) => count <= MAX_SCORE_LABELS || i === count - 1;

  /*
    折れ線の座標を "x1,y1 x2,y2 …" の形の文字列にします。
    <polyline> は、points に並べた座標を順に直線でつなぐ SVG の部品です。
  */
  const linePoints = coords.map((c) => `${c.x},${c.y}`).join(" ");

  const passY = scoreToY(PASS_LINE);
  const summary = `模擬試験の得点の推移（${count}回分）。最新は${latest.score}点。合格ラインは${PASS_LINE}点`;

  /*
    数字の文字に白いふち取りを付ける設定。
    paint-order="stroke" は「ふち（stroke）を先に塗り、その上に文字を塗る」指定で、
    線と文字が重なっても文字が読めるようにします。
  */
  const halo = { paintOrder: "stroke", stroke: "white", strokeWidth: 3, strokeLinejoin: "round" } as const;

  return (
    <figure className="m-0">
      {/*
        role="img" と aria-label：読み上げソフト（スクリーンリーダー）に「これは1枚の絵で、内容はこうです」と伝えます。
        role="img" を付けると、SVG の中の文字（目盛りの数字など）は1つずつ読み上げられなくなります。
        各回の得点は、下の見えない表（sr-only）で伝えます。
      */}
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full"
        role="img"
        aria-label={summary}
        fontFamily="inherit"
      >
        {/* 縦軸の目盛り（横に引く薄い線と、左の数字） */}
        {Y_TICKS.map((t) => (
          <g key={t}>
            <line
              x1={LEFT}
              x2={WIDTH - RIGHT}
              y1={scoreToY(t)}
              y2={scoreToY(t)}
              stroke="var(--color-line)"
              strokeWidth={1}
            />
            <text
              x={LEFT - 6}
              y={scoreToY(t)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={11}
              fill="var(--color-sub)"
            >
              {t}
            </text>
          </g>
        ))}

        {/* 合格ライン（破線＋文字）。strokeDasharray="6 4" は「6 描いて 4 あける」をくり返す破線の指定 */}
        <line
          x1={LEFT}
          x2={WIDTH - RIGHT}
          y1={passY}
          y2={passY}
          stroke="var(--color-ok)"
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
        <text
          x={WIDTH - RIGHT}
          y={passY + 13}
          textAnchor="end"
          fontSize={11}
          fill="var(--color-ok)"
          fontWeight="bold"
          {...halo}
        >
          合格ライン {PASS_LINE}点
        </text>

        {/* 点が2つ以上のときだけ線でつなぐ（1つのときは点だけ） */}
        {count >= 2 && (
          <polyline
            points={linePoints}
            fill="none"
            stroke="var(--color-navy)"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        )}

        {coords.map((c, i) => (
          <g key={c.attemptId}>
            {/* 各回の点 */}
            <circle cx={c.x} cy={c.y} r={4} fill="var(--color-navy)" stroke="white" strokeWidth={1.5} />

            {/* 点の上の得点の数字 */}
            {showScore(i) && (
              <text
                x={c.x}
                y={c.y - 9}
                textAnchor="middle"
                fontSize={11}
                fontWeight="bold"
                fill="var(--color-navy)"
                {...halo}
              >
                {c.score}
              </text>
            )}

            {/* 横軸の日付 */}
            {showDate(i) && (
              <text x={c.x} y={HEIGHT - 10} textAnchor="middle" fontSize={11} fill="var(--color-sub)">
                {formatMonthDay(c.submittedAt)}
              </text>
            )}
          </g>
        ))}
      </svg>

      {/*
        読み上げソフト向けの表。sr-only は Tailwind のクラスで、
        「画面には見えないが、読み上げソフトには読まれる」状態にします。
        グラフの絵だけでは、目の見えない人に各回の得点が伝わらないためです。
      */}
      <table className="sr-only">
        <caption>模擬試験の得点の推移（古い順）</caption>
        <thead>
          <tr>
            <th scope="col">日付</th>
            <th scope="col">セット</th>
            <th scope="col">得点</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.attemptId}>
              <td>{formatFullDate(p.submittedAt)}</td>
              <td>{p.title}</td>
              <td>{p.score}点</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
