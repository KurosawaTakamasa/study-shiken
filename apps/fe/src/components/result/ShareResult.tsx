"use client";
/*
  ================================================================
  ShareResult：結果画面の「結果をシェアする」の欄（M12。docs/spec/03-features.md 7章）
  ================================================================
  模擬試験・練習の結果画面（ResultScreen）の、得点のカードの下に置きます。

    1. 「結果をシェアする」を押す → サーバー（createShareCard）が結果カードを作る
    2. カードの画像・文面（書き直せる）・「X に投稿する」・「画像を保存（Instagram 用）」が出る

  ■ カードの数値は送らない
    サーバーに渡すのは、ログインした人は受験ID、ゲストは採点のときに受け取った署名つきトークンだけです。
    点数などの数値を画面から送ると、開発者ツールで書き換えた偽のカードを作れてしまうためです。

  ■ X の投稿画面は「リンク」で開く
    X の投稿画面（intent URL）は、押したその場で新しいタブを開くリンク（<a target="_blank">）にしています。
    「押す → サーバーの返事を待つ → window.open で開く」にすると、待っている間に「人が押した直後」と
    みなされなくなり、ブラウザにポップアップとして止められることがあるためです。
    そのため、1回目に押すのは「カードを作る」ボタンで、X を開くのは、カードができてから出るリンクです。

  ■ Instagram 用の画像
    Web のページから Instagram に直接投稿することはできません。そこで、
      - Web Share API（スマホなどで「共有」のシートを開くしくみ。navigator.share）でファイルを共有できる環境 … 共有シートに画像を渡す
      - 使えない環境（多くのパソコン） … 画像をダウンロードする
    のどちらかにします。共有シートも「押した直後」でないと開けないので、画像はカードができたときに
    先に読み込んでおき、ボタンを押したら待たずに渡します。

  "use client" にしているのは、ボタンを押したときの処理と、状態（useState）があるためです。
*/

import { useEffect, useState } from "react";

// withBasePath ＝ 住所の頭（/fe）を付ける関数。fetch・ふつうの <a>・自分で組み立てる URL には Next.js が頭を付けないため（2026-12-21）
import { withBasePath } from "@study-shiken/ui/base-path";

import { defaultShareText, SHARE_IMAGE_SIZE, xIntentUrl, type ShareCardContent } from "../../../shared/share-card";
import { Button, buttonClass } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Card";
import { createShareCard } from "@/lib/api";

/** 保存する画像のファイル名 */
const IMAGE_FILE_NAME = "kamoku-b-result.png";

/** 欄の状態 */
type State =
  | { kind: "idle" } // まだ押していない
  | { kind: "creating" } // カードを作っている
  | { kind: "ready"; shareId: string; card: ShareCardContent } // カードができた
  | { kind: "error"; message: string };

/**
 * 結果をシェアする欄。
 *
 * @param props.attemptId ログインした人の受験ID（保存された結果のとき）
 * @param props.shareToken ゲストの採点で受け取った署名つきトークン（ゲストの結果のとき）
 * どちらもないとき（トークンの機能より前に保存されたゲストの結果など）は、何も表示しない。
 */
export function ShareResult({ attemptId, shareToken }: { attemptId?: string; shareToken?: string }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [text, setText] = useState(""); // 投稿の文面（書き直せる）

  if (!attemptId && !shareToken) return null;

  /** カードを作る（同じ結果なら、何回押しても同じカード） */
  const create = async () => {
    setState({ kind: "creating" });
    try {
      const created = await createShareCard(attemptId ? { attemptId } : { token: shareToken as string });
      setText(defaultShareText(created.card));
      setState({ kind: "ready", shareId: created.shareId, card: created.card });
    } catch (e) {
      // API が返したエラーの文言（例：シェアできる時間を過ぎました）が届く
      setState({ kind: "error", message: e instanceof Error ? e.message : "カードを作れませんでした" });
    }
  };

  return (
    <section className="mb-8 rounded-lg border border-line bg-paper p-4 sm:p-6" aria-labelledby="share-title">
      <h2 id="share-title" className="section-title mb-2">
        結果をシェアする
      </h2>
      {state.kind !== "ready" && (
        <>
          <p className="mb-3 text-sm">
            X や Instagram に投稿できる、結果のカード（画像）を作ります。名前やメールアドレスは入りません。
          </p>
          <Button onClick={create} disabled={state.kind === "creating"} data-testid="share-create">
            {state.kind === "creating" ? "カードを作っています…" : "結果のカードを作る"}
          </Button>
          {state.kind === "error" && (
            <Notice kind="error" className="mt-3">
              <p role="alert">{state.message}</p>
            </Notice>
          )}
        </>
      )}
      {state.kind === "ready" && <ShareReady shareId={state.shareId} text={text} onTextChange={setText} />}
    </section>
  );
}

