import { bindMenu } from "./menu.js";

customElements.define(
  "language-menu",
  class extends HTMLElement {
    connectedCallback() {
      const controller = bindMenu(this);

      this.addEventListener(
        "click",
        (event) => {
          const link = event.target.closest("a[data-language]");
          if (link) {
            localStorage.setItem("language", link.dataset.language);
            localStorage.removeItem("fallback-notice-dismissed");
          }
        },
        { signal: controller.signal },
      );

      this.controller = controller;
    }

    disconnectedCallback() {
      this.controller?.abort();
    }
  },
);
