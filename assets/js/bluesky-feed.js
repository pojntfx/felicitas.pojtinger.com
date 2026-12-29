import { proxyImageUrl } from "./image-proxy.js";
import { renderFeedItem } from "./feed-item.js";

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

      this.querySelectorAll(".twitterfeed__skeleton").forEach((el) => {
        el.remove();
      });

      blueskyFeed.posts.forEach((post) => {
        this.querySelector(".twitterfeed__tweets").appendChild(
          renderFeedItem(post, api, {
            avatarUrl: blueskyFeed.userProfilePictureURL,
            displayName: blueskyFeed.userDisplayName,
            username: blueskyFeed.username,
          }),
        );
      });
    }
  },
);
