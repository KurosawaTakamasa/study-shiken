# Stripe Checkout Studio の設定（M4 の参考資料）

開発者が Stripe の Checkout Studio で作った設定と、そこから出力された「Stripe 組み込み用のプロンプト」を保存したものです（2026-11-08）。

**このファイルの扱い**

- これは**参考資料**です。実装の決まりは `docs/spec/04-billing.md` が優先します。
- 下のプロンプトは一般向けのひな形なので、そのまま実行しません。このプロジェクトとの違いは次のとおりです（04-billing.md に反映済み）。
  - Checkout Session を作るのは Next.js の API ルートではなく、ログインを確認する Lambda `createCheckoutSession`（M4。ログインは M2 で作る）
  - `mode` はプランで切り替える（月額＝`subscription`、3か月パック＝`payment`）。`payment_method_collection` は月額のときだけ付ける
  - `line_items` の価格は `lookup_key`（`monthly_500` / `pass_90d_1200`）で探した Price を使う（`scripts/stripe-setup.ts`）
  - 秘密鍵は `.env` ではなく Amplify の `secret()` で渡す。公開鍵（publishable key）だけは画面側で使うので、環境変数で渡してよい
  - Webhook は 04-billing.md 4-2 の決まり（署名の確認、二重処理の防止、最新の状態の取り直し、パックの二重延長の防止）で作る
  - `STRIPE_INTEGRATION_TODO.md` は作らない（残りの作業は `docs/progress.md` で管理する）
- そのまま使うもの：`fixed_by_ui` の値、API バージョン `2026-03-25.dahlia`、Stripe.js の読み込み方、フォームの見た目（appearance）、フォームの作り方（`initCheckoutFormSdk` → `createForm` → `mount` → `confirm`）

---

以下、開発者が貼り付けたプロンプトの原文です。

## Stripe integration task

### Objective

Make the minimal changes needed to integrate Stripe Checkout. This integration has two parts — complete **both**.

## Part 1 — Server-side

### Scenario detection

Scan the codebase for an existing Stripe Checkout Session API call. Look for patterns such as:
- `stripe.checkout.sessions.create(...)`
- `Stripe::Checkout::Session.create(...)` (Ruby)
- Any equivalent in the user's language or framework that creates a Stripe Checkout Session

**Scenario A — Existing Checkout Session API call found**

1. Locate every place in the codebase where a Checkout Session is created.
2. Update ONLY the parameters of that call to match the `fixed_by_ui` values from the Field Intents section below.
3. **Preserve** any `sample_only` parameters (`mode`, `line_items`) that already exist in the user's code with real, non-placeholder values. Do NOT replace them with sample placeholders.
4. Remove any parameters that are absent from the Field Intents (they are no longer configured).
5. Do not touch any other code — no new files, no new routes, no refactoring, no restructuring.
6. Create or update `STRIPE_INTEGRATION_TODO.md` only for `sample_only` parameters that are still using placeholder values or are missing from the call.

**Scenario B — No Checkout Session API call found**

1. Add a minimal new server-side endpoint in the user's existing server framework that calls `stripe.checkout.sessions.create(...)` (or `Stripe::Checkout::Session.create(...)` in Ruby).
2. Use the `fixed_by_ui` parameters from Field Intents and the `sample_only` placeholder values from the sample below.
3. Do not add infrastructure that likely already exists (env loading, webhook handlers, middleware, auth). Add only what is verifiably absent.
4. Adapt to the user's language, framework, and conventions. The sample below is a reference only — do not copy it verbatim.
5. Create `STRIPE_INTEGRATION_TODO.md` listing all `sample_only` placeholders and remaining setup steps.

In both scenarios, server-side changes must be surgical and minimal.

### Precedence rules

When instructions conflict, follow this order:
1. `fixed_by_ui` values are authoritative — configured by the user in the Checkout Studio UI. Use as-is.
2. `sample_only` values are placeholders for Scenario B only. In Scenario A, if the parameter already exists in the user's code with a real value, keep the user's value — do NOT overwrite it with a placeholder. Only use `sample_only` placeholders when the parameter is missing entirely from the user's code.

### Field intents

Each Checkout Session parameter is annotated with its intent. Refer to the precedence rules above when using these values.

```json
{
  "ui_mode": {
    "intent": "fixed_by_ui",
    "value": "form"
  },
  "mode": {
    "intent": "sample_only",
    "hint": "Set to \"payment\" for one-time payments or \"subscription\" for recurring payments. Choose based on the product type."
  },
  "billing_address_collection": {
    "intent": "fixed_by_ui",
    "value": "auto"
  },
  "phone_number_collection": {
    "intent": "fixed_by_ui",
    "value": {
      "enabled": false
    }
  },
  "automatic_tax": {
    "intent": "fixed_by_ui",
    "value": {
      "enabled": false
    }
  },
  "payment_method_collection": {
    "intent": "fixed_by_ui",
    "value": "always"
  },
  "submit_type": {
    "intent": "fixed_by_ui",
    "value": "auto"
  },
  "integration_identifier": {
    "intent": "fixed_by_ui",
    "value": "custom_embedded_web_0001"
  },
  "line_items": {
    "intent": "sample_only",
    "hint": "Replace with your actual Stripe Price IDs from the Dashboard or API."
  }
}
```

