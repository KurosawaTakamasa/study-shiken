var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// ../../node_modules/@opennextjs/cloudflare/dist/api/cloudflare-context.js
var cloudflareContextSymbol = /* @__PURE__ */ Symbol.for("__cloudflare-context__");
function getCloudflareContext(options = { async: false }) {
  return options.async ? getCloudflareContextAsync() : getCloudflareContextSync();
}
function getCloudflareContextFromGlobalScope() {
  const global = globalThis;
  return global[cloudflareContextSymbol];
}
function inSSG() {
  const global = globalThis;
  return global.__NEXT_DATA__?.nextExport === true;
}
function getCloudflareContextSync() {
  const cloudflareContext = getCloudflareContextFromGlobalScope();
  if (cloudflareContext) {
    return cloudflareContext;
  }
  if (inSSG()) {
    throw new Error(`

ERROR: \`getCloudflareContext\` has been called in sync mode in either a static route or at the top level of a non-static one, both cases are not allowed but can be solved by either:
  - make sure that the call is not at the top level and that the route is not static
  - call \`getCloudflareContext({async: true})\` to use the \`async\` mode
  - avoid calling \`getCloudflareContext\` in the route
`);
  }
  throw new Error(initOpenNextCloudflareForDevErrorMsg);
}
async function getCloudflareContextAsync() {
  const cloudflareContext = getCloudflareContextFromGlobalScope();
  if (cloudflareContext) {
    return cloudflareContext;
  }
  const inNodejsRuntime = process.env.NEXT_RUNTIME === "nodejs";
  if (inNodejsRuntime || inSSG()) {
    const cloudflareContext2 = await getCloudflareContextFromWrangler();
    addCloudflareContextToNodejsGlobal(cloudflareContext2);
    return cloudflareContext2;
  }
  throw new Error(initOpenNextCloudflareForDevErrorMsg);
}
function addCloudflareContextToNodejsGlobal(cloudflareContext) {
  const global = globalThis;
  global[cloudflareContextSymbol] = cloudflareContext;
}
async function getCloudflareContextFromWrangler(options) {
  const { getPlatformProxy } = await import(
    /* webpackIgnore: true */
    `${"__wrangler".replaceAll("_", "")}`
  );
  const environment = options?.environment ?? process.env.NEXT_DEV_WRANGLER_ENV;
  const { env, cf, ctx } = await getPlatformProxy({
    ...options,
    // The `env` passed to the fetch handler does not contain variables from `.env*` files.
    // because we invoke wrangler with `CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV`=`"false"`.
    // Initializing `envFiles` with an empty list is the equivalent for this API call.
    envFiles: [],
    environment
  });
  return {
    env,
    cf,
    ctx
  };
}
var initOpenNextCloudflareForDevErrorMsg = `

ERROR: \`getCloudflareContext\` has been called without having called \`initOpenNextCloudflareForDev\` from the Next.js config file.
You should update your Next.js config file as shown below:

   \`\`\`
   // next.config.mjs

   import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

   initOpenNextCloudflareForDev();

   const nextConfig = { ... };
   export default nextConfig;
   \`\`\`

`;

// ../../node_modules/@opennextjs/cloudflare/dist/api/overrides/asset-resolver/index.js
var resolver = {
  name: "cloudflare-asset-resolver",
  async maybeGetAssetResult(event) {
    const { ASSETS } = getCloudflareContext().env;
    if (!ASSETS || !isUserWorkerFirst(globalThis.__ASSETS_RUN_WORKER_FIRST__, event.rawPath)) {
      return void 0;
    }
    const { method, headers } = event;
    if (method !== "GET" && method != "HEAD") {
      return void 0;
    }
    const url = new URL(event.rawPath, "https://assets.local");
    const response = await ASSETS.fetch(url, {
      headers,
      method,
      // Redirects (e.g. to the canonical encoding of the path or from `_redirects`) are returned to the client
      // so that the middleware runs for the target.
      redirect: "manual"
    });
    if (response.status === 404) {
      await response.body?.cancel();
      return void 0;
    }
    return {
      type: "core",
      statusCode: response.status,
      headers: Object.fromEntries(response.headers.entries()),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      body: getResponseBody(method, response),
      isBase64Encoded: false
    };
  }
};
function getResponseBody(method, response) {
  if (method === "HEAD") {
    return null;
  }
  return response.body || new ReadableStream();
}
function isUserWorkerFirst(runWorkerFirst, pathname) {
  if (!Array.isArray(runWorkerFirst)) {
    return runWorkerFirst ?? false;
  }
  let hasPositiveMatch = false;
  for (let rule of runWorkerFirst) {
    let isPositiveRule = true;
    if (rule.startsWith("!")) {
      rule = rule.slice(1);
      isPositiveRule = false;
    } else if (hasPositiveMatch) {
      continue;
    }
    const match = new RegExp(`^${rule.replace(/([[\]().*+?^$|{}\\])/g, "\\$1").replace("\\*", ".*")}$`).test(pathname);
    if (match) {
      if (isPositiveRule) {
        hasPositiveMatch = true;
      } else {
        return false;
      }
    }
  }
  return hasPositiveMatch;
}
var asset_resolver_default = resolver;

