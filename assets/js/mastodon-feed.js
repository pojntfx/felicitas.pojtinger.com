import { proxyImageUrl } from "./image-proxy.js";
import { renderFeedItem } from "./feed-item.js";

customElements.define(
  "mastodon-feed",
  class extends HTMLElement {
    async connectedCallback() {
      if (this.hasAttribute("construction")) return;

      const api = this.getAttribute("api");
      const username = this.getAttribute("username");

      const mastodonFeed = await (
        await fetch(`${api}/mastodon?username=${encodeURIComponent(username)}`)
      ).json();

      const followerBadge = `https://img.shields.io/mastodon/follow/${encodeURIComponent(mastodonFeed.userID)}?label=${encodeURIComponent(`@${mastodonFeed.username}`)}&style=social`;
      this.querySelector(".twitterfeed__user__url > img").src = proxyImageUrl(
        followerBadge,
        api,
        "sm",
      );

      this.querySelectorAll(".twitterfeed__user__url").forEach((el) => {
        el.href = mastodonFeed.userURL;
      });

      this.querySelectorAll(".twitterfeed__skeleton").forEach((el) => {
        el.remove();
      });

      mastodonFeed.toots.forEach((tweet) => {
        this.querySelector(".twitterfeed__tweets").appendChild(
          renderFeedItem(tweet, api, {
            avatarUrl: mastodonFeed.userProfilePictureURL,
            displayName: mastodonFeed.userDisplayName,
            username: mastodonFeed.username,
            proxyBodyImages: true,
          }),
        );
      });
    }
  },
);