### Rules

1. Adapt to the user's current stack (frameworks, language, auth, DB). Copy only the patterns necessary.
2. **Scenario A only**: Change only the parameters inside the existing Checkout Session creation call. Do not modify surrounding code.
3. **Scenario B only**: Persist and retrieve Stripe resource identifiers (e.g., `customer_id`, `subscription_id`) in the user's datastore, associated with existing domain models — only if the codebase already has a pattern for this.
4. For new embedded form integrations, use Stripe API version `2026-03-25.dahlia` or later and a server SDK release that supports that API version. No payment-form preview header is required on these versions. For existing integrations, follow the ui_mode versioning rule before changing API versions or headers.
5. All `fixed_by_ui` parameters must be used exactly as specified in the Field Intents above.
6. **Scenario B**: All `sample_only` parameters are placeholders — use them as-is, then list each one in `STRIPE_INTEGRATION_TODO.md` with instructions for the user to replace them. **Scenario A**: Keep the user's existing values for `sample_only` parameters; only document them in `STRIPE_INTEGRATION_TODO.md` if they still contain placeholder-like values (e.g., `price_...`).
7. When the task is complete, direct the user to `STRIPE_INTEGRATION_TODO.md` as the single source of truth for remaining setup steps.
8. The `mode` parameter must match the product type: use `"payment"` for one-time charges or `"subscription"` for recurring billing. Only include `payment_method_collection` when mode is `"subscription"`.
9. **Environment variable naming consistency**: Ensure that the variables names used in the `.env` file match those referenced in the code. If the project uses Vite, browser-accessible variables must be prefixed with `VITE_` (e.g. `VITE_STRIPE_PUBLISHABLE_KEY`); server-only variables (e.g. `STRIPE_SECRET_KEY`) must NOT use that prefix.
10. **ui_mode versioning**: Use `ui_mode: "form"` with API version `2026-03-25.dahlia` or later. Do not infer API support from a shared SDK version number across languages. If an existing integration must stay on a pre-Dahlia API version, preserve its `custom_checkout_payment_form_preview=v1` header and existing ui_mode; preserve `custom_checkout_payment_form_1` when using older Stripe.js. For those integrations, this compatibility rule takes precedence over the ui_mode field intent. Upgrade the server API version, SDK, and client integration together before removing legacy beta settings.

### Sample reference code — server (Scenario B only)

> [SAMPLE_ONLY] Use only when no existing Checkout Session API call exists (Scenario B).
> Do not copy verbatim. Adapt patterns to the user's existing architecture, frameworks, and conventions.
> For Scenario A (existing call found), ignore this section entirely.

```text filename=".env"
# Don't put any keys in code. See https://docs.stripe.com/keys-best-practices.
# API Keys can be stored as environment variables in this .env file, but
# it is recommended to use a secret management tool to store API Keys in production.
# Get these from the Stripe Dashboard -> https://dashboard.stripe.com/test/apikeys
# IMPORTANT: If using Vite, browser-accessible variables MUST be prefixed with VITE_
# (e.g. VITE_STRIPE_PUBLISHABLE_KEY). Server-only variables do NOT use this prefix.
# Choose the name that matches your build tool and use it consistently everywhere.
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
# Get this from the Stripe Dashboard -> https://dashboard.stripe.com/workbench/webhooks
STRIPE_WEBHOOK_SECRET=whsec_...
# Set this to the domain of your app
DOMAIN=http://localhost:3000
```

```js filename="server.js"
require("dotenv").config();
const { Stripe } = require("stripe");
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {apiVersion: '2026-03-25.dahlia'});

const express = require("express");
const app = express();

app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.post("/api/create-checkout-session", async (req, res) => {
  // TODO: Set mode to "subscription" if selling recurring products.
  const mode = "payment";

  // Use the fixed_by_ui parameters from the Field Intents section above.
  // line_items is sample_only — replace with real values, then list in TODO.
  // Only include payment_method_collection when mode is "subscription".
  const sessionParams = {
    // ... insert fixed_by_ui parameters from Field Intents ...
    mode,
    line_items: [{ price: "price_...", quantity: 1 }],
  };
  if (mode === "subscription") {
    sessionParams.payment_method_collection = "always"; // Use the fixed_by_ui value from Field Intents
  }
  const session = await stripe.checkout.sessions.create(sessionParams);

    res.json({ client_secret: session.client_secret });
});

app.post("/api/webhook", express.raw({ type: "application/json" }), (req, res) => {
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
  let event = req.body;

  if (endpointSecret) {
    const signature = req.headers["stripe-signature"];
    try {
      event = stripe.webhooks.constructEvent(req.body, signature, endpointSecret);
    } catch (err) {
      console.log("Webhook signature verification failed.", err.message);
      return res.sendStatus(400);
    }
  }

  switch (event.type) {
    case "checkout.session.completed":
      const session = event.data.object;
      console.log("Checkout completed:", session.id);
      // Fulfill the purchase, grant access, etc.

      // Verify terms of service acceptance
      if (session.consent?.terms_of_service === "accepted") {
        console.log("Customer accepted terms of service");
      }

      // Check promotional email consent (opt_in or opt_out)
      if (session.consent?.promotions === "opt_in") {
        const email = session.customer_details?.email;
        console.log("Customer opted in for promotional emails:", email);
        // Add email to your marketing list
      }
      break;
    default:
      console.log("Unhandled event type:", event.type);
  }

  res.sendStatus(200);
});

app.listen(4242, () => console.log("Server running on port 4242"));
```