/**
 * カードができたあとの表示（画像・文面・X・画像の保存）。
 *
 * @param props.shareId カードの ID
 * @param props.text 投稿の文面
 * @param props.onTextChange 文面を書き直したときに呼ぶ関数
 */
function ShareReady({
  shareId,
  text,
  onTextChange,
}: {
  shareId: string;
  text: string;
  onTextChange: (text: string) => void;
}) {
  const imagePath = withBasePath(`/share/${shareId}/image`);
  /*
    シェアのページの URL。開いているサイト（本番・dev・手元）の URL を使う。
    本番の URL に決め打ちすると、dev で作ったカード（dev の DB にある）を本番で開こうとして、見つからなくなるため。
  */
  const pageUrl = `${window.location.origin}${withBasePath(`/share/${shareId}`)}`;
  const [image, setImage] = useState<File | null>(null); // 先に読み込んでおく画像
  const [saveMessage, setSaveMessage] = useState("");

  // カードができたら、画像を先に読み込んでおく（上の説明「Instagram 用の画像」）
  useEffect(() => {
    let cancelled = false;
    fetch(imagePath)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(String(res.status)))))
      .then((blob) => {
        if (!cancelled) setImage(new File([blob], IMAGE_FILE_NAME, { type: "image/png" }));
      })
      .catch(() => {
        if (!cancelled) setSaveMessage("画像を読み込めませんでした。ページを読み込み直してください。");
      });
    // 部品が消えたあとに結果が届いても、状態を変えないようにする（後片付け）
    return () => {
      cancelled = true;
    };
  }, [imagePath]);

  /** 画像を共有シートに渡す。使えなければダウンロードする */
  const saveImage = async () => {
    if (!image) return;
    // canShare ＝ このファイルを共有できる環境かを確かめる関数（ない・false ならダウンロードにする）
    if (typeof navigator.canShare === "function" && navigator.canShare({ files: [image] })) {
      try {
        await navigator.share({ files: [image] });
        setSaveMessage("");
      } catch (e) {
        // 共有シートを閉じた（AbortError）ときは何もしない。それ以外はダウンロードに切り替える
        if (e instanceof DOMException && e.name === "AbortError") return;
        download(image);
      }
      return;
    }
    download(image);
  };

  /** 画像をダウンロードする（a 要素の download 属性で、ファイルとして保存させる） */
  const download = (file: File) => {
    // createObjectURL ＝ ブラウザの中にあるデータ（ここでは画像）を指す、一時的な URL を作る
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = IMAGE_FILE_NAME;
    a.click();
    URL.revokeObjectURL(url); // 使い終わった一時的な URL を消す（メモリを空ける）
    setSaveMessage("画像を保存しました。Instagram のストーリーズなどに投稿できます。");
  };

  return (
    <div data-testid="share-ready">
      {/* eslint-disable-next-line @next/next/no-img-element -- サーバーで作る PNG なので、next/image で変換しない */}
      <img
        src={imagePath}
        width={SHARE_IMAGE_SIZE.width}
        height={SHARE_IMAGE_SIZE.height}
        alt="結果カードの画像"
        className="mb-4 h-auto w-full max-w-xl rounded-md border border-line"
      />
      <label htmlFor="share-text" className="mb-1 block text-sm font-bold">
        投稿の文面（書き直せます）
      </label>
      <textarea
        id="share-text"
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        rows={3}
        maxLength={200}
        className="mb-3 w-full rounded-md border border-line p-2 text-base"
        data-testid="share-text"
      />
      <div className="flex flex-wrap gap-3">
        {/* 押したその場で X の投稿画面を開くリンク（上の説明「X の投稿画面は『リンク』で開く」） */}
        <a
          href={xIntentUrl(text, pageUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("primary")}
          data-testid="share-x"
        >
          X に投稿する
        </a>
        <Button variant="secondary" onClick={saveImage} disabled={!image} data-testid="share-save">
          画像を保存（Instagram 用）
        </Button>
        <a href={withBasePath(`/share/${shareId}`)} target="_blank" rel="noopener" className={buttonClass("secondary")}>
          シェアのページを見る
        </a>
      </div>
      {saveMessage && (
        <p role="status" className="mt-3 text-sm">
          {saveMessage}
        </p>
      )}
      <p className="mt-3 text-sm text-sub">
        Instagram には、ページから直接は投稿できません。画像を保存（スマホでは共有）してから、Instagram のアプリで投稿してください。
      </p>
    </div>
  );
}