// ../../node_modules/@opennextjs/cloudflare/dist/api/config.js
function defineCloudflareConfig(config = {}) {
  const { incrementalCache, tagCache, queue, cachePurge, enableCacheInterception = false, routePreloadingBehavior = "none" } = config;
  return {
    default: {
      override: {
        wrapper: "cloudflare-node",
        converter: "edge",
        proxyExternalRequest: "fetch",
        incrementalCache: resolveIncrementalCache(incrementalCache),
        tagCache: resolveTagCache(tagCache),
        queue: resolveQueue(queue),
        cdnInvalidation: resolveCdnInvalidation(cachePurge)
      },
      routePreloadingBehavior
    },
    // node:crypto is used to compute cache keys
    edgeExternals: ["node:crypto"],
    cloudflare: {
      useWorkerdCondition: true
    },
    dangerous: {
      enableCacheInterception
    },
    middleware: {
      external: true,
      override: {
        wrapper: "cloudflare-edge",
        converter: "edge",
        proxyExternalRequest: "fetch",
        incrementalCache: resolveIncrementalCache(incrementalCache),
        tagCache: resolveTagCache(tagCache),
        queue: resolveQueue(queue)
      },
      assetResolver: () => asset_resolver_default
    }
  };
}
function resolveIncrementalCache(value = "dummy") {
  if (typeof value === "string") {
    return value;
  }
  return typeof value === "function" ? value : () => value;
}
function resolveTagCache(value = "dummy") {
  if (typeof value === "string") {
    return value;
  }
  return typeof value === "function" ? value : () => value;
}
function resolveQueue(value = "dummy") {
  if (typeof value === "string") {
    return value;
  }
  return typeof value === "function" ? value : () => value;
}
function resolveCdnInvalidation(value = "dummy") {
  if (typeof value === "string") {
    return value;
  }
  return typeof value === "function" ? value : () => value;
}

// ../../node_modules/@opennextjs/aws/dist/utils/error.js
var IgnorableError = class extends Error {
  constructor(message) {
    super(message);
    __publicField(this, "__openNextInternal", true);
    __publicField(this, "canIgnore", true);
    __publicField(this, "logLevel", 0);
    this.name = "IgnorableError";
  }
};
function isOpenNextError(e) {
  try {
    return "__openNextInternal" in e;
  } catch {
    return false;
  }
}

