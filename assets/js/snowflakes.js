import Snowflakes from "magic-snowflakes";

const flakeColor = (isDark) => (isDark ? "#ffffff" : "#8fa9bf");

const darkMode = window.matchMedia("(prefers-color-scheme: dark)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const sv = new Snowflakes({
  color: flakeColor(darkMode.matches),
  count: 100,
});

const syncSnowflakes = () => {
  if (reducedMotion.matches) {
    sv.stop();
    sv.hide();
  } else {
    sv.show();
    sv.start();
  }
};

const syncFlakeColor = () => {
  sv.setParams({ color: flakeColor(darkMode.matches) });
};

darkMode.addEventListener("change", syncFlakeColor);
reducedMotion.addEventListener("change", syncSnowflakes);

syncSnowflakes();
