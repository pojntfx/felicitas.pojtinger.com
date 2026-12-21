import { proxyImageUrl } from "./image-proxy.js";

customElements.define(
  "last-commit",
  class extends HTMLElement {
    async connectedCallback() {
      const api = this.getAttribute("api");
      const params = new URLSearchParams({
        username: this.getAttribute("username"),
        tangledUsername: this.getAttribute("tangled-username"),
      });

      const lastCommit = await (await fetch(`${api}/forges?${params}`)).json();

      const forgeIcon = this.querySelector(".lastcommit__forge__icon");
      forgeIcon.src = lastCommit.forgeIcon;
      forgeIcon.alt = lastCommit.forgeDomain;

      this.querySelector(".lastcommit__forge__name").innerText =
        lastCommit.forgeName;

      this.querySelectorAll(".lastcommit__user__url").forEach((el) => {
        el.href = lastCommit.userURL;
      });

      const img = this.querySelector("#lastcommit__user__url__img");

      img.alt =
        lastCommit.username +
        " with " +
        lastCommit.userFollowerCount +
        " followers";
      const followerBadge =
        "https://img.shields.io/badge/%40" +
        lastCommit.username +
        "-" +
        lastCommit.userFollowerCount +
        "%20followers-brightgreen?logo=" +
        lastCommit.forgeShield +
        "&style=social";
      img.src = proxyImageUrl(followerBadge, api, "sm");

      this.querySelectorAll(".lastcommit__commit__url").forEach((c) => {
        c.href = lastCommit.lastCommitURL;
      });

      const diff = Math.ceil(
        (new Date() - new Date(lastCommit.lastCommitTime)) / 36e5,
      );

      this.querySelector(".lastcommit__commit__time").innerText =
        diff >= 0
          ? diff + " hour" + (diff == 1 ? "" : "s") + " ago"
          : "just now";

      const firstLine = lastCommit.lastCommitMessage.split("\n")[0];
      this.querySelector(".lastcommit__commit__message").innerText =
        firstLine.length > 80 ? `${firstLine.substring(0, 77)}…` : firstLine;

      this.querySelector(".lastcommit__repo__url").href =
        lastCommit.lastCommitURL;

      this.querySelector(".lastcommit__repo__name").innerText =
        lastCommit.lastCommitRepoName.length > 24
          ? `${lastCommit.lastCommitRepoName.substring(0, 19)} …`
          : lastCommit.lastCommitRepoName;

      this.querySelectorAll(".lastcommit__skeleton").forEach((el) => {
        el.classList.remove(
          "pf-v6-u-display-inline-block",
          "pf-v6-u-display-flex-on-md",
        );
        el.classList.add("pf-v6-u-display-none");
      });
      this.querySelectorAll(".lastcommit__content").forEach((el) => {
        el.classList.remove("pf-v6-u-display-none");
        el.classList.add("pf-v6-u-display-inline");
      });
      this.querySelector(
        ".lastcommit__user__url.lastcommit__content",
      ).classList.remove("pf-v6-u-display-inline");
      this.querySelector(
        ".lastcommit__user__url.lastcommit__content",
      ).classList.add("pf-v6-u-display-flex");

      const actionsItems = this.querySelectorAll(
        ".pf-v6-c-code-block__actions-item",
      );
      actionsItems[0].classList.add("pf-v6-u-py-sm");
      actionsItems[1].classList.add("pf-v6-u-pb-sm", "pf-v6-u-pt-sm-on-lg");

      this.querySelector(".pf-v6-c-code-block__header").classList.remove(
        "pf-v6-u-py-sm",
      );
    }
  },
);
