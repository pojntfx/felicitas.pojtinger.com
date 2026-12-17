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
