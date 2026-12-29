import { proxyImageUrl } from "./image-proxy.js";

const template = document.createElement("template");
template.innerHTML = [
  '<li class="twitterfeed__post">',
  '<div class="twitterfeed__post__header">',
  '<img class="pf-v6-c-avatar twitterfeed__post__avatar" data-slot="avatar" alt="" />',
  '<div class="twitterfeed__post__author">',
  '<span class="twitterfeed__post__display-name" data-slot="display-name"></span>',
  '<span class="twitterfeed__post__username pf-v6-u-color-200" data-slot="username"></span>',
  "</div>",
  "</div>",
  '<div class="twitterfeed__post__body pf-v6-x-u-overflow-x-auto" data-slot="body"></div>',
  '<div class="pf-v6-l-gallery pf-m-gutter twitterfeed__post__media" data-slot="media"></div>',
  '<div class="twitterfeed__post__meta pf-v6-u-color-200">',
  '<a class="twitterfeed__post__timestamp" target="_blank" rel="noopener" data-slot="link">',
  '<time data-slot="timestamp"></time>',
  '<i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>',
  "</a>",
  '<div class="twitterfeed__post__stats" data-slot="stats">',
  '<span class="twitterfeed__post__stat"><i class="fas fa-comments" aria-hidden="true"></i><span data-slot="replies"></span></span>',
  '<span class="twitterfeed__post__stat"><i class="fas fa-retweet" aria-hidden="true"></i><span data-slot="reblogs"></span></span>',
  '<span class="twitterfeed__post__stat"><i class="fas fa-heart" aria-hidden="true"></i><span data-slot="favorites"></span></span>',
  "</div>",
  "</div>",
  "</li>",
].join("");

const formatTimestamp = (date) =>
  date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

export const renderFeedItem = (
  tweet,
  api,
  {
    avatarUrl,
    displayName = "",
    username = "",
    includeMedia = true,
    includeStats = true,
    proxyBodyImages = false,
  } = {},
) => {
  const clone = template.content.cloneNode(true);
  const $ = (slot) => clone.querySelector(`[data-slot="${slot}"]`);
  const date = new Date(tweet.timestamp);

  const avatar = $("avatar");
  if (avatarUrl) {
    avatar.src = proxyImageUrl(avatarUrl, api, "sm");
    avatar.alt = displayName;
    avatar.title = displayName;
  } else {
    avatar.remove();
  }

  $("display-name").textContent = displayName;
  const usernameElement = $("username");
  if (username) {
    usernameElement.textContent = `@${username}`;
  } else {
    usernameElement.remove();
  }

  $("link").href = tweet.url;

  const timestamp = $("timestamp");
  timestamp.dateTime = date.toISOString();
  timestamp.textContent = formatTimestamp(date);
  timestamp.title = date.toLocaleString();

  const body = $("body");
  body.innerHTML = tweet.body;

  if (proxyBodyImages) {
    body.querySelectorAll("img").forEach((img) => {
      img.src = proxyImageUrl(img.src, api, "sm");
    });
  }

  const gallery = $("media");
  if (includeMedia && tweet.media?.length) {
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

  if (includeStats) {
    $("replies").textContent = tweet.repliesCount ?? 0;
    $("reblogs").textContent = tweet.reblogsCount ?? 0;
    $("favorites").textContent = tweet.favoritesCount ?? 0;
  } else {
    $("stats").remove();
  }

  return clone;
};