// ../../node_modules/@opennextjs/aws/dist/adapters/logger.js
function debug(...args) {
  if (globalThis.openNextDebug) {
    console.log(...args);
  }
}
function warn(...args) {
  console.warn(...args);
}
var DOWNPLAYED_ERROR_LOGS = [
  {
    clientName: "S3Client",
    commandName: "GetObjectCommand",
    errorName: "NoSuchKey"
  }
];
var isDownplayedErrorLog = (errorLog) => DOWNPLAYED_ERROR_LOGS.some((downplayedInput) => downplayedInput.clientName === errorLog?.clientName && downplayedInput.commandName === errorLog?.commandName && (downplayedInput.errorName === errorLog?.error?.name || downplayedInput.errorName === errorLog?.error?.Code));
function error(...args) {
  if (args.some((arg) => isDownplayedErrorLog(arg))) {
    return debug(...args);
  }
  if (args.some((arg) => isOpenNextError(arg))) {
    const error2 = args.find((arg) => isOpenNextError(arg));
    if (error2.logLevel < getOpenNextErrorLogLevel()) {
      return;
    }
    if (error2.logLevel === 0) {
      return console.log(...args.map((arg) => isOpenNextError(arg) ? `${arg.name}: ${arg.message}` : arg));
    }
    if (error2.logLevel === 1) {
      return warn(...args.map((arg) => isOpenNextError(arg) ? `${arg.name}: ${arg.message}` : arg));
    }
    return console.error(...args);
  }
  console.error(...args);
}
function getOpenNextErrorLogLevel() {
  const strLevel = process.env.OPEN_NEXT_ERROR_LOG_LEVEL ?? "1";
  switch (strLevel.toLowerCase()) {
    case "debug":
    case "0":
      return 0;
    case "error":
    case "2":
      return 2;
    default:
      return 1;
  }
}

// ../../node_modules/@opennextjs/cloudflare/dist/api/overrides/internal.js
import { createHash } from "node:crypto";
var debugCache = (name, ...args) => {
  if (process.env.NEXT_PRIVATE_DEBUG_CACHE) {
    console.log(`[${name}] `, ...args);
  }
};
var FALLBACK_BUILD_ID = "no-build-id";
var DEFAULT_PREFIX = "incremental-cache";
function computeCacheKey(key, options) {
  const { cacheType = "cache", prefix = DEFAULT_PREFIX, buildId = FALLBACK_BUILD_ID } = options;
  const hash = createHash("sha256").update(key).digest("hex");
  return `${prefix}/${buildId}/${hash}.${cacheType}`.replace(/\/+/g, "/");
}
function isPurgeCacheEnabled() {
  const cdnInvalidation = globalThis.openNextConfig?.default?.override?.cdnInvalidation;
  return cdnInvalidation !== void 0 && cdnInvalidation !== "dummy";
}

// ../../node_modules/@opennextjs/cloudflare/dist/api/overrides/incremental-cache/r2-incremental-cache.js
var NAME = "cf-r2-incremental-cache";
var BINDING_NAME = "NEXT_INC_CACHE_R2_BUCKET";
var PREFIX_ENV_NAME = "NEXT_INC_CACHE_R2_PREFIX";
var R2IncrementalCache = class {
  constructor() {
    __publicField(this, "name", NAME);
  }
  async get(key, cacheType) {
    const r2 = getCloudflareContext().env[BINDING_NAME];
    if (!r2)
      throw new IgnorableError("No R2 bucket");
    debugCache("R2IncrementalCache", `get ${key}`);
    try {
      const r2Object = await r2.get(this.getR2Key(key, cacheType));
      if (!r2Object)
        return null;
      return {
        value: await r2Object.json(),
        lastModified: r2Object.uploaded.getTime()
      };
    } catch (e) {
      error("Failed to get from cache", e);
      return null;
    }
  }
  async set(key, value, cacheType) {
    const r2 = getCloudflareContext().env[BINDING_NAME];
    if (!r2)
      throw new IgnorableError("No R2 bucket");
    debugCache("R2IncrementalCache", `set ${key}`);
    try {
      await r2.put(this.getR2Key(key, cacheType), JSON.stringify(value));
    } catch (e) {
      error("Failed to set to cache", e);
    }
  }
  async delete(key) {
    const r2 = getCloudflareContext().env[BINDING_NAME];
    if (!r2)
      throw new IgnorableError("No R2 bucket");
    debugCache("R2IncrementalCache", `delete ${key}`);
    try {
      await r2.delete(this.getR2Key(key));
    } catch (e) {
      error("Failed to delete from cache", e);
    }
  }
  getR2Key(key, cacheType) {
    return computeCacheKey(key, {
      prefix: getCloudflareContext().env[PREFIX_ENV_NAME],
      buildId: process.env.OPEN_NEXT_BUILD_ID,
      cacheType
    });
  }
};
var r2_incremental_cache_default = new R2IncrementalCache();

