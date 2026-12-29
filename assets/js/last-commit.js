import { proxyImageUrl } from "./image-proxy.js";

const waitForImages = (images) =>
  Promise.all(
    images.map(
      (image) =>
        new Promise((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }

          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", resolve, { once: true });
        }),
    ),
  );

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
      const followerBadge = this.querySelector("#lastcommit__user__url__img");

      forgeIcon.src = lastCommit.forgeIcon;
      forgeIcon.alt = lastCommit.forgeDomain;

      this.querySelector(".lastcommit__forge__name").innerText =
        lastCommit.forgeName;

      this.querySelectorAll(".lastcommit__user__url").forEach((el) => {
        el.href = lastCommit.userURL;
      });

      followerBadge.alt =
        lastCommit.username +
        " with " +
        lastCommit.userFollowerCount +
        " followers";

      const followerBadgeURL = `https://img.shields.io/badge/%40${encodeURIComponent(lastCommit.username)}-${lastCommit.userFollowerCount}%20followers-brightgreen?logo=${encodeURIComponent(lastCommit.forgeShield)}&style=social`;
      followerBadge.src = proxyImageUrl(followerBadgeURL, api, "sm");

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

      await waitForImages([forgeIcon, followerBadge]);

      this.querySelector(".lastcommit__loading").hidden = true;
      this.querySelector(".lastcommit__loaded").hidden = false;
    }
  },
);
