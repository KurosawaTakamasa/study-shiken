"use client";
/*
  ================================================================
  AuthScreen：ログイン・新規登録・パスワード再設定の画面（Cloudflare 移行の CF-6。3つのアプリで共通）
  ================================================================
  以前は、各アプリの src/app/login/LoginScreen.tsx が Amplify UI の Authenticator（ログインの画面一式を用意してくれる部品）を
  使っていました。新しいログインのしくみ（Better Auth。apps/api の /auth/*）に移るので、
  auth-client.ts の関数を呼ぶ自前の画面に置きかえ、基本情報（fe）・AWS 認定（aif）・入口（portal）で共通にしました。
  流れは、以前の Authenticator と同じです。

  ■ 流れ
    ログイン       … メールアドレス・パスワード → signIn → onDone
                      まだメールアドレスを確かめていない人（EMAIL_NOT_VERIFIED）は、確認コードを送り直して「確認コードの入力」へ
    新規登録       … メールアドレス・パスワード・パスワード（確認）・同意のチェック → signUp → 確認コードの入力
    確認コードの入力 … 6けたのコード → verifyEmail（確かめると、そのままログインした状態になる）→ onDone
    パスワードを忘れたとき … メールアドレス → requestPasswordReset → 確認コード・新しいパスワード → resetPassword
                      → 「パスワードを変えました…」を出して、ログインのタブへ

    ログインが終わったあとの「戻り先への移動」は、この部品ではしません。
    各アプリの LoginScreen が useAuthStatus（api/use-auth-status.ts）でログイン状態を読み、移動します（以前と同じ考え方）。
    signIn・verifyEmail が終わると auth-client.ts が「ログインした」知らせを流し、useAuthStatus が "authenticated" に変わるためです。
    onDone は、それとは別に「終わった」ことを知らせたいとき（入力欄を消す・計測するなど）に使います。

  ■ パスワードは、この部品から API（/api/auth/…）へ、そのまま送るだけです
    保存したり、ログに書いたりはしません（CLAUDE.md のルール3）。
    パスワードの決まりや確認コードの形は、送る前にここでも確かめますが（auth-screen-logic.ts）、
    それは「どこを直せばよいか」をすぐ伝えるための補助で、本当の確かめは API が行います（ルール2）。

  ■ タブについて（Tabs.tsx を使わない理由）
    共通の Tabs.tsx は、すべてのパネルを最初から HTML に入れて、選んでいないものを隠す作りです（検索エンジンのため）。
    ログイン画面でそうすると、「メールアドレス」の入力欄が2つ（ログイン用と新規登録用）同時にあることになり、
    パスワード再設定のあとに「ログインのタブへ戻す」こともできません（Tabs は、選んでいるタブを外から変えられない）。
    そこで、同じ見た目・同じキーボード操作（← → Home End）のタブを、この中に小さく作り、選んでいるパネルだけを出します。

  ■ 同意のチェックボックス（docs/spec/07-legal.md 4章。開発者の決定 2026-11-10。以前の SignUpConsent.tsx の考え方のまま）
    チェックを入れるまで「アカウントを作る」を押せません。
    「同意して登録」と書いておくだけだと、読まずに押した人も「同意した」ことになり、同意を確かめた証拠として弱いためです。
    リンクは新しいタブで開きます（同じタブで開くと、入力中のメールアドレスやパスワードが消えてしまうため）。

  "use client" ＝ この部品はブラウザの側で動く（入力の値を覚える useState や、押したときの処理を使うため）。
*/

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type JSX,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import {
  AuthError,
  requestPasswordReset,
  resetPassword,
  sendVerificationCode,
  signIn,
  signUp,
  verifyEmail,
} from "./api/auth-client";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_RULE_SUMMARY,
  RESET_DONE_MESSAGE,
  normalizeEmail,
  normalizeOtp,
  passwordRuleResults,
  validateEmail,
  validateOtp,
  validateResetPassword,
  validateSignIn,
  validateSignUp,
  type AuthStep,
} from "./auth-screen-logic";
import { buttonClass } from "./Button";

/** この部品が受け取る値 */
export type AuthScreenProps = {
  /** 利用規約の URL（以前の SignUpConsent のリンク先。各アプリの src/lib/brand.ts の TERMS_URL） */
  termsHref: string;
  /** プライバシーポリシーの URL（PRIVACY_URL） */
  privacyHref: string;
  /** ログインが終わったとき（新規登録の確認コードを確かめたあとも）に呼ばれる */
  onDone?: () => void;
  /** はじめに出すタブ（省略時はログイン） */
  initialTab?: "signIn" | "signUp";
};