// ../../node_modules/@opennextjs/aws/dist/utils/semver.js
function compareSemver(v1, operator, v2) {
  let versionDiff = 0;
  if (v1 === "latest") {
    versionDiff = 1;
  } else {
    if (/^[^\d]/.test(v1)) {
      v1 = v1.substring(1);
    }
    if (/^[^\d]/.test(v2)) {
      v2 = v2.substring(1);
    }
    const [major1, minor1 = 0, patch1 = 0] = v1.split(".").map(Number);
    const [major2, minor2 = 0, patch2 = 0] = v2.split(".").map(Number);
    if (Number.isNaN(major1) || Number.isNaN(major2)) {
      throw new Error("The major version is required.");
    }
    if (major1 !== major2) {
      versionDiff = major1 - major2;
    } else if (minor1 !== minor2) {
      versionDiff = minor1 - minor2;
    } else if (patch1 !== patch2) {
      versionDiff = patch1 - patch2;
    }
  }
  switch (operator) {
    case "=":
      return versionDiff === 0;
    case ">=":
      return versionDiff >= 0;
    case "<=":
      return versionDiff <= 0;
    case ">":
      return versionDiff > 0;
    case "<":
      return versionDiff < 0;
    default:
      throw new Error(`Unsupported operator: ${operator}`);
  }
}

