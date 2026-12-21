#!/usr/bin/env python3
"""
================================================================
Claude Duet で作った AWS（SAA・CLF・DVA）の問題を、このサイトの body・key の形にする（DI-1）
================================================================
計画は docs/spec/24-duet-import.md。元のデータは docs/import/duet-2026-12-21/<試験>-500.json（読むだけ。直さない）。

使い方（リポジトリのいちばん上で。-I は「今のフォルダの .py を読み込まない」安全のための印）：
  python3 -I packages/cert-content/scripts/import-duet-aws.py analyze saa <出力のフォルダ>
      … 今ある問題との似ている度合い（重なりの候補）を調べ、判定の担当に渡すファイルを書く
  python3 -I packages/cert-content/scripts/import-duet-aws.py write saa
      … 判定（apps/saa/content/verify/duet-import/decisions.json）に従って、問題・図・バッチ・記録を書く
  python3 -I packages/cert-content/scripts/import-duet-aws.py write dva
      … DVA（2026-12-21 に足した。docs/spec/25-aws-dva.md）。今ある問題がないので dva-0001・dva-b01 から。
        元の解説の形が SAA・CLF と違う（項目に分かれている）ので、convert の dva の分岐と dva_〜 の関数で変換する。
        判定には SAA・CLF の項目に加え、dropChoice（3つ選ぶ問題の正解を1つ取り除く）・choiceEdit・noteEdit・summary を使える。
        factSources には、元の refs を開いて確かめた URL を判定の担当が書く。

■ なぜ2段階に分けるのか
  「今ある問題と重なるか」「試験の範囲の中か」は、文字が似ているかだけでは決められず、人（判定の担当）が読んで決める。
  そこで analyze で候補を出し、判定を decisions.json に書いてもらい、write はその判定どおりに機械的に書く。
  判定をファイルに残すので、あとから「なぜ外したか」を読み返せ、write を何度やり直しても同じ結果になる（冪等＝何度やっても同じ）。

■ 変換の決まり（docs/spec/13-aws-clf-saa.md 5-1、スキル kamokub-cert-question-author）
  - 句読点は「，」「。」にそろえる（元は「、」「？」）。複数選択の問題文は「（2つ選択）」で終える。
  - status はすべて draft（検証は別の担当が、正解を見ずに解いて確かめる。DI-2）。
  - 解説の HTML は、解説の部品（p・ul・table・terms・flow・figure・point）にする。HTML のタグは残さない。太字は **。
  - 図（SVG）は apps/<試験>/public/figures/<試験>/<問題ID>.svg に書き、解説の figure の部品から <img> で出す。
    SVG の中の script・外へのリンク・on〜 の属性（クリックなどで動くプログラム）は取り除く（CLAUDE.md のルール7の考え方）。
  - 元の解説には出典の URL がない。形式チェックが factCheck（公式の URL）を求めるので、
    いちばん似ている今の問題が使っている公式の URL を「調べる入口」として入れる。数値などの確認は検証の担当がする（記録に書く）。
"""

from __future__ import annotations

import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

# このファイルは packages/cert-content/scripts/ にあるので、3つ上がリポジトリのいちばん上
REPO = Path(__file__).resolve().parents[3]
SRC_DIR = REPO / "docs" / "import" / "duet-2026-12-21"
# factCheck に書く日（変換した日）
CHECKED_ON = "2026-12-21"
LABELS = "ABCDE"
# 1つのバッチの問題の数の目安（依頼：30〜40問ほど）
BATCH_SIZE = 35

# SAA の元の分野の名前 → 試験の分野の番号（packages/cert-core/src/exam-spec.ts の SAA の domains）
SAA_DOMAINS = {"secure": 1, "resilient": 2, "performance": 3, "cost": 4}
# DVA の「標準」の問題を basic にする問題文の長さの上（level_of を参照）
DVA_BASIC_MAX_LEN = 140
# 変換できる試験（DVA は 2026-12-21 に足した。docs/spec/25-aws-dva.md）
EXAMS = ("saa", "clf", "dva")


# ----------------------------------------------------------------
# 文字の整え方
# ----------------------------------------------------------------
def punct(s: str) -> str:
    """句読点を問題文・解説の決まり（「，」「。」）にそろえる。CLAUDE.md の「文章の書き方」"""
    return s.replace("、", "，")


def fix_question(q: str, multi: bool) -> str:
    """
    問題文を整える。
      - 「、」→「，」
      - 文末の「？」→「。」（今の問題は「どれか。」「どれですか。」の形）
      - 複数選択は「（2つ選択）」で終える（形式チェックの決まり）。SAA の元は「（2つ選択してください。）」
    """
    q = punct(q.strip())
    q = q.replace("（2つ選択してください。）", "（2つ選択）")
    q = re.sub(r"？(?=（2つ選択）$)", "。", q)
    q = re.sub(r"？$", "。", q)
    if multi and not q.endswith("（2つ選択）"):
        q += "（2つ選択）"
    return q


def question_html(q: str) -> tuple[str, dict | None]:
    """
    問題文の中の HTML（CLF の一部の問題）を、ふつうの文にする。
      - 何行もある <code>（IAM のポリシーの JSON など）→ 問題文の下のコードのかたまり（body の code）にして、問題文から外す
      - 1行の <code>（aws configure など）・<strong> → 中の文字だけ残す（問題文は文字だけで出すため）
      - <br> → 改行（画面は問題文の改行をそのまま出す。ExamRunner の whitespace-pre-wrap）
      - &lt; などの文字参照 → 元の文字
    戻り値は（問題文, コードのかたまり か None）。
    """
    import html as _html

    code = None
    m = re.search(r"<code>((?:(?!</code>).)*<br>(?:(?!</code>).)*)</code>", q, flags=re.S)
    if m:
        text = _html.unescape(m.group(1).replace("<br>", "\n")).replace(" ", " ")
        try:
            json.loads(text)
            lang = "json"
        except ValueError:
            lang = "text"
        code = {"lang": lang, "text": text.strip("\n")}
        q = q[: m.start()] + q[m.end() :]
    q = re.sub(r"<br\s*/?>", "\n", q)
    q = re.sub(r"</?(strong|b|code|em|small|span)[^>]*>", "", q)
    q = _html.unescape(q).replace(" ", " ")
    return q.strip(), code


def clean_space(s: str) -> str:
    """HTML の中の改行・続いた空白を1つの空白にする（日本語の文に、HTML の字下げの空白が混ざらないように）"""
    return re.sub(r"\s+", " ", s).strip()


# ----------------------------------------------------------------
# HTML を木（Node）にする
#   html.parser（Python に最初から入っている HTML の読み取り機）を使う。
#   SVG は html.parser に通すと属性の名前が小文字になり（viewBox → viewbox）壊れるので、
#   先に元の文字のまま取り出し、印（<svgref i="0">）に置きかえてから読む。
# ----------------------------------------------------------------
class Node:
    """HTML の要素1つ（タグの名前・属性・子どもの並び。子どもは Node か文字）"""

    def __init__(self, tag: str, attrs: dict[str, str]):
        self.tag = tag
        self.attrs = attrs
        self.children: list[Node | str] = []

    def classes(self) -> list[str]:
        return self.attrs.get("class", "").split()


VOID_TAGS = {"br", "img", "hr", "svgref"}


class TreeBuilder(HTMLParser):
    """HTML を Node の木にする。閉じ忘れのタグがあっても止まらないよう、閉じタグは開いている同じ名前まで戻って閉じる"""

    def __init__(self):
        super().__init__(convert_charrefs=True)  # &lt; などの文字参照を、元の文字（<）に戻して受け取る
        self.root = Node("root", {})
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        n = Node(tag, {k: (v or "") for k, v in attrs})
        self.stack[-1].children.append(n)
        if tag not in VOID_TAGS:
            self.stack.append(n)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Node(tag, {k: (v or "") for k, v in attrs}))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def parse_html(src: str) -> tuple[Node, list[str]]:
    """HTML を木にする。SVG は元の文字のまま別に取り出して返す（木の中では <svgref i="番号"> になる）"""
    svgs: list[str] = []

    def keep(m: re.Match) -> str:
        svgs.append(m.group(0))
        return f'<svgref i="{len(svgs) - 1}"></svgref>'

    src = re.sub(r"<svg\b.*?</svg>", keep, src, flags=re.S)
    b = TreeBuilder()
    b.feed(src)
    b.close()
    return b.root, svgs


