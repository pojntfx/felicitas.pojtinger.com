export const bindMenu = (element) => {
  const button = element.querySelector(".pf-v6-c-menu-toggle");
  const menu = element.querySelector(".pf-v6-c-menu");
  const firstItem = menu.querySelector(".pf-v6-c-menu__item");
  const controller = new AbortController();
  const { signal } = controller;

  menu.addEventListener(
    "toggle",
    (event) => {
      button.setAttribute(
        "aria-expanded",
        String(event.newState === "open"),
      );

      if (event.newState === "open") {
        firstItem?.focus();
      }
    },
    { signal },
  );

  return controller;
};
