import { proxyImageUrl } from "./image-proxy.js";

const itemTemplate = document.createElement("template");
itemTemplate.innerHTML = [
  "<li>",
  '<a class="pf-v6-c-card pf-m-plain pf-m-clickable pf-v6-u-color-100 pf-v6-display-flex pf-v6-u-flex-direction-column pf-m-align-items-flex-start pf-v6-c-card__body pf-v6-u-p-md pf-v6-x-m-no-decoration" target="_blank" data-slot="link">',
  '<div class="pf-v6-u-mb-sm pf-v6-l-flex pf-m-align-items-center">',
  '<img class="pf-v6-c-avatar pf-v6-x-c-avatar--social pf-v6-u-mr-sm" data-slot="avatar" />',
  '<div class="pf-v6-u-display-flex pf-v6-u-flex-direction-column">',
  '<span class="pf-v6-x-c-avatar--social__suffix--end" data-slot="display-name"></span>',
  '<span class="pf-v6-u-color-200 pf-v6-x-c-avatar--social__suffix--center" data-slot="username"></span>',
  '<span class="pf-v6-u-color-200 pf-v6-x-c-avatar--social__suffix--end" data-slot="timestamp"></span>',
  "</div>",
  "</div>",
  '<div class="pf-v6-u-w-100">',
  '<div class="pf-v6-u-py-sm pf-v6-x-u-overflow-x-auto" data-slot="body"></div>',
  '<div class="pf-v6-l-gallery pf-m-gutter pf-v6-u-my-sm" data-slot="media"></div>',
  '<div class="pf-v6-l-flex pf-m-justify-content-space-around pf-m-align-items-center pf-v6-u-color-200 pf-v6-u-mt-sm">',
  '<span class="pf-v6-l-flex pf-m-align-items-center pf-m-space-items-sm"><i class="fas fa-comments"></i><span data-slot="replies"></span></span>',
  '<span class="pf-v6-l-flex pf-m-align-items-center pf-m-space-items-sm"><i class="fas fa-retweet"></i><span data-slot="reblogs"></span></span>',
  '<span class="pf-v6-l-flex pf-m-align-items-center pf-m-space-items-sm"><i class="fas fa-heart"></i><span data-slot="favorites"></span></span>',
  "</div>",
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
  $("username").innerText = " @" + feed.username;
  $("timestamp").innerText = new Date(tweet.timestamp).toLocaleString();

  const body = $("body");
  body.innerHTML = tweet.body;
  body.querySelectorAll("img").forEach((img) => {
    img.src = proxyImageUrl(img.src, api, "sm");
  });

  const gallery = $("media");
  if (tweet.media.length > 0) {
    tweet.media.slice(0, 2).forEach((media) => {
      const el = document.createElement("div");
      el.classList.add("pf-v6-l-gallery__item");

      let attachment;
      if (media.isVideo) {
        attachment = document.createElement("video");
        attachment.controls = true;
      } else {
        attachment = document.createElement("img");
        attachment.alt = media.altText;
      }

      attachment.src = proxyImageUrl(media.url, api, "md");
      attachment.classList.add("pf-v6-u-w-100");

      el.appendChild(attachment);

      gallery.appendChild(el);
    });
  } else {
    gallery.remove();
  }

  $("replies").textContent = tweet.repliesCount;
  $("reblogs").textContent = tweet.reblogsCount;
  $("favorites").textContent = tweet.favoritesCount;

  return clone;
};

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

      const followerBadge =
        "https://img.shields.io/mastodon/follow/" +
        mastodonFeed.userID +
        "?label=@" +
        mastodonFeed.username +
        "&style=social";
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

      mastodonFeed.toots.map((tweet) => {
        this.querySelector(".twitterfeed__tweets").appendChild(
          renderItem(tweet, mastodonFeed, api),
        );
      });
    }
  },
);
