customElements.define(
  "spotify-status",
  class extends HTMLElement {
    async connectedCallback() {
      const api = this.getAttribute("api");
      const username = this.getAttribute("username");
      const link = this.querySelector(".spotifystatus");

      const spotifyStatus = await (await fetch(`${api}/spotify`)).json();

      if (spotifyStatus.song == "") {
        this.querySelector(".spotifystatus__preamble").innerText =
          "I'm not currently listening to anything ...";
        this.querySelector(".spotifystatus__name").innerText = "Spotify";
        link.href = `https://open.spotify.com/user/${encodeURIComponent(username)}`;
      } else {
        this.querySelector(".spotifystatus__name").innerText =
          spotifyStatus.song + " - " + spotifyStatus.artist;
        link.href = spotifyStatus.link;
      }
    }
  },
);
