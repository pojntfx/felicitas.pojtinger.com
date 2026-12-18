const menus = [];

for (const dropdown of document.querySelectorAll("[data-contact-menu]")) {
  const button = dropdown.querySelector(".pf-v6-c-menu-toggle");
  const menu = dropdown.querySelector(".pf-v6-c-menu");

  menus.push({ button, menu });

  button.addEventListener("click", (event) => {
    event.stopPropagation();

    if (button.ariaExpanded === "false") {
      button.ariaExpanded = "true";
    } else {
      button.ariaExpanded = "false";
    }

    menu.hidden = !menu.hidden;
  });
}

window.addEventListener("click", () => {
  for (const { button, menu } of menus) {
    button.ariaExpanded = "false";
    menu.hidden = true;
  }
});