// ../../node_modules/@opennextjs/cloudflare/dist/api/overrides/incremental-cache/regional-cache.js
var ONE_MINUTE_IN_SECONDS = 60;
var THIRTY_MINUTES_IN_SECONDS = ONE_MINUTE_IN_SECONDS * 30;
var RegionalCache = class {
  constructor(store, opts) {
    __publicField(this, "store");
    __publicField(this, "opts");
    __publicField(this, "name");
    __publicField(this, "localCache");
    var _a, _b, _c, _d;
    this.store = store;
    this.opts = opts;
    this.name = this.store.name;
    const { nextVersion } = globalThis;
    if (nextVersion) {
      if (compareSemver(nextVersion, "<", "16")) {
        (_a = this.opts).shouldLazilyUpdateOnCacheHit ?? (_a.shouldLazilyUpdateOnCacheHit = this.opts.mode === "long-lived" && !isPurgeCacheEnabled());
        (_b = this.opts).bypassTagCacheOnCacheHit ?? (_b.bypassTagCacheOnCacheHit = isPurgeCacheEnabled());
      } else {
        (_c = this.opts).bypassTagCacheOnCacheHit ?? (_c.bypassTagCacheOnCacheHit = false);
        if (this.opts.bypassTagCacheOnCacheHit) {
          debugCache("RegionalCache", `bypassTagCacheOnCacheHit is not recommended for Next 16+ as it is not compatible with SWR tags. Make sure to always use \`revalidateTag\` with \`{ expire: 0 }\` if you want to bypass the tag cache.`);
        }
        (_d = this.opts).shouldLazilyUpdateOnCacheHit ?? (_d.shouldLazilyUpdateOnCacheHit = !this.opts.bypassTagCacheOnCacheHit);
        if (this.opts.shouldLazilyUpdateOnCacheHit !== this.opts.bypassTagCacheOnCacheHit) {
          debugCache("RegionalCache", `\`shouldLazilyUpdateOnCacheHit\` and \`bypassTagCacheOnCacheHit\` are mutually exclusive for Next 16+.`);
        }
      }
    }
  }
  /**
   * Reads a cache entry from the Cache API, or from the store on a miss.
   *
   * Keys without a Cache API URL (see `getCacheUrlKey`) are only read from the store.
   * The regional cache is only updated after OpenNext invokes the returned validation callback.
   * On a store read, that verdict also belongs to the wrapped store's entry.
   *
   * @param key The cache key.
   * @param cacheType The type of the cache entry.
   * @returns The cache entry, or `null` when it does not exist or the read fails.
   */
  async get(key, cacheType) {
    try {
      const inRequest = !!globalThis.__openNextAls?.getStore();
      const cache = await this.getCacheInstance();
      const urlKey = this.getCacheUrlKey(key, cacheType);
      const cachedResponse = urlKey === null ? void 0 : await cache.match(urlKey);
      if (urlKey !== null && cachedResponse) {
        debugCache("RegionalCache", `get ${key} -> cached response`);
        const responseJson = await cachedResponse.json();
        const onTagCacheResult = inRequest && this.opts.shouldLazilyUpdateOnCacheHit ? async ({ hasBeenRevalidated }) => {
          if (hasBeenRevalidated) {
            debugCache("RegionalCache", `onTagCacheResult ${key} -> evict (revalidated)`);
            await cache.delete(urlKey);
            return;
          }
          debugCache("RegionalCache", `onTagCacheResult ${key} -> lazy-update`);
          getCloudflareContext().ctx.waitUntil(this.store.get(key, cacheType).then(async (rawEntry2) => {
            const { value: value2, lastModified: lastModified2 } = rawEntry2 ?? {};
            if (value2 && typeof lastModified2 === "number") {
              await this.putToCache({ key, cacheType, entry: { value: value2, lastModified: lastModified2 } });
            }
          }));
        } : void 0;
        return {
          ...responseJson,
          shouldBypassTagCache: this.opts.bypassTagCacheOnCacheHit,
          onTagCacheResult
        };
      }
      const rawEntry = await this.store.get(key, cacheType);
      const { value, lastModified } = rawEntry ?? {};
      if (!value || typeof lastModified !== "number")
        return null;
      return {
        value,
        lastModified,
        // The entry is only stored in the regional cache once OpenNext reports that it is neither revalidated
        // nor stale. OpenNext calls this before using the entry, so it is still unmodified.
        onTagCacheResult: async (result) => {
          try {
            const { hasBeenRevalidated, isStaleFromTag, isStaleFromTime } = result;
            if (hasBeenRevalidated || isStaleFromTag || isStaleFromTime) {
              debugCache("RegionalCache", `onTagCacheResult ${key} -> skip (revalidated: ${hasBeenRevalidated}, stale from tag: ${isStaleFromTag}, stale from time: ${isStaleFromTime})`);
              return;
            }
            if (inRequest) {
              debugCache("RegionalCache", `onTagCacheResult ${key} -> put to cache`);
              getCloudflareContext().ctx.waitUntil(this.putToCache({ key, cacheType, entry: { value, lastModified } }));
            }
          } finally {
            await rawEntry?.onTagCacheResult?.(result);
          }
        }
      };
    } catch (e) {
      error("Failed to get from regional cache", e);
      return null;
    }
  }
  async set(key, value, cacheType) {
    try {
      debugCache("RegionalCache", `set ${key}`);
      await this.store.set(key, value, cacheType);
      await this.putToCache({
        key,
        cacheType,
        entry: {
          value,
          // Note: `Date.now()` returns the time of the last IO rather than the actual time.
          //       See https://developers.cloudflare.com/workers/reference/security-model/
          lastModified: Date.now()
        }
      });
    } catch (e) {
      error(`Failed to set the regional cache`, e);
    }
  }
  /**
   * Deletes a cache entry from the store and from the Cache API.
   *
   * @param key The cache key.
   */
  async delete(key) {
    debugCache("RegionalCache", `delete ${key}`);
    try {
      await this.store.delete(key);
      const urlKey = this.getCacheUrlKey(key);
      if (urlKey !== null) {
        const cache = await this.getCacheInstance();
        await cache.delete(urlKey);
      }
    } catch (e) {
      error("Failed to delete from regional cache", e);
    }
  }
  async getCacheInstance() {
    if (this.localCache)
      return this.localCache;
    this.localCache = await caches.open("incremental-cache");
    return this.localCache;
  }
  /**
   * Returns the Cache API URL of the entry for `key`.
   *
   * The key is opaque and may contain characters that are meaningful in a URL (`%`, `\`, `?`, `#`, ...).
   * Each segment is encoded so that the URL parser can not resolve the key to the URL of a different entry
   * (i.e. `x/%2e%2e/admin` or `x\..\admin` to `admin`).
   *
   * @param key The cache key.
   * @param cacheType The type of the cache entry.
   * @returns The Cache API URL, or `null` when the key contains a `.` or `..` segment that the URL parser would resolve.
   */
  getCacheUrlKey(key, cacheType) {
    const buildId = process.env.OPEN_NEXT_BUILD_ID ?? FALLBACK_BUILD_ID;
    const segments = `/${buildId}/${key}.${cacheType ?? "cache"}`.replace(/\/+/g, "/").split("/");
    if (segments.some((segment) => segment === "." || segment === "..")) {
      return null;
    }
    return `http://cache.local${segments.map(encodeURIComponent).join("/")}`;
  }
  /**
   * Stores an entry in the Cache API.
   *
   * Nothing is stored when the key has no Cache API URL (see `getCacheUrlKey`).
   *
   * @param input The key, type and entry to store.
   */
  async putToCache({ key, cacheType, entry }) {
    const urlKey = this.getCacheUrlKey(key, cacheType);
    if (urlKey === null) {
      debugCache("RegionalCache", `invalid key ${key}`);
      return;
    }
    const age = this.opts.mode === "short-lived" ? ONE_MINUTE_IN_SECONDS : entry.value.revalidate || this.opts.defaultLongLivedTtlSec || THIRTY_MINUTES_IN_SECONDS;
    const tags = getTagsFromCacheEntry(entry) ?? [key];
    const response = new Response(JSON.stringify(entry), {
      headers: new Headers({
        "cache-control": `max-age=${age}`,
        ...tags.length > 0 ? {
          "cache-tag": tags.join(",")
        } : {}
      })
    });
    const cache = await this.getCacheInstance();
    await cache.put(urlKey, response);
  }
};
function withRegionalCache(cache, opts) {
  return new RegionalCache(cache, opts);
}
function getTagsFromCacheEntry(entry) {
  if ("tags" in entry.value && entry.value.tags) {
    return entry.value.tags;
  }
  if ("meta" in entry.value && entry.value.meta && "headers" in entry.value.meta && entry.value.meta.headers) {
    const rawTags = entry.value.meta.headers["x-next-cache-tags"];
    if (typeof rawTags === "string") {
      return rawTags.split(",");
    }
  }
  if ("value" in entry.value) {
    return entry.value.tags;
  }
}