def inline(n: Node | str, bold: bool = True) -> str:
    """
    要素の中の文字を1つの文にする。<strong>・<b> は太字の印 **…** にする（bold が False なら印を付けない）。
    <br> は空白にする。そのほかのタグ（<small>・<code>・<em> など）は、中の文字だけを残す。
    """
    if isinstance(n, str):
        return n
    if n.tag == "br":
        return " "
    inner = "".join(inline(c, bold) for c in n.children)
    if bold and n.tag in ("strong", "b") and inner.strip():
        return f"**{inner.strip()}**"
    return inner


def tidy(s: str) -> str:
    """inline の結果を整える（空白をまとめ、続いた太字 **a****b** を1つにし、句読点をそろえる）"""
    s = clean_space(s)
    s = s.replace("****", "")
    s = re.sub(r"\*\*\s*\*\*", " ", s)
    return punct(s)


def plain(s: str) -> str:
    """太字の印を外した文（key.explanation や図の代わりの文に使う）"""
    return s.replace("**", "")


# ----------------------------------------------------------------
# 表（<table>）→ 解説の table の部品
# ----------------------------------------------------------------
def table_rows(t: Node) -> tuple[list[list[str]], bool]:
    """表の行を、セルの文の並びにする。colspan は、1つめのセルに文、残りを空にして広げる。1行めが見出しかも返す"""
    rows: list[list[str]] = []
    first_is_head = False

    def walk(n: Node, in_head: bool):
        nonlocal first_is_head
        for c in n.children:
            if not isinstance(c, Node):
                continue
            if c.tag == "tr":
                cells: list[str] = []
                all_th = True
                for td in c.children:
                    if isinstance(td, Node) and td.tag in ("td", "th"):
                        all_th = all_th and td.tag == "th"
                        cells.append(tidy(inline(td)))
                        span = int(td.attrs.get("colspan", "1") or "1")
                        cells.extend([""] * (span - 1))
                if cells:
                    if not rows and (in_head or all_th):
                        first_is_head = True
                    rows.append(cells)
            else:
                walk(c, in_head or c.tag == "thead")

    walk(t, False)
    return rows, first_is_head


def fit_cols(row: list[str], n: int) -> list[str]:
    """セルの数を n にそろえる。多いときは n 番めから後ろを「／」でつなぐ（解説の表は4列まで。aif-core の TABLE_COLS）"""
    if len(row) > n:
        tail = [c for c in row[n - 1 :] if c]
        row = row[: n - 1] + ["／".join(tail)]
    return row + [""] * (n - len(row))


def table_block(t: Node) -> dict | None:
    """表を解説の部品にする。列が1つだけなら箇条書き（表は2列から）にする"""
    rows, has_head = table_rows(t)
    if not rows:
        return None
    width = min(max(len(r) for r in rows), 4)
    if width < 2:
        items = [r[0] for r in rows if r and r[0]]
        return {"t": "ul", "items": items} if items else None
    if has_head:
        head, body = fit_cols(rows[0], width), [fit_cols(r, width) for r in rows[1:]]
    else:
        # 見出しの行がない表は、1行めを見出しにする（部品は見出しが必須）
        head, body = fit_cols(rows[0], width), [fit_cols(r, width) for r in rows[1:]]
    head = [h if h else "－" for h in head]
    if not body:
        return {"t": "ul", "items": ["：".join(c for c in head if c != "－")]}
    return {"t": "table", "head": head, "rows": body}


def table_as_text(t: Node) -> str:
    """表を、問題文の下に出すコードのかたまり（等幅の文字）にする。body には画像を出せないため（CLF の問題文の表）"""
    rows, _ = table_rows(t)
    return "\n".join(" ｜ ".join(c for c in r) for r in rows)


# ----------------------------------------------------------------
# SVG を安全にしてファイルに書く
# ----------------------------------------------------------------
SVG_NS = "http://www.w3.org/2000/svg"
XLINK_NS = "http://www.w3.org/1999/xlink"
ET.register_namespace("", SVG_NS)
ET.register_namespace("xlink", XLINK_NS)
# 絵を描くためのタグだけを残す（script・foreignObject・style・a・image などは捨てる）
SVG_TAGS = {"svg", "g", "defs", "marker", "rect", "line", "polyline", "polygon", "path", "circle", "ellipse", "text", "tspan", "title"}


def local(tag: str) -> str:
    return tag.split("}", 1)[-1]


def sanitize_svg(src: str) -> tuple[str, list[str]]:
    """
    SVG の文字を、絵だけの安全な SVG にする。中の文字（<text>）の並びも返す（図の代わりの文 alt を作るため）。
      - 許したタグ（SVG_TAGS）のほかは、子どもごと捨てる
      - on〜 の属性（onclick など。動くプログラム）、href（外へのリンク・外の画像）、url( が外を指す値は捨てる
      - width・height がなければ viewBox から付ける（<img> で出したときに大きさが決まるように）
    """
    if "xmlns=" not in src[:200]:
        src = src.replace("<svg", f'<svg xmlns="{SVG_NS}"', 1)
    root = ET.fromstring(src)
    texts: list[str] = []

    def clean(el: ET.Element):
        for k in list(el.attrib):
            v = el.attrib[k]
            name = local(k).lower()
            bad_url = "url(" in v and not re.fullmatch(r"\s*url\(#[\w-]+\)\s*", v)
            if name.startswith("on") or name == "href" or "javascript:" in v.lower() or bad_url:
                del el.attrib[k]
        for c in list(el):
            if local(c.tag) not in SVG_TAGS:
                el.remove(c)
            else:
                clean(c)
        if el.text:
            el.text = punct(el.text)
        if el.tail:
            el.tail = punct(el.tail)
        if local(el.tag) in ("text", "tspan") and el.text and el.text.strip():
            texts.append(el.text.strip())

    if local(root.tag) != "svg":
        raise ValueError("SVG ではありません")
    clean(root)
    vb = root.attrib.get("viewBox", "").split()
    if len(vb) == 4:
        root.attrib.setdefault("width", vb[2])
        root.attrib.setdefault("height", vb[3])
    root.attrib.setdefault("font-family", "sans-serif")
    return ET.tostring(root, encoding="unicode"), texts


# ----------------------------------------------------------------
# ノードと矢印の図（SAA の解説の div.flow・div.box など）→ 自分で描く SVG
#   元の HTML は CSS で並べる前提の div の組み合わせなので、ここで簡単な並べ方（左から右・上から下）で絵にする。
#   どの部品も「幅 w・高さ h・(x, y) に描く関数」の組にして、組み合わせて大きな絵にする。
# ----------------------------------------------------------------
FS = 13  # ノードの文字の大きさ
# ノードの種類ごとの色（塗り・線）。元の CSS の class（aws・user・db・sec・warn）に合わせた
NODE_COLORS = {
    "aws": ("#fff4e0", "#d97706"),
    "user": ("#e8f1fb", "#2563eb"),
    "db": ("#efe9fd", "#7c3aed"),
    "sec": ("#fde8e8", "#dc2626"),
    "warn": ("#fef9c3", "#a16207"),
    "": ("#f1f5f9", "#475569"),
}
BOX_COLORS = {
    "region": ("#f8fafc", "#64748b", True),
    "az": ("#f0fdf4", "#16a34a", True),
    "priv": ("#eff6ff", "#2563eb", False),
    "pub": ("#f0fdf4", "#16a34a", False),
    "": ("#fafafa", "#94a3b8", False),
}


def esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def text_w(s: str, fs: float) -> float:
    """文字の幅の見積もり（半角は文字の大きさの 0.6 倍、全角は 1 倍）"""
    return sum(fs * 0.6 if ord(ch) < 0x2000 else fs for ch in s)


def wrap(s: str, maxw: float, fs: float) -> list[str]:
    """文を、幅 maxw に収まるように行に分ける（英数字の語は途中で切らない）"""
    tokens = re.findall(r"[A-Za-z0-9_.:/*\-+#@$%&=()]+|\s+|.", s)
    lines = [""]
    for t in tokens:
        if t.isspace():
            if lines[-1]:
                lines[-1] += " "
            continue
        # 閉じかっこ・句読点は行の頭に置かない（禁則。前の行の終わりに付ける）
        if lines[-1].strip() and text_w(lines[-1] + t, fs) > maxw and t not in "）」』】，。、：・ー)":
            lines.append(t)
        else:
            lines[-1] += t
    return [ln.strip() for ln in lines if ln.strip()] or [""]


def text_lines(lines: list[str], cx: float, top: float, fs: float, lh: float, weight: str = "normal", anchor: str = "middle") -> str:
    out = []
    for i, ln in enumerate(lines):
        y = top + fs + i * lh
        out.append(f'<text x="{cx:.0f}" y="{y:.0f}" font-size="{fs}" font-weight="{weight}" text-anchor="{anchor}" fill="#1f2937">{esc(ln)}</text>')
    return "".join(out)


