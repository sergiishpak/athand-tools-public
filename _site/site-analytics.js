(() => {
  const id = document.currentScript?.dataset.measurementId;
  if (!/^G-[A-Z0-9]+$/.test(id ?? "")) return;

  const key = "athand_analytics_consent";
  const byteId = "bjaclpjkoeegejahlpoeklihgnppinmb";
  const denyAds = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  const prompt = document.getElementById("analytics-prompt");
  const status = document.getElementById("analytics-status");
  let choice;
  let started = false;
  try { choice = localStorage.getItem(key); } catch { /* Leave off if storage is blocked. */ }

  const page = new URL(location.pathname, location.origin);
  for (const field of ["source", "medium", "campaign", "content"]) {
    const key = "utm_" + field;
    const value = new URL(location.href).searchParams.get(key);
    if (value && /^[a-z0-9_-]{1,64}$/i.test(value)) page.searchParams.set(key, value);
  }
  let referrer = "";
  try {
    const url = new URL(document.referrer);
    if (["https:", "http:"].includes(url.protocol)) referrer = url.origin + "/";
  } catch { /* Direct visit. */ }

  function gtag() { window.dataLayer.push(arguments); }

  function start() {
    if (started || choice !== "granted") return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    gtag("consent", "default", { ...denyAds, analytics_storage: "denied" });
    gtag("consent", "update", { ...denyAds, analytics_storage: "granted" });
    gtag("js", new Date());
    gtag("config", id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: page.href,
      page_referrer: referrer,
      page_title: document.title,
      cookie_expires: 60 * 60 * 24 * 90,
      cookie_update: false
    });
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.append(tag);
  }

  function revoke() {
    window["ga-disable-" + id] = true;
    const names = ["_ga", "_ga_" + id.slice(2)];
    for (const name of names) {
      const expiration = name + "=; Max-Age=0; Path=/; Secure; SameSite=Lax";
      document.cookie = expiration;
      document.cookie = expiration + "; Domain=athand.tools";
    }
    window.location.reload();
  }

  function show(open) {
    prompt.hidden = !open;
    status.textContent = choice === "granted" ? "Analytics is on." : "Analytics is off.";
  }

  document.addEventListener("click", (event) => {
    const action = event.target.closest?.("[data-analytics-action]")?.dataset.analyticsAction;
    if (action === "settings") {
      show(prompt.hidden);
      if (!prompt.hidden) document.getElementById("analytics-allow")?.focus?.();
      return;
    }
    if (action === "allow" || action === "deny") {
      const next = action === "allow" ? "granted" : "denied";
      try { localStorage.setItem(key, next); } catch {
        if (next === "granted") {
          status.textContent = "Analytics stays off because this browser could not save your choice.";
          return;
        }
      }
      choice = next;
      show(false);
      document.getElementById("analytics-settings")?.focus?.();
      if (choice === "granted") start();
      else if (started) revoke();
      return;
    }
    const anchor = event.target.closest?.("a[href]");
    if (!anchor || !started || choice !== "granted") return;
    const target = new URL(anchor.href);
    if (target.origin !== "https://chromewebstore.google.com"
        || !target.pathname.startsWith("/detail/")
        || target.pathname.split("/").filter(Boolean).at(-1) !== byteId) return;
    gtag("event", "byte_store_click", { page_location: page.href, transport_type: "beacon", send_to: id });
  }, { capture: true });

  show(choice !== "granted" && choice !== "denied");
  start();
})();
