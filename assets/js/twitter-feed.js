import { proxyImageUrl } from "./image-proxy.js";
import { renderFeedItem } from "./feed-item.js";

customElements.define(
  "twitter-feed",
  class extends HTMLElement {
    async connectedCallback() {
      if (this.hasAttribute("construction")) return;

      const api = this.getAttribute("api");
      const username = this.getAttribute("username");

      const twitterFeed = await (
        await fetch(`${api}/twitter?username=${encodeURIComponent(username)}`)
      ).json();

      const followerBadge = `https://img.shields.io/twitter/follow/${encodeURIComponent(twitterFeed.username)}?label=${encodeURIComponent(`@${twitterFeed.username}`)}&style=social`;
      this.querySelector(".twitterfeed__user__url > img").src = proxyImageUrl(
        followerBadge,
        api,
        "sm",
      );

      this.querySelectorAll(".twitterfeed__user__url").forEach((el) => {
        el.href = twitterFeed.userURL;
      });

      this.querySelectorAll(".twitterfeed__skeleton").forEach((el) => {
        el.remove();
      });

      twitterFeed.tweets.forEach((tweet) => {
        this.querySelector(".twitterfeed__tweets").appendChild(
          renderFeedItem(tweet, api, {
            avatarUrl: twitterFeed.userProfilePictureURL,
            displayName: twitterFeed.userDisplayName,
            username: twitterFeed.username,
            includeMedia: false,
            includeStats: false,
            proxyBodyImages: true,
          }),
        );
      });
    }
  },
);