/** 通信などで、AuthError 以外の思いがけないエラーが起きたときの文 */
const UNEXPECTED_ERROR = "うまくいきませんでした。時間をおいてもう一度お試しください";

/** 入力欄の見た目（文字は16px以上にする。iPhone は16px より小さい入力欄を選ぶと、画面を勝手に拡大するため） */
const INPUT_CLASS =
  "block w-full min-h-11 rounded-lg border border-line bg-white px-3 py-2 text-base text-ink " +
  "focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-sel disabled:bg-bg";

/** 文中のリンクの見た目（下線つき。キーボードで選んだときに太い枠を出す） */
const LINK_CLASS =
  "font-bold text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * エラーを、画面に出す文にする。
 * auth-client.ts の AuthError は、日本語の文（message）を持っているので、それを出します。
 * それ以外のエラーの中身（英語の技術的な文など）は、利用者には意味が分からないので出しません。
 *
 * @param e 受け取ったエラー
 */
function errorMessage(e: unknown): string {
  return e instanceof AuthError ? e.message : UNEXPECTED_ERROR;
}

/**
 * ラベルつきの入力欄（1つ分）。
 * <label htmlFor> と入力欄の id を結ぶので、ラベルを押すと入力欄が選ばれ、読み上げソフトもラベルを読みます。
 *
 * @param props.label ラベル（読み上げられる名前。E2E もこの名前で入力欄を探す）
 * @param props.hint 入力欄の下に出す補足（入力欄の aria-describedby で結ぶ）
 * そのほか（type・value・onChange・autoComplete など）は、ふつうの <input> と同じ
 */
function Field({
  label,
  hint,
  ...rest
}: { label: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  // useId ＝ React が、ページの中で重ならない id を作ってくれるしくみ
  const id = useId();
  const hintId = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-bold text-ink">
        {label}
      </label>
      <input id={id} className={INPUT_CLASS} aria-describedby={hint ? hintId : undefined} {...rest} />
      {hint && (
        <div id={hintId} className="mt-1 text-sm leading-relaxed text-sub">
          {hint}
        </div>
      )}
    </div>
  );
}

/**
 * パスワードの決まりの案内。決まりの1つ1つに、合っていれば「✓」を付けます。
 * 色だけで伝えないよう、記号と「（OK）」の文字でも示します（アクセシビリティ）。
 *
 * @param props.password 入力中のパスワード
 */
