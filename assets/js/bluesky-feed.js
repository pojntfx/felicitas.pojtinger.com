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

  $("body").innerHTML = tweet.body;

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
  "bluesky-feed",
  class extends HTMLElement {
    async connectedCallback() {
      if (this.hasAttribute("construction")) return;

      const api = this.getAttribute("api");
      const username = this.getAttribute("username");

      const blueskyFeed = await (
        await fetch(`${api}/bluesky?username=${encodeURIComponent(username)}`)
      ).json();

      const followerBadgeUsername =
        blueskyFeed.username.length > 13
          ? blueskyFeed.username.substring(0, 13) + " …"
          : blueskyFeed.username;
      const followerBadgeLogo =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAACyElEQVRYR61XvWpUQRT+zsU0Kgg+hJW1jeBLSLDTQnAVEY1BQkQUEYXgT28ZuyC+hBAQaysfwiraJMx4Zu6du+eenTMzd9kpstmdOX/f+Seks+0v4yLuoMMteFwF/Hm+ongd/vrxW08Rvrcffk3/+PkvpjvCCQ7xlf4k1sBtfwVb+Mxcr/PDc/zZC06Ccgq0C1++9OTZmDP+4RinWOAL/SYEyy/hG1/cgPddlq9l/VLNJUL6rTRkAJQ/HP/8ndG4Sbjrd/iHA+awNQpPjHPMEvRSeM4lCbWcRZGWTuHcHuGe/8GaXIuwSyItYC3IFdGEJ7vD4ydh4U9Y+IVJYOWEW9DWFEt0WXr6S7jvgj/a7S1BW1Nm9Z5hf+BCZNpplQu0SWAZMMdYYWJGunQID1mBTZ013ER4NChQIpYqWtFvObEYAwGjx6yAhYHlGl2Y5mIo6AlPGl1Qg7d2b7iZsCMU0BZbdUG7pFj9hGTNL3QI7CoEZBWsBacUvE56hiTBs5ILFNcmIepRxTWEPUOBSFiAw+oJuqikd6HNpf+FUoR9z1kQnTE9o4AZFlnNq9DOCc+D9EEBaZVUIDwZClu2Z0jBOiV1Z1UyCC8qpTjh0uL/ljeKH+FlYx2oZcTs+15bwiuBwJx5YOLvRtNXYiSMIK+NQpTjqZNCBpfVL3IxMcmCN4MCjUbMRloSZLKE8DYTA6Xioe/MeqBmDJ0NQbGYfO+MIGxBpNQ7GqHieZhHsn4mss+cTmcpnnhM+wePZAdiKNUq5CwcoCuOcTXrx+ANQ+l7HsuJx3LPyuT8K7HJVkrh6xKOK9kQh0Ueyz8Mi4kXi0nNgo3c82IC8GLyiVczN6xmMFazjQgUTIj61QxhNQvnIy+nnVhOgztaT0u2jPU/bkNn7PJjNnqB3bCcphOQgOP1vOvXc+L1vJYdrUrGoj+s584dAd0hnvbr+X8j0A+HeFgRjAAAAABJRU5ErkJggg==";
      const followerBadge = `https://img.shields.io/badge/@${encodeURIComponent(followerBadgeUsername)}-${blueskyFeed.userFollowerCount}-%230085ff?style=social&logo=${encodeURIComponent(followerBadgeLogo)}`;
      this.querySelector(".twitterfeed__user__url > img").src = proxyImageUrl(
        followerBadge,
        api,
        "sm",
      );

      this.querySelectorAll(".twitterfeed__user__url").forEach((el) => {
        el.href = blueskyFeed.userURL;
      });

      blueskyFeed.posts.map((tweet) => {
        this.querySelector(".twitterfeed__tweets").appendChild(
          renderItem(tweet, blueskyFeed, api),
        );
      });
    }
  },
);
