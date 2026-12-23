customElements.define(
  "fallback-notice",
  class extends HTMLElement {
    connectedCallback() {
      if (localStorage.getItem("fallback-notice-dismissed") === "true") {
        this.remove();
        return;
      }

      this.querySelector(".pf-v6-c-alert__action button")?.addEventListener(
        "click",
        () => {
          localStorage.setItem("fallback-notice-dismissed", "true");
          this.remove();
        },
      );
    }
  },
);