class Item:
    """図の部品1つ（ノード・矢印・枠・並び）。kind は "node" | "arrow" | "box" | "seq" """

    def __init__(self, kind: str, text: str = "", sub: str = "", children: list[Item] | None = None):
        self.kind = kind
        self.text = text
        self.sub = sub  # ノード・枠の色の種類
        self.children = children or []


def to_item(n: Node | str) -> Item | None:
    """HTML の div を図の部品にする（class を見て、ノード・矢印・枠・並びに分ける）"""
    if isinstance(n, str):
        t = clean_space(n)
        return Item("node", punct(t)) if t else None
    if n.tag == "br":
        return None
    cls = n.classes()
    if "node" in cls:
        sub = next((c for c in ("warn", "sec", "db", "user", "aws") if c in cls), "")
        return Item("node", tidy(inline(n, bold=False)), sub)
    if "arrow" in cls:
        return Item("arrow", tidy(inline(n, bold=False)))
    if "box" in cls:
        sub = next((c for c in ("region", "az", "priv", "pub") if c in cls), "")
        title = ""
        kids: list[Item] = []
        for c in n.children:
            if isinstance(c, Node) and "box-title" in c.classes():
                title = tidy(inline(c, bold=False))
            else:
                it = to_item(c)
                if it:
                    kids.append(it)
        return Item("box", title, sub, kids)
    kids = [it for it in (to_item(c) for c in n.children) if it]
    if not kids:
        return None
    if len(kids) == 1 and "flow" not in cls and "row" not in cls:
        return kids[0]
    return Item("seq", children=kids)


class Laid:
    """並べた結果（幅・高さ・左上の位置を受け取って SVG の文字を返す関数）"""

    def __init__(self, w: float, h: float, draw):
        self.w, self.h, self.draw = w, h, draw


def lay(it: Item, vertical: bool = False) -> Laid:
    """部品を並べる。vertical が True の並びは、上から下に並べる（横に長すぎる図をスマホで読めるようにするため）"""
    if it.kind == "node":
        lines = wrap(it.text, 150, FS)
        w = max(56, max(text_w(ln, FS) for ln in lines) + 20)
        h = len(lines) * 17 + 14
        fill, stroke = NODE_COLORS.get(it.sub, NODE_COLORS[""])

        def d(x, y, w=w, h=h, lines=lines, fill=fill, stroke=stroke):
            return (
                f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" rx="6" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>'
                + text_lines(lines, x + w / 2, y + 5, FS, 17)
            )

        return Laid(w, h, d)
    if it.kind == "arrow":
        raw = it.text
        if raw in ("＋", "+"):
            return Laid(24, 24, lambda x, y: f'<text x="{x + 12:.0f}" y="{y + 18:.0f}" font-size="16" text-anchor="middle" fill="#1f2937">＋</text>')
        back = raw.startswith("←") or raw.endswith("←")
        both = "↔" in raw or "⇄" in raw
        label = raw.strip("→←↔⇄ ").strip()
        lines = wrap(label, 96, 11) if label else []
        lw = max((text_w(ln, 11) for ln in lines), default=0)
        lh = len(lines) * 13
        if vertical:
            w = max(30, 2 * (lw + 12))
            h = max(30, lh + 16)

            def d(x, y, w=w, h=h, lines=lines):
                cx = x + w / 2
                m1 = ' marker-start="url(#ah)"' if (back or both) else ""
                m2 = ' marker-end="url(#ah)"' if not back else ""
                s = f'<line x1="{cx:.0f}" y1="{y + 2:.0f}" x2="{cx:.0f}" y2="{y + h - 2:.0f}" stroke="#374151" stroke-width="1.5"{m1}{m2}/>'
                return s + text_lines(lines, cx + 6, y + (h - len(lines) * 13) / 2 - 2, 11, 13, anchor="start")

            return Laid(w, h, d)
        w = max(44, lw + 14)
        h = max(24, 2 * (lh + 6))

        def d(x, y, w=w, h=h, lines=lines):
            cy = y + h / 2
            m1 = ' marker-start="url(#ah)"' if (back or both) else ""
            m2 = ' marker-end="url(#ah)"' if not back else ""
            s = f'<line x1="{x + 3:.0f}" y1="{cy:.0f}" x2="{x + w - 3:.0f}" y2="{cy:.0f}" stroke="#374151" stroke-width="1.5"{m1}{m2}/>'
            return s + text_lines(lines, x + w / 2, cy - 4 - len(lines) * 13, 11, 13)

        return Laid(w, h, d)
    if it.kind == "seq":
        return lay_seq(it.children, vertical)
    # 枠（box）：見出しの下に中身を並べる。中身に矢印があれば横に、なければ縦に並べる（元の画面の並び方に近づける）
    horiz = any(c.kind == "arrow" for c in it.children)
    inner = lay_seq(it.children, vertical=not horiz)
    tlines = wrap(it.text, max(inner.w, 140), 12) if it.text else []
    th = len(tlines) * 15 + (6 if tlines else 0)
    w = max(inner.w, max((text_w(ln, 12) for ln in tlines), default=0)) + 20
    h = th + inner.h + 18
    fill, stroke, dash = BOX_COLORS.get(it.sub, BOX_COLORS[""])

    def d(x, y, w=w, h=h, inner=inner, tlines=tlines, th=th, fill=fill, stroke=stroke, dash=dash):
        da = ' stroke-dasharray="6,4"' if dash else ""
        s = f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" rx="8" fill="{fill}" stroke="{stroke}" stroke-width="1.5"{da}/>'
        s += text_lines(tlines, x + 10, y + 4, 12, 15, weight="bold", anchor="start")
        return s + inner.draw(x + (w - inner.w) / 2, y + th + 9)

    return Laid(w, h, d)


def lay_seq(items: list[Item], vertical: bool) -> Laid:
    """部品を横（vertical が False）か縦に並べる。横なら上下の真ん中、縦なら左右の真ん中にそろえる"""
    gap = 6
    laid = [lay(c, vertical) for c in items]
    if not laid:
        return Laid(0, 0, lambda x, y: "")
    if vertical:
        w = max(l.w for l in laid)
        h = sum(l.h for l in laid) + gap * (len(laid) - 1)

        def d(x, y, laid=laid, w=w):
            out, cy = [], y
            for l in laid:
                out.append(l.draw(x + (w - l.w) / 2, cy))
                cy += l.h + gap
            return "".join(out)

        return Laid(w, h, d)
    w = sum(l.w for l in laid) + gap * (len(laid) - 1)
    h = max(l.h for l in laid)

    def d(x, y, laid=laid, h=h):
        out, cx = [], x
        for l in laid:
            out.append(l.draw(cx, y + (h - l.h) / 2))
            cx += l.w + gap
        return "".join(out)

    return Laid(w, h, d)


MAX_WIDE = 720  # これより横に長い並びは、縦に並べ直す


def draw_diagram(items: list[Item]) -> str:
    """図の部品の並び（上から下に積む）を、1枚の SVG の文字にする"""
    parts = []
    for it in items:
        l = lay(it)
        if l.w > MAX_WIDE and it.kind == "seq":
            l = lay(it, vertical=True)
        parts.append(l)
    W = max(p.w for p in parts) + 24
    H = sum(p.h for p in parts) + 14 * (len(parts) - 1) + 24
    body, y = [], 12.0
    for p in parts:
        body.append(p.draw((W - p.w) / 2, y))
        y += p.h + 14
    return (
        f'<svg xmlns="{SVG_NS}" viewBox="0 0 {W:.0f} {H:.0f}" width="{W:.0f}" height="{H:.0f}" font-family="sans-serif">'
        '<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto-start-reverse">'
        '<path d="M0,0 L8,4 L0,8 z" fill="#374151"/></marker></defs>'
        f'<rect x="0" y="0" width="{W:.0f}" height="{H:.0f}" fill="#ffffff"/>' + "".join(body) + "</svg>"
    )


def describe(it: Item) -> str:
    """図の部品を、代わりの文（alt）にする。矢印は「→」、枠は［見出し：中身］"""
    if it.kind == "node":
        return it.text
    if it.kind == "arrow":
        label = it.text.strip("→←↔⇄ ").strip()
        if it.text in ("＋", "+"):
            return "＋"
        return f"→（{label}）→" if label else "→"
    inner = " ".join(describe(c) for c in it.children)
    if it.kind == "box":
        return f"［{it.text}：{inner}］" if it.text else f"［{inner}］"
    return inner