function PasswordRules({ password }: { password: string }) {
  return (
    <>
      <p>{PASSWORD_RULE_SUMMARY}</p>
      <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
        {passwordRuleResults(password).map((rule) => (
          <li key={rule.id} className={rule.ok ? "font-bold text-ok" : ""}>
            <span aria-hidden="true">{rule.ok ? "✓ " : "・"}</span>
            {rule.label}
            {rule.ok && <span className="sr-only">（OK）</span>}
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * 「入力した文字を表示する」のチェックボックス。
 * スマートフォンでは打ちまちがいに気づきにくいので、パスワードを見て確かめられるようにします。
 * ラベルに「パスワード」の文字を入れないのは、「パスワード」のラベルの入力欄を探すとき（E2E など）に、まぎれないようにするためです。
 *
 * @param props.checked 表示しているか
 * @param props.onChange 切りかえたとき
 */
function ShowPasswordToggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-sub">
      <input type="checkbox" className="size-4 accent-navy" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      入力した文字を表示する
    </label>
  );
}

/**
 * 新しいタブで開くリンク（利用規約・プライバシーポリシー）。
 * rel="noopener noreferrer" ＝ 開いた先のページから、元のタブ（window.opener）を操作できないようにする指定。
 * 付けないと、開いた先が元のタブを偽のページに書きかえる悪用（タブナビング）ができてしまうためです。
 *
 * @param props.href 開くページ
 * @param props.noteId 「新しいタブで開きます」と書いた文の id（読み上げソフトに補足として伝える）
 * @param props.children リンクの文字
 */
function NewTabLink({ href, noteId, children }: { href: string; noteId: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-describedby={noteId} className={LINK_CLASS}>
      {children}
    </a>
  );
}

/**
 * ログイン・新規登録・パスワード再設定の画面。
 *
 * @param props.termsHref 利用規約の URL
 * @param props.privacyHref プライバシーポリシーの URL
 * @param props.onDone ログインが終わったときに呼ばれる
 * @param props.initialTab はじめに出すタブ（"signIn" か "signUp"）
 * @returns 画面
 */
export function AuthScreen({ termsHref, privacyHref, onDone, initialTab = "signIn" }: AuthScreenProps): JSX.Element {
  // useState ＝ 部品の中で値を覚えておくしくみ。値が変わると、その部分だけ描き直される
  const [step, setStep] = useState<AuthStep>(initialTab);
  // 入力の値。メールアドレスは、ログイン・新規登録・再設定で共通にする（タブを切りかえても打ち直さずに済むように）
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otp, setOtp] = useState("");
  const [consent, setConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // 画面に出す文。error はエラー（role="alert"）、info はお知らせ（role="status"）
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  // 送信中か（送信中はボタンを押せなくする。2回押して、確認コードのメールが2通届くことなどを防ぐ）
  const [busy, setBusy] = useState(false);
  /*
    busy（useState）の値は、描き直したあとで変わります。とても速く2回押すと、2回目も「まだ送信中ではない」と読めてしまうので、
    すぐに変わる useRef の入れ物にも、送信中かどうかを入れておきます（二重送信を確実に防ぐため）。
  */
  const busyRef = useRef(false);

  const tabsId = useId();
  const consentNoteId = useId();
  // useRef ＝ 描き直しても変わらない入れ物。キーボードで移ったタブに、フォーカスを移すために使う
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // フォームを囲む入れ物（段階が変わったときに、最初の入力欄へフォーカスを移すために使う）
  const panelRef = useRef<HTMLDivElement>(null);
  // 段階が変わったあとに、最初の入力欄へフォーカスを移すか（タブを選んだときは、タブにフォーカスを残すので移さない）
  const focusFirstField = useRef(false);
  // 送信の前にフォーカスがあった入力欄・ボタン（送信中に押せなくなってフォーカスが外れるので、終わったら戻す）
  const focusBeforeSubmit = useRef<HTMLElement | null>(null);

  /*
    useEffect ＝ 描き終わったあとに動かす処理。[step, busy] と書くと、そのどちらかが変わったときだけ動きます。
    「パスワードを忘れた方」「戻る」などを押すと、押したボタンが画面から消えるので、フォーカス（キーボードで操作している場所）が
    ページの先頭に戻ってしまいます。キーボードや読み上げソフトで使う人が迷わないよう、新しい段階の最初の入力欄へ移します。
  */
  useEffect(() => {
    // 送信中は入力欄が押せない（disabled）ので、フォーカスを移せない。送信が終わってから移す
    if (busy || !focusFirstField.current) return;
    focusFirstField.current = false;
    panelRef.current?.querySelector<HTMLInputElement>("input")?.focus();
  }, [step, busy]);

  /*
    送信が終わったら（busy が false に戻ったら）、送信の前にフォーカスがあった場所へ戻します。
    送信中は fieldset の disabled で入力欄やボタンが押せなくなり、そのときフォーカスが外れるため、
    エラーが出たあとに、キーボードで続きの操作ができるようにします（段階が変わって、その場所が消えていたら戻さない）。
  */
  useEffect(() => {
    if (busy) return;
    const el = focusBeforeSubmit.current;
    focusBeforeSubmit.current = null;
    if (el && el.isConnected && (document.activeElement === null || document.activeElement === document.body)) el.focus();
  }, [busy]);

  /**
   * 段階を切りかえる。前の段階のエラーとパスワードの入力は消します
   * （前の画面のエラーが残っていると、今の画面のことだと誤解されるため。パスワードは、画面に残しておかないため）。
   *
   * @param next 次の段階
   * @param message 次の画面に出すお知らせ（省略できる）
   * @param moveFocus 次の段階の最初の入力欄へフォーカスを移すか（タブを選んだときは false）
   */
  function goTo(next: AuthStep, message: string | null = null, moveFocus = true) {
    focusFirstField.current = moveFocus && next !== step;
    setStep(next);
    setError(null);
    setInfo(message);
    setPassword("");
    setConfirm("");
    setOtp("");
    setShowPassword(false);
  }

  /**
   * 送信の処理を包む。送信中の印を付け、エラーは画面に出す文に直します。
   * async/await ＝ 通信の結果を待ってから次へ進む書き方。await の行で、結果が届くまで待ちます。
   *
   * @param e フォームの送信の出来事（ページの読み込み直しを止めるために使う）
   * @param action 本当の処理（問題がなければ何も返さない）
   */
  async function submit(e: FormEvent<HTMLFormElement> | null, action: () => Promise<void>) {
    // preventDefault ＝ フォームの標準の動き（ページを読み込み直して送る）を止める。送信は fetch で行うため
    e?.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    focusBeforeSubmit.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setInfo(null);
      setError(errorMessage(err));
    } finally {
      // finally ＝ うまくいっても、エラーでも、最後に必ず動く部分
      busyRef.current = false;
      setBusy(false);
    }
  }

  /** ログインする。メールアドレスの確認が済んでいなければ、コードを送り直して確認コードの入力へ */
  const onSignIn = (e: FormEvent<HTMLFormElement>) =>
    submit(e, async () => {
      const addr = normalizeEmail(email);
      const invalid = validateSignIn({ email: addr, password });
      if (invalid) return setError(invalid);
      try {
        await signIn(addr, password);
      } catch (err) {
        if (err instanceof AuthError && err.code === "EMAIL_NOT_VERIFIED") {
          await sendVerificationCode(addr);
          setEmail(addr);
          goTo("confirmSignUp", `メールアドレスの確認が済んでいません。${addr} に確認コードを送りました`);
          return;
        }
        throw err;
      }
      onDone?.();
    });

  /** 新規登録する。メールに確認コードが届くので、確認コードの入力へ */
  const onSignUp = (e: FormEvent<HTMLFormElement>) =>
    submit(e, async () => {
      const addr = normalizeEmail(email);
      const invalid = validateSignUp({ email: addr, password, confirm, consent });
      if (invalid) return setError(invalid);
      await signUp(addr, password);
      setEmail(addr);
      goTo("confirmSignUp", `${addr} に確認コードを送りました。メールに書かれた6けたの数字を入れてください`);
    });

  /** 確認コードで、メールアドレスを確かめる（確かめると、そのままログインした状態になる） */
  const onConfirm = (e: FormEvent<HTMLFormElement>) =>
    submit(e, async () => {
      const code = normalizeOtp(otp);
      const invalid = validateOtp(code);
      if (invalid) return setError(invalid);
      await verifyEmail(email, code);
      onDone?.();
    });

  /** メールアドレスの確認コードを送り直す */
  const onResendVerification = () =>
    submit(null, async () => {
      await sendVerificationCode(email);
      setInfo(`${email} に確認コードを送り直しました`);
    });

  /** パスワードを忘れたとき：確認コードを送る */
  const onForgot = (e: FormEvent<HTMLFormElement>) =>
    submit(e, async () => {
      const addr = normalizeEmail(email);
      const invalid = validateEmail(addr);
      if (invalid) return setError(invalid);
      await requestPasswordReset(addr);
      setEmail(addr);
      // 登録されていないアドレスでも同じ答えになる（API の動き。登録の有無を知られないため）ので、「登録されていれば」と書く
      goTo("resetPassword", `${addr} が登録されていれば、確認コードを送りました`);
    });

  /** パスワードを忘れたとき：確認コードを送り直す */
  const onResendReset = () =>
    submit(null, async () => {
      await requestPasswordReset(email);
      setInfo(`${email} が登録されていれば、確認コードを送り直しました`);
    });

  /** パスワードを決め直す。終わったら、ログインのタブへ戻る */
  const onReset = (e: FormEvent<HTMLFormElement>) =>
    submit(e, async () => {
      const code = normalizeOtp(otp);
      const invalid = validateResetPassword({ otp: code, password, confirm });
      if (invalid) return setError(invalid);
      await resetPassword(email, code, password);
      goTo("signIn", RESET_DONE_MESSAGE);
    });

  // お知らせとエラー（どの段階でも、フォームの上に出す）
  const messages = (
    <>
      {info && (
        <p role="status" className="mb-4 rounded-lg border border-l-4 border-ok/30 border-l-ok bg-green-50 p-3 text-sm leading-relaxed">
          {info}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-l-4 border-ng/30 border-l-ng bg-red-50 p-3 text-sm font-bold leading-relaxed text-ng">
          <span aria-hidden="true">× </span>
          {error}
        </p>
      )}
    </>
  );

  const passwordType = showPassword ? "text" : "password";

  /** ログインのフォーム */
  function renderSignIn() {
    return (
      <form onSubmit={onSignIn} noValidate>
        {/* fieldset の disabled ＝ 中の入力欄とボタンを、まとめて押せなくする（送信中） */}
        <fieldset disabled={busy} className="space-y-4">
          <Field label="メールアドレス" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <div>
            <Field label="パスワード" type={passwordType} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <ShowPasswordToggle checked={showPassword} onChange={setShowPassword} />
          </div>
          <button type="submit" className={buttonClass("primary", "md", "w-full")} aria-busy={busy}>
            ログイン
          </button>
          <div className="text-center">
            <button type="button" className={`${LINK_CLASS} min-h-11 text-sm`} onClick={() => goTo("forgotPassword")}>
              パスワードを忘れた方
            </button>
          </div>
        </fieldset>
      </form>
    );
  }

  /** 新規登録のフォーム */
  function renderSignUp() {
    return (
      <form onSubmit={onSignUp} noValidate>
        <fieldset disabled={busy} className="space-y-4">
          <Field label="メールアドレス" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field
            label="パスワード"
            type={passwordType}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX_LENGTH}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint={<PasswordRules password={password} />}
          />
          <div>
            <Field
              label="パスワード（確認）"
              type={passwordType}
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              hint={confirm && confirm !== password ? "上のパスワードと合っていません" : undefined}
            />
            <ShowPasswordToggle checked={showPassword} onChange={setShowPassword} />
          </div>
          {/*
            同意のチェックボックス（以前の SignUpConsent.tsx と同じ文言）。
            ラベル（label）の中にリンクを置いています。ラベルの文字を押すとチェックが切りかわりますが、
            リンクの部分を押したときは、チェックは変わらず、リンクが開きます（ブラウザの決まり）。
            「利用規約とプライバシーポリシーに同意します」がひと続きの文として読めるよう、文の途中で改行しない
            （JSX では、文字の途中の改行は半角スペースになるため）。
          */}
          <div data-testid="signup-consent" className="text-sm leading-relaxed text-ink">
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                className="mt-1 size-5 shrink-0 accent-navy"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>
                <NewTabLink href={termsHref} noteId={consentNoteId}>利用規約</NewTabLink>と<NewTabLink href={privacyHref} noteId={consentNoteId}>プライバシーポリシー</NewTabLink>に同意します
              </span>
            </label>
            {/* 上の2つのリンクの aria-describedby で、この文を補足として読み上げる */}
            <p id={consentNoteId} className="mt-1 text-sub">
              （リンクは新しいタブで開くので、入力中の内容は消えません）
            </p>
          </div>
          {/* チェックを入れるまで押せない（validateSignUp でも、念のため確かめる） */}
          <button type="submit" className={buttonClass("primary", "md", "w-full")} disabled={!consent} aria-busy={busy}>
            アカウントを作る
          </button>
          {!consent && <p className="text-center text-sm text-sub">同意のチェックを入れると、ボタンを押せます</p>}
        </fieldset>
      </form>
    );
  }

  /** 確認コードの入力（新規登録のあと・確認が済んでいない人のログインのあと） */
  function renderConfirm() {
    return (
      <form onSubmit={onConfirm} noValidate>
        <fieldset disabled={busy} className="space-y-4">
          <h2 className="text-lg font-bold text-navy">メールアドレスの確認</h2>
          <Field
            label="確認コード"
            autoComplete="one-time-code"
            inputMode="numeric"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            hint="メールに届いた6けたの数字です（10分のあいだ使えます）。届かないときは、迷惑メールのフォルダも確かめてください"
          />
          <button type="submit" className={buttonClass("primary", "md", "w-full")} aria-busy={busy}>
            確認する
          </button>
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className={buttonClass("secondary")} onClick={onResendVerification}>
              コードを送り直す
            </button>
            <button type="button" className={buttonClass("secondary")} onClick={() => goTo("signIn")}>
              戻る
            </button>
          </div>
        </fieldset>
      </form>
    );
  }

  /** パスワードを忘れたとき：メールアドレスの入力 */
  function renderForgot() {
    return (
      <form onSubmit={onForgot} noValidate>
        <fieldset disabled={busy} className="space-y-4">
          <h2 className="text-lg font-bold text-navy">パスワードの再設定</h2>
          <Field
            label="メールアドレス"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            hint="登録したメールアドレスに、パスワードを決め直すための確認コードを送ります"
          />
          <button type="submit" className={buttonClass("primary", "md", "w-full")} aria-busy={busy}>
            コードを送る
          </button>
          <button type="button" className={buttonClass("secondary", "md", "w-full")} onClick={() => goTo("signIn")}>
            戻る
          </button>
        </fieldset>
      </form>
    );
  }

  /** パスワードを忘れたとき：確認コードと新しいパスワードの入力 */
  function renderReset() {
    return (
      <form onSubmit={onReset} noValidate>
        <fieldset disabled={busy} className="space-y-4">
          <h2 className="text-lg font-bold text-navy">新しいパスワードを決める</h2>
          <Field
            label="確認コード"
            autoComplete="one-time-code"
            inputMode="numeric"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            hint="メールに届いた6けたの数字です（10分のあいだ使えます）"
          />
          <Field
            label="新しいパスワード"
            type={passwordType}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX_LENGTH}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint={<PasswordRules password={password} />}
          />
          <div>
            <Field
              label="新しいパスワード（確認）"
              type={passwordType}
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              hint={confirm && confirm !== password ? "上のパスワードと合っていません" : undefined}
            />
            <ShowPasswordToggle checked={showPassword} onChange={setShowPassword} />
          </div>
          <button type="submit" className={buttonClass("primary", "md", "w-full")} aria-busy={busy}>
            パスワードを変える
          </button>
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className={buttonClass("secondary")} onClick={onResendReset}>
              コードを送り直す
            </button>
            <button type="button" className={buttonClass("secondary")} onClick={() => goTo("signIn")}>
              戻る
            </button>
          </div>
        </fieldset>
      </form>
    );
  }

  // ---- タブ（ログイン・新規登録）。それ以外の段階では、タブを出さずに、その段階の入力だけを出す ----
  const tabs = [
    { id: "signIn", label: "ログイン" },
    { id: "signUp", label: "新規登録" },
  ] as const;
  const onTabsView = step === "signIn" || step === "signUp";

  /**
   * キーボードでタブを移る（← → Home End。Tabs.tsx と同じ操作）。
   *
   * @param e キーを押した出来事
   * @param index 今いるタブの番号
   */
  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : e.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault(); // ページがスクロールしないように
    goTo(tabs[next].id, null, false);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="rounded-xl border border-line/70 bg-paper shadow-[0_1px_2px_rgb(16_24_40/0.04),0_2px_8px_rgb(16_24_40/0.04)]">
      {onTabsView ? (
        <>
          {/*
            タブの並び（WAI-ARIA の「タブ」の決まり。くわしくは Tabs.tsx の先頭の説明）。
            role="tab" にしているので、「ログイン」のタブと「ログイン」のボタンは、役割（role）で区別できます。
          */}
          <div role="tablist" aria-label="ログインと新規登録" className="flex border-b border-line">
            {tabs.map((tab, i) => {
              const selected = tab.id === step;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${tabsId}-tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls={`${tabsId}-panel`}
                  tabIndex={selected ? 0 : -1}
                  disabled={busy}
                  onClick={() => {
                    if (!selected) goTo(tab.id, null, false);
                  }}
                  onKeyDown={(e) => onTabKeyDown(e, i)}
                  className={[
                    "-mb-px min-h-12 flex-1 border-b-[3px] px-4 py-2 font-bold transition-colors",
                    "focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-sel",
                    selected ? "border-navy text-navy" : "border-transparent text-sub hover:border-line hover:text-ink",
                  ].join(" ")}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          {/* 選んでいるタブのパネルだけを出す（同じラベルの入力欄が、隠れたまま2つ並ばないように） */}
          <div ref={panelRef} role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-tab-${step}`} className="p-4 sm:p-6">
            {messages}
            {step === "signIn" ? renderSignIn() : renderSignUp()}
          </div>
        </>
      ) : (
        <div ref={panelRef} className="p-4 sm:p-6">
          {messages}
          {step === "confirmSignUp" && renderConfirm()}
          {step === "forgotPassword" && renderForgot()}
          {step === "resetPassword" && renderReset()}
        </div>
      )}
    </div>
  );
}
