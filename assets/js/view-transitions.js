const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const pageKind = document.documentElement.dataset.pageKind;
const languages = document.documentElement.dataset.languages.split(",");
const homePatterns = [
  new URLPattern({ pathname: "/" }),
  ...languages.map(
    (language) => new URLPattern({ pathname: `/${language}/` }),
  ),
];
const named = new Set();

const findCard = (url) => {
  const { pathname } = new URL(url, location.href);
  return [...document.querySelectorAll("a[data-vt-card]")].find(
    (card) => new URL(card.href).pathname === pathname,
  );
};

const name = (element, value) => {
  if (!element?.checkVisibility?.()) {
    return;
  }

  element.style.viewTransitionName = value;
  named.add(element);
};

const nameArticle = () => {
  name(document.querySelector("[data-vt-article-image]"), "article-image");
  name(document.querySelector("[data-vt-article-title]"), "article-title");
};

const nameCard = (card) => {
  name(card.querySelector("[data-vt-card-image]"), "article-image");
  name(card.querySelector("[data-vt-card-title]"), "article-title");
};

const nameProfile = () => {
  name(
    document.querySelector(
      pageKind === "home"
        ? "[data-vt-home-profile]"
        : "[data-vt-header-profile]",
    ),
    "profile-picture",
  );
};

const clearNames = () => {
  for (const element of named) {
    element.style.removeProperty("view-transition-name");
  }
  named.clear();
};

const isHome = (url) => homePatterns.some((pattern) => pattern.test(url));

const syncReducedMotion = () => {
  if (reducedMotion.matches) {
    clearNames();
  }
};

reducedMotion.addEventListener("change", syncReducedMotion);
syncReducedMotion();

window.addEventListener("pageswap", (event) => {
  const transition = event.viewTransition;
  if (!transition || reducedMotion.matches) {
    return;
  }

  clearNames();

  const targetUrl = event.activation?.entry?.url;
  if (!targetUrl || new URL(targetUrl).origin !== location.origin) {
    return;
  }

  if (pageKind === "home" || isHome(targetUrl)) {
    nameProfile();
  }

  const card = findCard(targetUrl);
  if (card) {
    nameCard(card);
    return;
  }

  nameArticle();
});

window.addEventListener("pagereveal", (event) => {
  const transition = event.viewTransition;
  if (!transition || reducedMotion.matches) {
    return;
  }

  clearNames();

  const fromUrl = window.navigation?.activation?.from?.url;
  if (pageKind === "home" || (fromUrl && isHome(fromUrl))) {
    nameProfile();
  }

  const article = document.querySelector(
    "[data-vt-article-image], [data-vt-article-title]",
  );
  if (article) {
    nameArticle();
  } else {
    const card = fromUrl ? findCard(fromUrl) : null;
    if (card) {
      nameCard(card);
    }
  }

  transition.finished.then(clearNames, clearNames);
});