def simple_flow(it: Item) -> list[str] | None:
    """
    ノード → 矢印 → ノード … と1本につながるだけの図なら、流れの図（flow の部品。2〜6段）の段の並びを返す。
    矢印に文字（「HTTPS→」など）があれば、次の段の頭に［HTTPS］と書く。枝分かれ（「／なし→」）や「＋」があれば None（SVG で描く）。
    """
    if it.kind != "seq":
        return None
    kids = it.children
    if len(kids) < 3 or len(kids) % 2 == 0:
        return None
    steps: list[str] = []
    for i, c in enumerate(kids):
        if i % 2 == 0:
            if c.kind != "node":
                return None
            steps.append(c.text)
        else:
            if c.kind != "arrow" or not c.text.endswith("→") or re.search(r"[／/←↔＋]", c.text):
                return None
            label = c.text.rstrip("→ ").strip()
            if label:
                kids_next = kids[i + 1]
                if kids_next.kind != "node":
                    return None
    # 矢印の文字を次の段の頭に付ける
    out = [steps[0]]
    for j in range(1, len(steps)):
        label = kids[2 * j - 1].text.rstrip("→ ").strip()
        out.append(f"［{label}］{steps[j]}" if label else steps[j])
    return out if 2 <= len(out) <= 6 else None


# ----------------------------------------------------------------
# 解説の部品を作る
# ----------------------------------------------------------------
class FigureWriter:
    """1問の図のファイルの名前を決め、書く予定の SVG をためておく（write のときだけ、まとめて書く）"""

    def __init__(self, exam: str, qid: str):
        self.exam, self.qid = exam, qid
        self.files: list[tuple[str, str]] = []  # (ファイルの名前, SVG の文字)

    def add(self, svg: str, alt: str, caption: str | None = None) -> dict:
        name = self.qid if not self.files else f"{self.qid}-{len(self.files) + 1}"
        self.files.append((f"{name}.svg", svg))
        b = {"t": "figure", "src": f"/figures/{self.exam}/{name}.svg", "alt": alt[:400]}
        if caption:
            b["caption"] = caption
        return b


def svg_figure(fw: FigureWriter, raw: str) -> dict:
    """元の SVG を安全にして図の部品にする。代わりの文は、図の中の文字を並べたもの"""
    svg, texts = sanitize_svg(raw)
    alt = "図：" + "，".join(dict.fromkeys(texts)) if texts else "図"
    return fw.add(svg, alt)


def html_blocks(src: str, fw: FigureWriter) -> list[dict]:
    """CLF の解説の HTML を、解説の部品の並びにする（p・ul・table・figure）"""
    root, svgs = parse_html(src)
    blocks: list[dict] = []
    buf: list[str] = []  # 段落のタグの外にある文字をためる

    def flush():
        t = tidy("".join(buf))
        buf.clear()
        if t:
            blocks.append({"t": "p", "text": t})

    for c in root.children:
        if isinstance(c, str) or c.tag in ("strong", "b", "em", "code", "span", "a", "br"):
            buf.append(inline(c))
            continue
        flush()
        if c.tag in ("p", "small", "div", "h3", "h4", "h5"):
            # 段落の中の表・図も取り出す
            if any(isinstance(x, Node) and x.tag in ("table", "ul", "ol", "svgref") for x in c.children):
                blocks.extend(html_blocks_from_node(c, svgs, fw))
            else:
                t = tidy(inline(c))
                if t:
                    blocks.append({"t": "h" if c.tag in ("h3", "h4", "h5") else "p", "text": t})
        else:
            blocks.extend(html_blocks_from_node(Node("root", {}), svgs, fw, [c]))
    flush()
    return blocks


def html_blocks_from_node(n: Node, svgs: list[str], fw: FigureWriter, children: list | None = None) -> list[dict]:
    """要素の子どもを部品にする（ul・ol は箇条書き、table は表、SVG は図、ほかは段落）"""
    out: list[dict] = []
    buf: list[str] = []

    def flush():
        t = tidy("".join(buf))
        buf.clear()
        if t:
            out.append({"t": "p", "text": t})

    for c in children if children is not None else n.children:
        if isinstance(c, str):
            buf.append(c)
        elif c.tag in ("ul", "ol"):
            flush()
            items = [tidy(inline(li)) for li in c.children if isinstance(li, Node) and li.tag == "li"]
            items = [i for i in items if i]
            if items:
                out.append({"t": "ul", "items": items})
        elif c.tag == "table":
            flush()
            b = table_block(c)
            if b:
                out.append(b)
        elif c.tag == "svgref":
            flush()
            out.append(svg_figure(fw, svgs[int(c.attrs["i"])]))
        else:
            buf.append(inline(c))
    flush()
    return out


def saa_visual_blocks(src: str, fw: FigureWriter) -> list[dict]:
    """
    SAA の解説の visual（div のノードと矢印・表・SVG）を部品にする。
      - 表 → table
      - SVG → 安全にして figure
      - ノードと矢印が1本につながるだけの図 → flow（画面がスマホでは縦、PC では横に描く）
      - 枠（リージョン・AZ・アカウント）や枝分かれのある図 → 自分で描いた SVG の figure
    """
    root, svgs = parse_html(src)
    blocks: list[dict] = []
    group: list[Item] = []  # 続いた図の部品（1枚の絵にまとめる）

    def flush():
        if not group:
            return
        flows = [simple_flow(it) for it in group]
        if all(flows):
            for steps in flows:
                blocks.append({"t": "flow", "steps": steps})
        else:
            alt = "図：" + "／".join(describe(it) for it in group)
            blocks.append(fw.add(draw_diagram(group), alt))
        group.clear()

    for c in root.children:
        if isinstance(c, str):
            if c.strip():
                group.append(Item("node", punct(clean_space(c))))
            continue
        if c.tag == "table":
            flush()
            b = table_block(c)
            if b:
                blocks.append(b)
        elif c.tag == "svgref":
            flush()
            blocks.append(svg_figure(fw, svgs[int(c.attrs["i"])]))
        elif c.tag == "br":
            continue
        else:
            it = to_item(c)
            if it:
                group.append(it)
    flush()
    return blocks


def short_choice(c: str) -> str:
    """表の「選択肢」の列に出す短い名前（A（…）の中身）"""
    c = c.rstrip("。")
    return c if len(c) <= 22 else c[:20] + "…"


def choice_table(choices: list[str], answer: list[int], notes: list[str]) -> dict:
    """「選択肢・判定・理由」の表（今の問題の解説と同じ形。スキルの決まり：全選択肢を並べる）"""
    rows = []
    for i, c in enumerate(choices):
        rows.append([f"{LABELS[i]}（{short_choice(c)}）", "◯" if i in answer else "×", notes[i]])
    return {"t": "table", "head": ["選択肢", "判定", "理由"], "rows": rows}


def strip_mark(s: str) -> str:
    """選択肢の解説の頭の印（○：・×：・正解：・誤り：）を外す（判定は表の「判定」の列と正解の記号で分かるため）"""
    return re.sub(r"^\s*(○|◯|×|✕|正解|誤り|不正解)\s*[：:]\s*", "", s).strip()


def terms_block(terms: list[dict]) -> dict | None:
    items = [{"term": punct(clean_space(t["term"])), "desc": punct(clean_space(t["desc"]))} for t in terms if t.get("term") and t.get("desc")]
    return {"t": "terms", "items": items[:6]} if items else None


# ----------------------------------------------------------------
# 似ている度合い（重なりの候補を出すため）
#   文を「となり合う2文字の組」（bigram）の数の並びにし、2つの並びの向きの近さ（コサイン類似度。0〜1）で比べる。
#   言い回しが違うと低く出るので、これは「候補を絞る」ためだけに使い、重なりかどうかは判定の担当が読んで決める。
# ----------------------------------------------------------------
def norm_for_sim(s: str) -> str:
    s = re.sub(r"<[^>]+>", "", s)
    s = s.replace("**", "")
    return re.sub(r"[\s、，。？?！!「」『』（）()・：:，,]", "", s).lower()


def bigrams(s: str) -> Counter:
    s = norm_for_sim(s)
    return Counter(s[i : i + 2] for i in range(len(s) - 1))


def cosine(a: Counter, b: Counter, na: float, nb: float) -> float:
    if not na or not nb:
        return 0.0
    if len(a) > len(b):
        a, b = b, a
    return sum(v * b.get(k, 0) for k, v in a.items()) / (na * nb)


def vec(s: str) -> tuple[Counter, float]:
    c = bigrams(s)
    return c, math.sqrt(sum(v * v for v in c.values()))


# ----------------------------------------------------------------
# 読み込み
# ----------------------------------------------------------------
def load_source(exam: str) -> list[dict]:
    return json.loads((SRC_DIR / f"{exam}-500.json").read_text(encoding="utf-8"))


