"use client";
/*
  ================================================================
  AvatarSection・UserAvatar：自分のアイコンの画像（2026-12-14 開発者の依頼「マイページで自分のアイコンの画像を変えられるようにして」）
  ================================================================
    UserAvatar    … 丸いアイコン1つ（画像がなければ、人の形の絵）
    AvatarSection … マイページの「アイコン」の欄（画像を選ぶ・消す）
  画像は本人だけが見られます（API の getMyAvatar がログインの印で本人の分だけを返す）。
  選んだ写真は、ブラウザでまん中の正方形を 256×256 に小さくしてから送ります（src/lib/avatar-client.ts）。
*/

import { useEffect, useId, useRef, useState } from "react";

import { Icon } from "@study-shiken/ui/icons";

import { Button } from "@/components/ui/Button";
import { type AvatarData, avatarSrc, deleteMyAvatar, fetchMyAvatar, saveMyAvatar, shrinkToAvatar } from "@/lib/avatar-client";

/**
 * 本人の画像を読む（読み終わるまでは undefined）。
 *
 * @returns [画像（なければ null）, 置きかえる関数]
 */
export function useMyAvatar(): [AvatarData | null | undefined, (a: AvatarData | null) => void] {
  const [avatar, setAvatar] = useState<AvatarData | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない
    fetchMyAvatar()
      .then((a) => !cancelled && setAvatar(a))
      .catch(() => !cancelled && setAvatar(null)); // 読めなくても、人の形の絵を出すだけ（ほかの欄は止めない）
    return () => {
      cancelled = true;
    };
  }, []);
  return [avatar, setAvatar];
}

/**
 * 丸いアイコン1つ。
 *
 * @param props.avatar 画像（なければ null・まだ読んでいなければ undefined）
 * @param props.size 一辺の大きさ（px）
 * @param props.decorative 飾りとして出すか（見出しの横など、読み上げに入れないとき true。既定 false）
 */
export function UserAvatar({ avatar, size, decorative = false }: { avatar: AvatarData | null | undefined; size: number; decorative?: boolean }) {
  if (avatar) {
    // ふだんは本人の印なので、読み上げには「あなたのアイコン」と伝える。見出しの横に置くときは、見出しの文がじゃまされないよう飾り（alt=""）にする
    // eslint-disable-next-line @next/next/no-img-element -- data: の URL なので、next/image の画像の最適化は使えない
    return <img src={avatarSrc(avatar)} alt={decorative ? "" : "あなたのアイコン"} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} data-testid="user-avatar" />;
  }
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-full bg-line text-sub"
      style={{ width: size, height: size }}
      data-testid="user-avatar-empty"
    >
      <Icon name="user" size={Math.round(size * 0.55)} />
    </span>
  );
}

/**
 * マイページの「アイコン」の欄。
 */
export function AvatarSection() {
  const [avatar, setAvatar] = useMyAvatar();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  /**
   * 選んだファイルを小さくして保存する。
   *
   * @param file 選んだファイル
   */
  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      setAvatar(await saveMyAvatar(await shrinkToAvatar(file)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存できませんでした。時間をおいて、もう一度お試しください。");
    } finally {
      setBusy(false);
      // 同じファイルをもう一度選んでも change が起きるように、選んだものを空にしておく
      if (input.current) input.current.value = "";
    }
  }

  /** 画像を消す */
  async function remove() {
    if (!window.confirm("アイコンの画像を消しますか？")) return;
    setBusy(true);
    setError("");
    try {
      await deleteMyAvatar();
      setAvatar(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "消せませんでした。時間をおいて、もう一度お試しください。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby={`${id}-h`} className="flex flex-wrap items-center gap-4" data-testid="avatar-section">
      <UserAvatar avatar={avatar} size={72} />
      <div className="min-w-0 flex-1">
        <h2 id={`${id}-h`} className="font-bold">
          アイコン
        </h2>
        <p className="mb-2 text-sm text-sub">好きな画像を選べます。まん中を丸く切り抜いて小さくします。見えるのは、あなただけです。</p>
        <div className="flex flex-wrap items-center gap-2">
          {/* ファイルを選ぶ欄は隠し、ボタンから開く（見た目をほかのボタンにそろえるため） */}
          <input
            ref={input}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="アイコンの画像を選ぶ"
            data-testid="avatar-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
            }}
          />
          <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? "保存しています…" : avatar ? "画像を変える" : "画像を選ぶ"}
          </Button>
          {avatar && (
            <Button variant="danger" disabled={busy} onClick={() => void remove()}>
              消す
            </Button>
          )}
        </div>
        {error && (
          <p className="mt-2 text-sm text-ng" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
