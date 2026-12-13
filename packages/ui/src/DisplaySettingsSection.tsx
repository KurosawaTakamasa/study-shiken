/*
  マイページの「表示の設定」の欄（2026-12-14 開発者の依頼「基本情報もダークを選べるように」）。

  表示の設定（スマートフォン｜PC・明るい／暗い）は、サイトごとにその端末（localStorage）に覚える（display-prefs.ts）。
  これまで各試験のマイページの「表示の設定」は入口のサイトの /mypage/account#display に移っていたが、
  そこで選んでも入口のサイトにしか効かず、基本情報などのサイトは暗くならなかった。
  そこで、各試験のサイトのマイページの中にこの欄を置き、そのサイトで選べるようにする。
  id="display" ＝ マイページの上の「表示の設定」のボタン（#display）から、ここへ移るための目印。
  見た目は入口のサイトの /mypage/account の欄と同じ。
*/
import { DisplaySwitcher } from "./DisplaySwitcher";

/** マイページに置く「表示の設定」の欄（このサイトの表示を、その場で切りかえる） */
export function DisplaySettingsSection() {
  return (
    <section id="display" aria-labelledby="display-title" className="scroll-mt-16 overflow-hidden rounded-2xl border border-line/70 bg-paper" data-testid="mypage-display">
      <h2 id="display-title" className="bg-bg px-4 py-2 text-xs font-bold tracking-wide text-sub">
        表示の設定
      </h2>
      <div className="p-4">
        <DisplaySwitcher variant="settings" />
      </div>
    </section>
  );
}
