import "./view-transitions.js";

const applyTheme = () => {
  document.documentElement.classList.toggle(
    "pf-v6-theme-dark",
    matchMedia("(prefers-color-scheme: dark)").matches,
  );
  document.documentElement.classList.toggle(
    "pf-v6-theme-high-contrast",
    matchMedia("(prefers-contrast: more)").matches,
  );
};

applyTheme();
matchMedia("(prefers-color-scheme: dark)").addEventListener(
  "change",
  applyTheme,
);
matchMedia("(prefers-contrast: more)").addEventListener("change", applyTheme);

const { language, defaultLanguage, languages } =
  document.documentElement.dataset;
const supportedLanguages = languages.split(",");
const preferredLanguage = [
  localStorage.getItem("language"),
  ...navigator.languages,
]
  .map((value) => value?.toLowerCase().split("-")[0])
  .find((value) => supportedLanguages.includes(value));

if (preferredLanguage && preferredLanguage !== language) {
  const currentPrefix = language === defaultLanguage ? "" : `/${language}`;
  const path = location.pathname.slice(currentPrefix.length) || "/";
  const targetPrefix =
    preferredLanguage === defaultLanguage ? "" : `/${preferredLanguage}`;
  const targetUrl = new URL(location.href);
  targetUrl.pathname = `${targetPrefix}${path}`;
  location.replace(targetUrl);
}
