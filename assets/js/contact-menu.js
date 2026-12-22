import { bindMenu } from "./menu.js";

customElements.define(
  "contact-menu",
  class extends HTMLElement {
    connectedCallback() {
      this.controller = bindMenu(this);
    }

    disconnectedCallback() {
      this.controller?.abort();
    }
  },
);