// ../../node_modules/@opennextjs/cloudflare/dist/api/overrides/queue/memory-queue.js
var DEFAULT_REVALIDATION_TIMEOUT_MS = 1e4;
var MemoryQueue = class {
  constructor(opts = { revalidationTimeoutMs: DEFAULT_REVALIDATION_TIMEOUT_MS }) {
    __publicField(this, "opts");
    __publicField(this, "name", "memory-queue");
    __publicField(this, "revalidatedPaths", /* @__PURE__ */ new Set());
    this.opts = opts;
  }
  async send({ MessageBody: { host, url }, MessageDeduplicationId }) {
    const service = getCloudflareContext().env.WORKER_SELF_REFERENCE;
    if (!service)
      throw new IgnorableError("No service binding for cache revalidation worker");
    if (this.revalidatedPaths.has(MessageDeduplicationId))
      return;
    this.revalidatedPaths.add(MessageDeduplicationId);
    let response;
    try {
      const protocol = host.includes("localhost") ? "http" : "https";
      response = await service.fetch(`${protocol}://${host}${url}`, {
        method: "HEAD",
        headers: {
          "x-prerender-revalidate": process.env.NEXT_PREVIEW_MODE_ID,
          "x-isr": "1"
        },
        // We want to timeout the revalidation to avoid hanging the queue
        signal: AbortSignal.timeout(this.opts.revalidationTimeoutMs)
      });
      if (response.status !== 200 || response.headers.get("x-nextjs-cache") !== "REVALIDATED") {
        error(`Revalidation failed for ${url} with status ${response.status}`);
      }
      debugCache(`Revalidation successful for ${url}`);
    } catch (e) {
      error(e);
    } finally {
      this.revalidatedPaths.delete(MessageDeduplicationId);
      try {
        await response?.body?.cancel();
      } catch {
      }
    }
  }
};
var memory_queue_default = new MemoryQueue();

// open-next.config.ts
var open_next_config_default = defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2_incremental_cache_default, { mode: "long-lived" }),
  queue: memory_queue_default
});
export {
  open_next_config_default as default
};