### Integration summary

You will be using Embedded form (build a custom payment form) to accept payments.


## Part 2 — Client-side

> **このアプリでの変更（M5）**：下の appearance の色は Checkout Studio が出した値です。アプリでは、開発者の判断でアプリの色（紺 `#1f3a68` など。`src/app/globals.css`）に合わせて変えています。実際の値は `src/components/pricing/CheckoutForm.tsx` の `APPEARANCE` を見てください。

The embedded form renders in a Stripe-hosted iframe. Use the following client setup for new integrations or integrations upgrading to Dahlia or later. If an existing integration must remain on older Stripe.js, preserve its initialization methods and required beta flags.

1. **Load Stripe.js** in your HTML `<head>` directly from `https://js.stripe.com/dahlia/stripe.js` — never bundle or self-host it (PCI requirement). The `stripe.initCheckoutFormSdk(...)` method requires Dahlia or later.
2. **Initialize Stripe** with your publishable key:
```js
const stripe = Stripe('<your-publishable-key>');
```
3. **The server endpoint must return JSON**, not a redirect. Verify or update it to return `{client_secret: session.client_secret}`.
4. **Fetch the client secret** and initialize the Checkout Form SDK, passing the configured appearance:
```js
const appearance = {
  "theme": "stripe",
  "labels": "auto",
  "inputs": "spaced",
  "variables": {
    "borderRadius": "4px",
    "colorBackground": "#ffffff",
    "colorDanger": "#df1b41",
    "colorPrimary": "#0570de",
    "colorSuccess": "#00c853",
    "colorText": "#30313d",
    "fontFamily": "default",
    "fontSizeBase": "16px",
    "spacingUnit": "4px"
  }
};

const clientSecret = fetch('/api/create-checkout-session', {method: 'POST'})
  .then((response) => response.json())
  .then((json) => json.client_secret);
const checkout = stripe.initCheckoutFormSdk({clientSecret, appearance});
```
5. **Add a container element** in your HTML where the form will render:
```html
<div id="checkout-form"></div>
```
6. **Create, mount, and wire the confirm event**:
```js
const form = checkout.createForm({layout: 'expanded'});
form.mount('#checkout-form');

const loadActionsResult = await checkout.loadActions();
if (loadActionsResult.type === 'success') {
  form.on('confirm', async (event) => {
    try {
      await loadActionsResult.actions.confirm({formConfirmEvent: event});
    } catch (error) {
      console.error('Payment confirmation error:', error);
    }
  });
}
```
### Output requirements

After completing the integration, create a `STRIPE_INTEGRATION_TODO.md` file in the repository. This file is the single source of truth — when the task is done, direct the user to it for all remaining steps.

The file must contain:

#### Values to replace

List the files that contain placeholder values as relative markdown links, then list every placeholder field the user must update:

```
## Values to Replace

The following values are placeholders and must be updated before going live.

**Files containing placeholders:**
- [server/checkout.js](server/checkout.js)

| Field | Current Value | What to Set |
|-------|--------------|-------------|
| mode | payment | Set to "payment" for one-time charges or "subscription" for recurring billing. |
| line_items[].price | price_... | Your actual Stripe Price ID from the Dashboard (https://dashboard.stripe.com/prices) or API. |
```

#### Configured parameters

List the files where Checkout Studio parameters were placed as relative markdown links, then list the parameters and their values:

```
## Configured Parameters

These parameters were configured in Checkout Studio and are already set correctly.

**Files containing these parameters:**
- [server/checkout.js](server/checkout.js)

| Parameter | Value |
|-----------|-------|
| billing_address_collection | required |
```

#### Setup and next steps

- Setup instructions (environment variables, API keys, dependencies)
- Project structure of new files created
- How the integration works (flow overview)
- Testing credit card numbers and test modes
- Next steps (updating products, fulfillment, order tracking)
- Resources: https://support.stripe.com and https://docs.stripe.com/mcp
