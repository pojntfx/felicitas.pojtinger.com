const storageKey = "view-transition";
const html = document.documentElement;
const { pageKind, languages } = html.dataset;
const supportedLanguages = languages.split(",");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const stripHash = (url) => {
  const parsed = new URL(url, location.href);
  parsed.hash = "";
  return parsed.href;
};

const isSameUrl = (a, b) => stripHash(a) === stripHash(b);

const getRouteSegments = (url) => {
  const segments = new URL(url).pathname.split("/").filter(Boolean);
  if (supportedLanguages.includes(segments[0])) {
    segments.shift();
  }
  return segments;
};

const getRouteKind = (url) => {
  const segments = getRouteSegments(url);
  if (segments.length === 0) {
    return "home";
  }
  if (segments[0] === "articles") {
    return segments.length === 1 ? "articles" : "article";
  }
  return "section";
};

const remember = (value) => {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(value));
  } catch {}
};

const forget = () => {
  try {
    sessionStorage.removeItem(storageKey);
  } catch {}
};

const recall = () => {
  try {
    const value = sessionStorage.getItem(storageKey);
    sessionStorage.removeItem(storageKey);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};

const syncReducedMotion = () => {
  if (reducedMotion.matches) {
    forget();
  }
};

reducedMotion.addEventListener("change", syncReducedMotion);
syncReducedMotion();

const handlePageSwap = (event) => {
  const transition = event.viewTransition;
  if (!transition || reducedMotion.matches) {
    forget();
    return;
  }

  const targetUrl = event.activation?.entry?.url;
  if (!targetUrl || new URL(targetUrl).origin !== location.origin) {
    forget();
    return;
  }

  const targetKind = getRouteKind(targetUrl);
  const direction =
    (pageKind === "home") !== (targetKind === "home")
      ? pageKind === "home"
        ? "expand"
        : "collapse"
      : null;

  if (direction) {
    transition.types?.add(direction);
  }

  remember({
    from: location.href,
    to: targetUrl,
    direction,
  });
};

const handlePageReveal = (event) => {
  const transition = event.viewTransition;
  const stored = recall();

  if (
    !transition ||
    reducedMotion.matches ||
    !stored ||
    !isSameUrl(stored.to, location.href)
  ) {
    return;
  }

  const activation = window.navigation?.activation;
  if (activation?.from && !isSameUrl(activation.from.url, stored.from)) {
    return;
  }

  if (stored.direction) {
    transition.types?.add(stored.direction);
  }
};

window.addEventListener("pageswap", handlePageSwap);
window.addEventListener("pagereveal", handlePageReveal);