def generated_ids(exam: str) -> set[str]:
    """前に write で作った問題の ID（やり直すときに、ここから外すため）"""
    p = REPO / "apps" / exam / "content" / "verify" / "duet-import" / "id-map.json"
    if not p.exists():
        return set()
    return set(json.loads(p.read_text(encoding="utf-8")).values())


def load_existing(exam: str) -> list[dict]:
    """今ある問題（body と key）。前に write で作ったものは除く"""
    base = REPO / "apps" / exam / "content" / "questions"
    mine = generated_ids(exam)
    out = []
    for f in sorted((base / "body").glob(f"{exam}-*.json")):
        if f.stem in mine:
            continue
        body = json.loads(f.read_text(encoding="utf-8"))
        key = json.loads((base / "key" / f.name).read_text(encoding="utf-8"))
        out.append({"body": body, "key": key})
    return out


def src_answer_text(q: dict) -> str:
    return " ／ ".join(q["choices"][i] for i in q["answer"])


def ex_answer_text(e: dict) -> str:
    ch = e["body"]["choices"]
    return " ／ ".join(ch[LABELS.index(a)] for a in e["key"]["answer"])


def src_summary(exam: str, q: dict) -> str:
    return q["explanation"]["summary"] if exam in ("saa", "dva") else re.sub(r"<[^>]+>", "", q["explanation"])


# 出典を選ぶときに数えない英語の言葉（どのページにも出る、サービスの名前でない言葉）
SOURCE_STOPWORDS = {"aws", "amazon", "the", "and", "for", "with", "id", "api", "arn", "json", "http", "https", "www", "com", "html", "latest", "userguide", "guide"}


def pick_sources(text: str, similar: list[dict]) -> list[str]:
    """
    factCheck に入れる公式の URL（調べる入口）を選ぶ。
    内容が似ている今の問題（似ている順の上位）が使っている URL の中から、この問題の問題文・正解に出てくる英語の言葉
    （DynamoDB・IAM・AssumeRole などのサービス・機能の名前）が URL の道（/IAM/latest/… など）に多く入っているものを選ぶ。
    1つも当たらなければ、いちばん似ている問題の URL を使う。
    """
    words = {w.lower() for w in re.findall(r"[A-Za-z][A-Za-z0-9]+", text)} - SOURCE_STOPWORDS
    words = {w for w in words if len(w) >= 2}
    scored: dict[str, tuple[int, int]] = {}
    for rank, e in enumerate(similar):
        for u in (e["key"].get("factCheck") or {}).get("sources", []):
            path = u.lower().split("://", 1)[-1]
            score = sum(1 for w in words if w in path)
            if u not in scored or scored[u][0] < score:
                scored[u] = (score, -rank) if u not in scored else (score, scored[u][1])
    best = sorted(scored, key=lambda u: scored[u], reverse=True)
    hits = [u for u in best if scored[u][0] > 0][:2]
    if hits:
        return hits
    return ((similar[0]["key"].get("factCheck") or {}).get("sources", []) if similar else [])[:2]


