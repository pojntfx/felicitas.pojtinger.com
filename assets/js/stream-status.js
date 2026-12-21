import { proxyImageUrl } from "./image-proxy.js";

customElements.define(
  "stream-status",
  class extends HTMLElement {
    async connectedCallback() {
      const api = this.getAttribute("api");
      const platform = this.getAttribute("platform");
      const username = this.getAttribute("username");

      const streamStatus = await (
        await fetch(
          `${api}/${platform}?username=${encodeURIComponent(username)}`,
        )
      ).json();

      const truncate = (str, n) =>
        str.length > n ? str.substr(0, n - 1) + "&hellip;" : str;

      this.querySelector(".streamstatus__channel__url").href =
        streamStatus.channelURL;

      const followerBadge =
        "https://img.shields.io/badge/%40" +
        streamStatus.channelName +
        "-" +
        streamStatus.channelSubscriberCount +
        "%20" +
        (platform == "youtube" ? "subscribers" : "followers") +
        "-brightgreen?logo=" +
        platform +
        "&style=social";
      this.querySelector(".streamstatus__channel__badge").src = proxyImageUrl(
        followerBadge,
        api,
        "sm",
      );

      this.querySelector(".streamstatus__stream_url").href =
        streamStatus.streamURL;

      const indicator = this.querySelector(".streamstatus__stream__islive");

      indicator.innerText = streamStatus.streamIsLive
        ? "Live (" + streamStatus.streamViewerCount + " viewers)"
        : "Offline";

      indicator.classList.add(
        streamStatus.streamIsLive ? "pf-m-unread" : "pf-m-read",
      );
      indicator.classList.add(
        streamStatus.streamIsLive ? "pf-m-unread" : "pf-v6-x-u-offline",
      );

      this.querySelector(".streamstatus__stream__name").innerText =
        truncate(streamStatus.streamName, 14) || "Stream";
    }
  },
);
