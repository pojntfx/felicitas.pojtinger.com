import { proxyImageUrl } from "./image-proxy.js";

const itemTemplate = document.createElement("template");
itemTemplate.innerHTML = [
  "<li>",
  '<a class="pf-v6-c-card pf-m-plain pf-m-clickable pf-v6-u-color-100 pf-v6-display-flex pf-v6-u-flex-direction-column pf-m-align-items-flex-start pf-v6-c-card__body pf-v6-u-p-md pf-v6-x-m-no-decoration" target="_blank" data-slot="link">',
  '<div class="pf-v6-u-mb-sm pf-v6-l-flex pf-m-align-items-center">',
  '<img class="pf-v6-c-avatar pf-v6-x-c-avatar--social pf-v6-u-mr-sm" data-slot="avatar" />',
  '<div class="pf-v6-u-display-flex pf-v6-u-flex-direction-column">',
  '<span class="pf-v6-x-c-avatar--social__suffix--end" data-slot="display-name"></span>',
  '<span class="pf-v6-u-color-200 pf-v6-x-c-avatar--social__suffix--end" data-slot="timestamp"></span>',
  '<span class="pf-v6-u-color-200" data-slot="username"></span>',
  "</div>",
  "</div>",
  '<div class="pf-v6-u-w-100">',
  '<div class="pf-v6-u-py-sm pf-v6-x-u-overflow-x-auto twitterfeed__tweets__content" data-slot="body"></div>',
  "</div>",
  "</a>",
  "</li>",
].join("");

const renderItem = (tweet, feed, api) => {
  const clone = itemTemplate.content.cloneNode(true);
  const $ = (slot) => clone.querySelector(`[data-slot="${slot}"]`);

  $("link").href = tweet.url;

  $("avatar").src = proxyImageUrl(feed.userProfilePictureURL, api, "sm");
  $("avatar").alt = `Profile picture of ${feed.userDisplayName}`;

  $("display-name").innerText = feed.userDisplayName;
  $("timestamp").innerText = new Date(tweet.timestamp).toLocaleString();
  $("username").innerText = " @" + feed.username;

  const body = $("body");
  body.innerHTML = tweet.body;
  body.querySelectorAll("img").forEach((img) => {
    img.src = proxyImageUrl(img.src, api, "sm");
  });

  return clone;
};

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

      twitterFeed.tweets.map((tweet) => {
        this.querySelector(".twitterfeed__tweets").appendChild(
          renderItem(tweet, twitterFeed, api),
        );
      });
    }
  },
);