# ----------------------------------------------------------------
# analyze：重なりの候補を出す
# ----------------------------------------------------------------
def analyze(exam: str, out_dir: Path) -> None:
    src = load_source(exam)
    ex = load_existing(exam)
    out_dir.mkdir(parents=True, exist_ok=True)
    ex_vecs = [vec(e["body"]["question"] + " " + ex_answer_text(e)) for e in ex]
    ex_full = [vec(e["body"]["question"] + " " + ex_answer_text(e) + " " + e["key"]["explanation"]) for e in ex]
    src_vecs = [vec(q["question"] + " " + src_answer_text(q)) for q in src]
    records = []
    for q, (sv, sn) in zip(src, src_vecs):
        sims = sorted(((cosine(sv, v, sn, n), i) for i, (v, n) in enumerate(ex_vecs)), reverse=True)[:4]
        fv, fn = vec(q["question"] + " " + src_answer_text(q) + " " + src_summary(exam, q))
        ranked = sorted(range(len(ex)), key=lambda i: -cosine(fv, ex_full[i][0], fn, ex_full[i][1]))
        best_full = ranked[0]
        rec = {
            "src": q["id"],
            "domain": q["domain"],
            "task": q.get("task"),
            "topic": q["topic"] + (f"（{q['subtopic']}）" if q.get("subtopic") else ""),
            "question": q["question"],
            "choices": [("✓ " if i in q["answer"] else "  ") + c for i, c in enumerate(q["choices"])],
            "similar": [
                {"id": ex[i]["body"]["id"], "sim": round(s, 3), "question": ex[i]["body"]["question"], "answer": ex_answer_text(ex[i])}
                for s, i in sims
            ],
            "factFrom": ex[best_full]["body"]["id"],
            "factSources": pick_sources(q["question"] + " " + src_answer_text(q), [ex[i] for i in ranked[:8]]),
        }
        if exam == "clf" and q.get("figure"):
            f = q["figure"]
            if f.lstrip().startswith("<svg"):
                _, texts = sanitize_svg(f)
                rec["figure"] = {"kind": "svg", "texts": texts}
            else:
                root, _ = parse_html(f)
                tbl = next((c for c in root.children if isinstance(c, Node) and c.tag == "table"), None)
                rec["figure"] = {"kind": "table", "text": table_as_text(tbl) if tbl else ""}
        records.append(rec)
    # 元のデータの中どうしで、とても似ている組（同じ回に入れないための overlapWith の候補）
    intra = []
    for i in range(len(src)):
        for j in range(i + 1, len(src)):
            s = cosine(src_vecs[i][0], src_vecs[j][0], src_vecs[i][1], src_vecs[j][1])
            if s >= 0.55:
                intra.append({"a": src[i]["id"], "b": src[j]["id"], "sim": round(s, 3)})
    (out_dir / f"{exam}-candidates.json").write_text(json.dumps(records, ensure_ascii=False, indent=1), encoding="utf-8")
    (out_dir / f"{exam}-intra.json").write_text(json.dumps(intra, ensure_ascii=False, indent=1), encoding="utf-8")
    # 今ある問題の一覧（判定の担当が、テーマの重なりを一覧で見るため）
    lines = [f"{e['body']['id']} | 分野{e['body']['domain']} | {e['body']['topic']} | 正解：{ex_answer_text(e)}" for e in ex]
    (out_dir / f"{exam}-existing.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"{exam}：元 {len(src)} 問・今ある問題 {len(ex)} 問。似ている組（元どうし 0.55 以上）{len(intra)} 組 → {out_dir}")


# ----------------------------------------------------------------
# write：判定に従って書く
# ----------------------------------------------------------------
def level_of(exam: str, q: dict) -> str:
    """
    難易度（basic・advanced）。元のデータの手がかりで決める（目安：SAA は basic 35%・advanced 65%、CLF は 60%・40%。exam-spec.ts の levelMix）。
      SAA … 元に難易度がない。複数選択か、問題文が長い（状況と制約を書いた構成選択の問題）なら advanced
      CLF … 元の difficulty（1〜3）。1 は basic、3 は advanced、2 は問題文が 120 字以上（状況を書いた問題）なら advanced（CLF は複数選択が多いので、複数選択かどうかでは分けない）
      DVA … 元の difficulty（基本・標準・応用）。基本は basic、応用は advanced、標準は択一で問題文が 140 字未満なら basic
             （DVA の目安も SAA と同じ basic 35%・advanced 65%。140 字で分けると、ほぼこの割合になる）
    """
    if exam == "saa":
        return "advanced" if q["type"] == "multi" or len(q["question"]) >= 200 else "basic"
    if exam == "dva":
        if q["difficulty"] == "基本":
            return "basic"
        if q["difficulty"] == "応用":
            return "advanced"
        return "basic" if len(q["answer"]) == 1 and len(q["question"]) < DVA_BASIC_MAX_LEN else "advanced"
    d = q.get("difficulty", 2)
    if d >= 3:
        return "advanced"
    if d <= 1:
        return "basic"
    return "advanced" if len(q["question"]) >= 120 else "basic"


# ----------------------------------------------------------------
# DVA（2026-12-21 に足した）だけの変換
#   元の解説は HTML ではなく、項目の分かれた形（summary・choices・basics・table・diagram・point）。
#   図（diagram）は「行（label）ごとにノードと矢印が1本に並ぶ」形なので、行ごとに枠に入れて1枚の SVG に描く。
# ----------------------------------------------------------------
def dva_apply_edits(q: dict, dec: dict) -> dict:
    """
    判定（decisions.json）の直しを、元の1問の写しに当てる（元のデータは書き換えない）。
      dropChoice … 3つ選ぶ問題を2つ選ぶ形にするため、正解の選択肢を1つ取り除く（選択肢の番号。0 から）。
                   残りの2つの正解と誤りの選択肢は元のまま正しい・誤りなので、正解が変わらない。
      choiceEdit … 選択肢の文を直す（{"B": "直した文"}。記号は取り除いたあとの並びで数える）。正解・誤りは変えない
      noteEdit   … 選択肢の解説を直す（choiceEdit と同じ記号）
      summary    … 解説の要約の文を直す
    問題文の直し（question）は、ほかの試験と同じく convert で当てる。
    """
    import copy

    q = copy.deepcopy(q)
    sid = q["id"]
    e = q["explanation"]
    drop = dec.get("dropChoice", {}).get(sid)
    if drop is not None:
        if drop not in q["answer"]:
            raise ValueError(f"{sid}：dropChoice は正解の選択肢にしてください")
        del q["choices"][drop]
        del e["choices"][drop]
        q["answer"] = [i - (i > drop) for i in q["answer"] if i != drop]
    for lab, text in dec.get("choiceEdit", {}).get(sid, {}).items():
        q["choices"][LABELS.index(lab)] = text
    for lab, text in dec.get("noteEdit", {}).get(sid, {}).items():
        e["choices"][LABELS.index(lab)] = text
    if sid in dec.get("summary", {}):
        e["summary"] = dec["summary"][sid]
    return q


def dva_strip_mark(s: str) -> str:
    """DVA の選択肢の解説の頭の印（「正しい。」「誤りです。」「正解です。」など）を外す（判定は表の「判定」の列で分かるため）"""
    out = re.sub(r"^\s*(正しい|正解です|正解|誤りです|誤り|不正解)\s*[。：:]\s*", "", strip_mark(s)).strip()
    # 印だけの解説（「正解です。」だけ）は、外すと空になるので元のまま残す
    return out or s.strip()


def dva_diagram(fw: FigureWriter, dg: dict) -> dict | None:
    """
    DVA の図（{caption, rows: [{label, nodes, edges}]}）を SVG にして図の部品にする。
    行ごとに、見出し（label）の付いた枠の中に「ノード → 矢印（edges の文字）→ ノード …」を横に並べ、行を上から下に積む。
    """
    rows: list[Item] = []
    for r in dg.get("rows", []):
        nodes = [punct(clean_space(n)) for n in r.get("nodes", []) if clean_space(n)]
        if not nodes:
            continue
        edges = r.get("edges", [])
        kids: list[Item] = []
        for i, n in enumerate(nodes):
            if i:
                label = punct(clean_space(edges[i - 1])) if i - 1 < len(edges) else ""
                kids.append(Item("arrow", f"{label}→" if label else "→"))
            kids.append(Item("node", n, "aws" if re.search(r"AWS|Amazon|Lambda|DynamoDB|S3|SQS|SNS|API Gateway", n) else ""))
        label = punct(clean_space(r.get("label", "")))
        rows.append(Item("box", label, "", kids) if label else Item("seq", children=kids))
    if not rows:
        return None
    alt = "図：" + "／".join(describe(it) for it in rows)
    cap = punct(clean_space(dg.get("caption", ""))) or None
    return fw.add(draw_diagram(rows), alt, cap)


def dva_table(t: dict) -> dict | None:
    """DVA の表（{caption, headers, rows}）を解説の表の部品にする（列は4つまで。多いときは後ろの列をつなぐ）"""
    head = [punct(clean_space(h)) for h in t.get("headers", [])]
    body = [[punct(clean_space(c)) for c in r] for r in t.get("rows", [])]
    if not head or not body:
        return None
    width = min(max(len(head), *(len(r) for r in body)), 4)
    b = {"t": "table", "head": [h or "－" for h in fit_cols(head, width)], "rows": [fit_cols(r, width) for r in body]}
    if t.get("caption"):
        b["caption"] = punct(clean_space(t["caption"]))
    return b


def dva_topic(q: dict) -> str:
    """テーマ：元の topics の1つめを見出しに、残りを（）に入れる（SAA の「テーマ（サブテーマ）」と同じ形）"""
    t = [clean_space(x) for x in q.get("topics", []) if clean_space(x)]
    if not t:
        return "・".join(q.get("services", []))
    return t[0] + (f"（{'・'.join(t[1:])}）" if len(t) > 1 else "")


def convert(exam: str, q: dict, qid: str, dec: dict, ex_by_id: dict) -> tuple[dict, dict, FigureWriter]:
    """元の1問を、body・key と図のファイルにする"""
    if exam == "dva":
        q = dva_apply_edits(q, dec)
    multi = len(q["answer"]) > 1
    fw = FigureWriter(exam, qid)
    src_id = q["id"]
    choices = [punct(clean_space(c)) for c in q["choices"]]
    question, q_code = question_html(dec.get("question", {}).get(src_id) or q["question"])
    domain = dec.get("domain", {}).get(src_id) or (SAA_DOMAINS[q["domain"]] if exam == "saa" else int(q["domain"]))
    topic = dva_topic(q) if exam == "dva" else q["topic"] + (f"（{q['subtopic']}）" if q.get("subtopic") else "")
    body = {
        "id": qid,
        "exam": exam,
        "domain": domain,
        "topic": punct(topic),
        "level": level_of(exam, q),
        "status": "draft",
        "question": fix_question(question, multi),
    }
    expl: list[dict] = []
    if exam == "saa":
        e = q["explanation"]
        notes = [punct(clean_space(strip_mark(o))) for o in e["options"]]
        explanation = punct(clean_space(e["summary"]))
        tb = terms_block(e.get("terms", []))
        if tb:
            expl.append(tb)
        expl.append({"t": "p", "text": explanation})
        expl.extend(saa_visual_blocks(e.get("visual", ""), fw))
        expl.append(choice_table(choices, q["answer"], notes))
        if e.get("point"):
            expl.append({"t": "point", "text": punct(clean_space(e["point"]))})
    elif exam == "dva":
        # 並び：要約 → 図 → 表 → 「選択肢・判定・理由」の表 → 前提の知識 → ポイント
        e = q["explanation"]
        notes = [punct(clean_space(dva_strip_mark(o))) for o in e["choices"]]
        explanation = punct(clean_space(e["summary"]))
        expl.append({"t": "p", "text": explanation})
        if e.get("diagram"):
            fig = dva_diagram(fw, e["diagram"])
            if fig:
                expl.append(fig)
        if e.get("table"):
            tb = dva_table(e["table"])
            if tb:
                expl.append(tb)
        expl.append(choice_table(choices, q["answer"], notes))
        if e.get("basics"):
            expl.append({"t": "h", "text": "前提の知識"})
            expl.append({"t": "p", "text": punct(clean_space(e["basics"]))})
        if e.get("point"):
            expl.append({"t": "point", "text": punct(clean_space(e["point"]))})
    else:
        notes = [punct(clean_space(strip_mark(n))) for n in q["choiceNotes"]]
        tb = terms_block(q.get("terms", []))
        if tb:
            expl.append(tb)
        main = html_blocks(q["explanation"], fw)
        expl.extend(main)
        explanation = " ".join(plain(b["text"]) for b in main if b["t"] in ("p", "h")) or plain(
            tidy(re.sub(r"<[^>]+>", " ", q["explanation"]))
        )
        f = q.get("figure")
        if f:
            if f.lstrip().startswith("<svg"):
                # 図は解説に出す（body には画像を出せないため。問題文で図を使う問題は、判定で問題文を直すか文字の図にした）
                expl.append(svg_figure(fw, f))
            else:
                root, svgs = parse_html(f)
                tbl = next((c for c in root.children if isinstance(c, Node) and c.tag == "table"), None)
                if tbl is not None:
                    # 表は問題文の下のコードのかたまり（等幅の文字）として出す（問題を解くのに使う表のため）
                    body["code"] = {"lang": "text", "text": table_as_text(tbl), "caption": "表"}
                extra = [b for b in html_blocks_from_node(root, svgs, fw) if b["t"] != "table"]
                expl.extend(extra)
        expl.append(choice_table(choices, q["answer"], notes))
    if q_code and "code" not in body:
        body["code"] = {**q_code, "caption": "IAM ポリシー" if q_code["lang"] == "json" else "コード"}
    if src_id in dec.get("bodyCode", {}):
        bc = dec["bodyCode"][src_id]
        body["code"] = {"lang": "text", "text": punct(bc["text"]), "caption": bc.get("caption", "図")}
    body["choices"] = choices
    body["answerCount"] = len(q["answer"])
    # 出典：いちばん似ている今の問題が使っている公式の URL（調べる入口。数値の確認は検証の担当がする）
    sources = dec.get("factSources", {}).get(src_id)
    if not sources:
        fact_from = dec.get("factFrom", {}).get(src_id)
        sources = (ex_by_id.get(fact_from, {}).get("key", {}).get("factCheck", {}) or {}).get("sources", [])[:2]
    key = {
        "id": qid,
        "answer": [LABELS[i] for i in sorted(q["answer"])],
        "explanation": explanation,
        "expl": expl,
        "choiceNotes": [[LABELS[i], n] for i, n in enumerate(notes)],
    }
    ov = dec.get("overlapWith", {}).get(src_id)
    if ov:
        key["overlapWith"] = ov
    key["factCheck"] = {"checkedOn": CHECKED_ON, "sources": sources}
    return body, key, fw


DOMAIN_NAMES = {
    "saa": {1: "セキュアなアーキテクチャの設計", 2: "レジリエントなアーキテクチャの設計", 3: "高パフォーマンスなアーキテクチャの設計", 4: "コストを最適化したアーキテクチャの設計"},
    "clf": {1: "クラウドのコンセプト", 2: "セキュリティとコンプライアンス", 3: "クラウドテクノロジーとサービス", 4: "請求、料金、サポート"},
    "dva": {1: "AWS のサービスによる開発", 2: "セキュリティ", 3: "テストとデプロイ", 4: "トラブルシューティングと最適化"},
}


def write(exam: str) -> None:
    app = REPO / "apps" / exam
    vdir = app / "content" / "verify" / "duet-import"
    dec = json.loads((vdir / "decisions.json").read_text(encoding="utf-8"))
    src = load_source(exam)
    ex = load_existing(exam)
    ex_by_id = {e["body"]["id"]: e for e in ex}
    qdir = app / "content" / "questions"
    fig_dir = app / "public" / "figures" / exam
    bdir = app / "content" / "batches"

    # 前に作ったもの（問題・図・バッチ）を消してから作り直す（何度やっても同じ結果にするため）
    old_map = vdir / "id-map.json"
    if old_map.exists():
        for qid in json.loads(old_map.read_text(encoding="utf-8")).values():
            for p in [qdir / "body" / f"{qid}.json", qdir / "key" / f"{qid}.json"]:
                p.unlink(missing_ok=True)
            for p in fig_dir.glob(f"{qid}*.svg"):
                p.unlink()
    old_batches = vdir / "batches.json"
    if old_batches.exists():
        for name in json.loads(old_batches.read_text(encoding="utf-8")):
            (bdir / f"{name}.json").unlink(missing_ok=True)

    # 問題・バッチがまだ1つもない試験（DVA）は 0 から数える（default=0。SAA・CLF は今ある問題の続きから）
    last = max((int(e["body"]["id"].split("-")[1]) for e in ex), default=0)
    last_batch = max((int(m.group(1)) for p in bdir.glob(f"{exam}-b*.json") if (m := re.fullmatch(rf"{exam}-b(\d+)", p.stem))), default=0)
    bdir.mkdir(parents=True, exist_ok=True)
    excluded: dict = dec.get("exclude", {})
    kept = [q for q in src if q["id"] not in excluded]

    # 分野の順に並べる（元の並びは分野→テーマの順。バッチを同じ分野・近いテーマでまとめるため、元の順のまま分野ごとに分ける）
    def dom(q):
        return dec.get("domain", {}).get(q["id"]) or (SAA_DOMAINS[q["domain"]] if exam == "saa" else int(q["domain"]))

    kept.sort(key=lambda q: (dom(q), src.index(q)))
    id_map: dict[str, str] = {}
    fig_dir.mkdir(parents=True, exist_ok=True)
    out_rows = []
    for n, q in enumerate(kept, start=1):
        qid = f"{exam}-{last + n:04d}"
        id_map[q["id"]] = qid
        body, key, fw = convert(exam, q, qid, dec, ex_by_id)
        (qdir / "body" / f"{qid}.json").write_text(json.dumps(body, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        (qdir / "key" / f"{qid}.json").write_text(json.dumps(key, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        for name, svg in fw.files:
            (fig_dir / name).write_text(svg + "\n", encoding="utf-8")
        out_rows.append((q, body, key, len(fw.files)))

    # 元どうしでとても似ている組は、両方を入れたら overlapWith（同じ回に入れない印）を付ける
    for pair in dec.get("intraOverlap", []):
        a, b = id_map.get(pair[0]), id_map.get(pair[1])
        if not a or not b:
            continue
        for me, other in ((a, b), (b, a)):
            p = qdir / "key" / f"{me}.json"
            k = json.loads(p.read_text(encoding="utf-8"))
            ov = k.get("overlapWith", [])
            if other not in ov:
                ov.append(other)
            # 項目の並びを今の問題と同じ（factCheck を最後）にする
            fc = k.pop("factCheck")
            k["overlapWith"] = ov
            k["factCheck"] = fc
            p.write_text(json.dumps(k, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # バッチ：分野ごとに、BATCH_SIZE 前後の数に等分する
    batches: list[tuple[str, list[str], int]] = []
    bn = last_batch
    for d in (1, 2, 3, 4):
        ids = [id_map[q["id"]] for q in kept if dom(q) == d]
        if not ids:
            continue
        k = max(1, round(len(ids) / BATCH_SIZE))
        size = math.ceil(len(ids) / k)
        for i in range(0, len(ids), size):
            bn += 1
            name = f"{exam}-b{bn:02d}"
            batches.append((name, ids[i : i + size], d))
            (bdir / f"{name}.json").write_text(json.dumps({"name": name, "questionIds": ids[i : i + size]}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    vdir.mkdir(parents=True, exist_ok=True)
    old_map.write_text(json.dumps(id_map, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    old_batches.write_text(json.dumps([b[0] for b in batches], ensure_ascii=False) + "\n", encoding="utf-8")
    write_report(exam, src, excluded, out_rows, batches, dec, id_map)
    figs = sum(r[3] for r in out_rows)
    print(f"{exam}：入れた {len(kept)} 問（{exam}-{last + 1:04d}〜{exam}-{last + len(kept):04d}）・外した {len(excluded)} 問・図 {figs} 枚・バッチ {len(batches)} 個")


def write_report(exam, src, excluded, rows, batches, dec, id_map) -> None:
    """変換の記録（apps/<試験>/content/verify/duet-import/report.md）"""
    names = DOMAIN_NAMES[exam]
    by_src = {q["id"]: q for q in src}
    L = []
    title = {"saa": "SAA-C03", "clf": "CLF-C02", "dva": "DVA-C03"}[exam]
    L.append(f"# Claude Duet の {title} の問題の取り込み（DI-1）の記録")
    L.append("")
    L.append(f"- 変換した日：{CHECKED_ON}（docs/spec/24-duet-import.md の DI-1）")
    L.append(f"- 元のデータ：`docs/import/duet-2026-12-21/{exam}-500.json`（{len(src)} 問。読むだけ）")
    L.append("- 変換のスクリプト：`python3 -I packages/cert-content/scripts/import-duet-aws.py write " + exam + "`（判定は同じフォルダの `decisions.json`、元の ID と新しい ID の対応は `id-map.json`）")
    L.append(f"- **入れた数：{len(rows)} 問**（すべて status draft）／**外した数：{len(excluded)} 問**")
    L.append("")
    L.append("## 分野ごとの数（入れたもの）")
    L.append("")
    L.append("| 分野 | basic | advanced | 計 |")
    L.append("| --- | --- | --- | --- |")
    for d in (1, 2, 3, 4):
        r = [b for _, b, _, _ in rows if b["domain"] == d]
        L.append(f"| {d} {names[d]} | {sum(1 for b in r if b['level'] == 'basic')} | {sum(1 for b in r if b['level'] == 'advanced')} | {len(r)} |")
    nb = sum(1 for _, b, _, _ in rows if b["level"] == "basic")
    L.append(f"| 計 | {nb} | {len(rows) - nb} | {len(rows)} |")
    multi = sum(1 for _, b, _, _ in rows if b["answerCount"] == 2)
    L.append("")
    L.append(f"- 複数選択（2つ選ぶ・選択肢5つ）：{multi} 問。択一（選択肢4つ）：{len(rows) - multi} 問")
    figs = sum(r[3] for r in rows)
    flows = sum(1 for _, _, k, _ in rows for b in k["expl"] if b["t"] == "flow")
    tables = sum(1 for _, b, _, _ in rows if "code" in b)
    L.append(f"- 解説の図：SVG のファイル {figs} 枚（`apps/{exam}/public/figures/{exam}/`）・流れの図（flow の部品）{flows} 個")
    if exam == "clf":
        L.append(f"- 問題文の下の表・図（body の code。文字で出す）：{tables} 問")
    L.append("")
    L.append("## 外した問題と理由")
    L.append("")
    L.append("| 元の ID | テーマ | 理由 |")
    L.append("| --- | --- | --- |")
    for sid, reason in excluded.items():
        q = by_src.get(sid, {})
        topic = q.get("topic", "") + (f"（{q['subtopic']}）" if q.get("subtopic") else "")
        L.append(f"| {sid} | {topic} | {reason} |")
    cnt = Counter(("重なり" if r.startswith("重なり") or (exam != "dva" and "重なり" in r) else "範囲外・提供状況" if re.search(r"範囲外|提供|正解にしない|出題しない|終了", r) else "そのほか") for r in excluded.values())
    L.append("")
    L.append("理由の内訳：" + "・".join(f"{k} {v} 問" for k, v in cnt.most_common()))
    L.append("")
    L.append("## バッチの一覧")
    L.append("")
    L.append("| バッチ | 分野 | 問題 | 数 |")
    L.append("| --- | --- | --- | --- |")
    for name, ids, d in batches:
        L.append(f"| {name} | {d} {names[d]} | {ids[0]}〜{ids[-1]} | {len(ids)} |")
    L.append("")
    L.append("## 変換のしかた")
    L.append("")
    if exam == "dva":
        L.append("- 分野：元の domain（1〜4）と task（1.1〜4.3）は DVA-C03 の試験ガイドの分野・タスクの番号と同じなので、そのまま当てはめた。")
        L.append(f"- 難易度：元の difficulty が「基本」なら basic、「応用」なら advanced、「標準」は択一で問題文が {DVA_BASIC_MAX_LEN} 字未満なら basic、ほかは advanced（目安の basic 35%・advanced 65% に近づけた）。")
        L.append("- テーマ：元の topics の1つめを見出し、残りを（）に入れた。")
        L.append("- 解説：summary → 段落、diagram → 行ごとに枠に入れて描いた SVG（caption は図の説明）、table → 表、choices → choiceNotes と「選択肢・判定・理由」の表、basics → 「前提の知識」の段落、point → ポイント。")
    elif exam == "saa":
        L.append("- 分野：元の domain（secure・resilient・performance・cost）を、試験ガイドの分野1〜4 に当てはめた。判定で分野を変えたものは下の「分野を変えた問題」。")
        L.append("- 難易度：元にないので、複数選択か問題文が 200 字以上（状況と制約を書いた構成選択）なら advanced、ほかは basic。")
        L.append("- 解説：summary → 段落、terms → 前提知識の箱、visual の表 → 表、ノードと矢印が1本の図 → 流れの図（flow）、枠（アカウント・リージョン・AZ）や枝分かれのある図 → 描き直した SVG、元の SVG → 安全にした SVG、options → choiceNotes と「選択肢・判定・理由」の表、point → ポイント。")
    else:
        L.append("- 分野：元の domain（1〜4）と task（1.1〜4.3）は試験ガイドの分野・タスクの番号と同じなので、そのまま当てはめた。")
        L.append("- 難易度：元の difficulty が 1 なら basic、3 なら advanced、2 なら問題文が 120 字以上で advanced。")
        L.append("- 解説：HTML の p・ul・table を段落・箇条書き・表の部品に（太字は **）、terms → 前提知識の箱、choiceNotes → choiceNotes と「選択肢・判定・理由」の表。")
        L.append("- 図：元の figure は問題文の図・表（「表のア〜ウ」「図のように」）。body には画像を出せないので、**表は問題文の下のコードのかたまり（文字の表）** にした。SVG の図は安全にしてファイルにし、**解説** に出した。問題文が図を使っていたものは、判定で問題文を直すか（下の「問題文を直した問題」）、図の中身を文字にして問題文の下に出した。")
    L.append("- 句読点：「、」→「，」、文末の「？」→「。」、複数選択の問題文の終わりは「（2つ選択）」。")
    if exam == "dva":
        L.append("- factCheck：元の refs（出典の URL）を1つずつ開いて確かめ（2026-12-21）、ページがあるものだけを入れた。別のページに転送されるものは転送先の URL にし、ガイドのトップに飛ばされるもの・404 のものは入れなかった。Kiro の問題は Kiro の公式の文書（kiro.dev）を出典にした（形式チェックは DVA だけ kiro.dev を認める）。**URL が本物かは確かめたが、数値・提供状況の中身の確認はまだ**なので、DI-2 の検証の担当が公式で確かめる。")
    else:
        L.append("- factCheck：元の解説に出典の URL がない。形式チェックが公式の URL を求めるため、**内容がいちばん似ている今の問題の factCheck の公式の URL** を「調べる入口」として入れた（checkedOn は変換した日）。**数値・提供状況の確認はまだしていない**ので、DI-2 の検証の担当が公式で確かめる。")
    if dec.get("intraOverlap"):
        L.append(f"- 元のデータの中でとても似ている組 {len(dec['intraOverlap'])} 組には、両方に overlapWith（同じ回に入れない印）を付けた。")
    ov = {k: v for k, v in dec.get("overlapWith", {}).items() if k in id_map}
    if ov:
        L.append(f"- 今ある問題と似ているが、問い方・正解が違うので入れたもの {len(ov)} 問には、overlapWith に今の問題の ID を書いた。")
    L.append("")
    dr = {k: v for k, v in dec.get("dropChoice", {}).items() if k in id_map}
    if dr:
        L.append("## 3つ選ぶ問題を2つ選ぶ形にした問題")
        L.append("")
        L.append("このサイトは答えを最大2つまでにしている（25-aws-dva.md 1章）。元の6つの選択肢から**正解の選択肢を1つ取り除き**、5つの選択肢から2つ選ぶ形にした。残りの正解2つと誤り3つは元のまま正しい・誤りなので、正解は変わらない。問題文は「（2つ選択）」にし、取り除いた正解に頼る言い回しがあれば直した。")
        L.append("")
        L.append("| 元の ID | 新しい ID | 取り除いた正解の選択肢 |")
        L.append("| --- | --- | --- |")
        for k, v in dr.items():
            L.append(f"| {k} | {id_map[k]} | {'ABCDEF'[v]}：{by_src[k]['choices'][v]} |")
        L.append("")
    dm = {k: v for k, v in dec.get("domain", {}).items() if k in id_map}
    if dm:
        L.append("## 分野を変えた問題")
        L.append("")
        for k, v in dm.items():
            L.append(f"- {k} → {id_map[k]}：分野 {v}（{dec.get('domainReason', {}).get(k, '')}）")
        L.append("")
    qs = {k: v for k, v in dec.get("question", {}).items() if k in id_map}
    bc = {k: v for k, v in dec.get("bodyCode", {}).items() if k in id_map}
    # dva の question は図の言い回しではなく、2つ選ぶ形・名前・制約の直し（下の「検証の前の直し」に書く）
    if (qs or bc) and exam != "dva":
        L.append("## 問題文を直した問題（問題文の図）")
        L.append("")
        for k in qs:
            L.append(f"- {k} → {id_map[k]}：問題文の「図」に頼る言い回しを直した（図は解説に出す）")
        for k in bc:
            L.append(f"- {k} → {id_map[k]}：図の中身を文字にして、問題文の下に出した")
        L.append("")
    notes = dec.get("notes", [])
    if notes:
        L.append("## 気になった点")
        L.append("")
        for n in notes:
            # 判定の担当のメモは元の ID（S1-001 の形）で書いてあるので、新しい ID を横に添える
            n = re.sub(r"^([A-Z]\d-\d{3}|\d\.\d-\d{3})", lambda m: f"{m.group(1)}（{id_map[m.group(1)]}）" if m.group(1) in id_map else m.group(1), n)
            L.append(f"- {n}")
        L.append("")
    # 判定のファイルに書いた追加の節（dva の「検証の前の直し」など。saa・clf の判定にはない）
    for sec in dec.get("extraSections", []):
        L.append(f"## {sec['title']}")
        L.append("")
        L.extend(sec["lines"])
        L.append("")
    (REPO / "apps" / exam / "content" / "verify" / "duet-import" / "report.md").write_text("\n".join(L), encoding="utf-8")


def main() -> None:
    if len(sys.argv) < 3 or sys.argv[1] not in ("analyze", "write") or sys.argv[2] not in EXAMS:
        print("使い方：python3 -I packages/cert-content/scripts/import-duet-aws.py analyze|write saa|clf|dva [出力のフォルダ]", file=sys.stderr)
        sys.exit(2)
    cmd, exam = sys.argv[1], sys.argv[2]
    if cmd == "analyze":
        if len(sys.argv) < 4:
            print("analyze には出力のフォルダを渡してください", file=sys.stderr)
            sys.exit(2)
        analyze(exam, Path(sys.argv[3]))
    else:
        write(exam)


if __name__ == "__main__":
    main()
