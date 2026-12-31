# Moved to Codeberg

This project has moved to [Codeberg](https://codeberg.org/pojntfx/felicitas.pojtinger.com). This GitHub repository is no longer actively maintained.

---

# felicitas.pojtinger.com

Website for Felicitas Pojtinger.

[![Hugo CI](https://codeberg.org/pojntfx/felicitas.pojtinger.com/badges/workflows/hugo.yaml/badge.svg)](https://codeberg.org/pojntfx/felicitas.pojtinger.com/actions?workflow=hugo.yaml)
[![OCI CI](https://codeberg.org/pojntfx/felicitas.pojtinger.com/badges/workflows/oci.yaml/badge.svg)](https://codeberg.org/pojntfx/felicitas.pojtinger.com/actions?workflow=oci.yaml)
![Go Version](https://img.shields.io/badge/go%20version-%3E=1.27-61CFDD.svg)
[![Go Reference](https://pkg.go.dev/badge/codeberg.org/pojntfx/felicitas.pojtinger.com.svg)](https://pkg.go.dev/codeberg.org/pojntfx/felicitas.pojtinger.com)

## Overview

This is the personal website of Felicitas Pojtinger, built with Hugo and PatternFly v6.

It provides the following:

- Personal details and social media links
- Latest commits from GitHub, Forgejo/Codeberg, and Tangled
- Livestream status for Twitch and YouTube
- Articles with comments
- Latest social feed posts
- Projects fetched from GitHub, Forgejo/Codeberg, and Tangled

## Screenshots

Click on an image to see a larger version.

<a display="inline" href="./docs/home-light.png?raw=true">
<img src="./docs/home-light.png" width="45%" alt="Screenshot of the home page in the light theme" title="Screenshot of the home page in the light theme">
</a>

<a display="inline" href="./docs/home-dark.png?raw=true">
<img src="./docs/home-dark.png" width="45%" alt="Screenshot of the home page in the dark theme" title="Screenshot of the home page in the dark theme">
</a>

<a display="inline" href="./docs/projects-light.png?raw=true">
<img src="./docs/projects-light.png" width="45%" alt="Screenshot of the projects section in the light theme" title="Screenshot of the projects section in the light theme">
</a>

<a display="inline" href="./docs/projects-dark.png?raw=true">
<img src="./docs/projects-dark.png" width="45%" alt="Screenshot of the projects section in the dark theme" title="Screenshot of the projects section in the dark theme">
</a>

<a display="inline" href="./docs/article-list-light.png?raw=true">
<img src="./docs/article-list-light.png" width="45%" alt="Screenshot of the article list in the light theme" title="Screenshot of the article list in the light theme">
</a>

<a display="inline" href="./docs/article-list-dark.png?raw=true">
<img src="./docs/article-list-dark.png" width="45%" alt="Screenshot of the article list in the dark theme" title="Screenshot of the article list in the dark theme">
</a>

<a display="inline" href="./docs/article-light.png?raw=true">
<img src="./docs/article-light.png" width="45%" alt="Screenshot of an article in the light theme" title="Screenshot of an article in the light theme">
</a>

<a display="inline" href="./docs/article-dark.png?raw=true">
<img src="./docs/article-dark.png" width="45%" alt="Screenshot of an article in the dark theme" title="Screenshot of an article in the dark theme">
</a>

## Acknowledgements

- [gohugoio/hugo](https://github.com/gohugoio/hugo) provides the static site generator.
- [zedeus/nitter](https://github.com/zedeus/nitter) provides the Twitter API.
- [mmcdole/gofeed](https://github.com/mmcdole/gofeed) provides the RSS library for nitter.
- [google/go-github](https://github.com/google/go-github) provides the GitHub API library.
- [nicklaw5/helix](https://github.com/nicklaw5/helix) provides the Twitch API library.
- [googleapis/google-api-go-client](https://github.com/googleapis/google-api-go-client) provides the YouTube API library.
- [giscus/giscus](https://github.com/giscus/giscus) provides the comment system.
- The open source [PatternFly design system](https://www.patternfly.org/) provides the components for the project.

## Contributing

To contribute, please use the [Codeberg flow](https://docs.codeberg.org/collaborating/) and follow our [Code of Conduct](./CODE_OF_CONDUCT.md).

To build the site locally, run:

```shell
$ git clone https://codeberg.org/pojntfx/felicitas.pojtinger.com
$ cd felicitas.pojtinger.com
$ npm install
$ export FORGE_TOKENS='{"github.com": "your-github-token", "codeberg.org": "your-codeberg-token"}'
$ go run ./cmd/ps-gen-projects -projects data/projects.yaml > data/projects_gen.yaml
# If you want to rebuild the CV, else skip this step
$ pandoc -f markdown-implicit_figures --pdf-engine=xelatex -o static/doc/cv.pdf static/doc/cv.md
$ hugo server
```

By default, the static site is configured to use the production version of our API hosted at [https://api.felicitas.pojtinger.com/api](https://api.felicitas.pojtinger.com/api). During development, `hugo server` points to the local API at `http://localhost:8080/api`. Start the API locally by running the following:

```shell
$ export FORGE_TOKENS='{"github.com": "your-github-token", "codeberg.org": "your-codeberg-token"}' YOUTUBE_TOKEN=your-youtube-api-token TWITCH_CLIENT_ID=your-twitch-client-id TWITCH_CLIENT_SECRET=your-twitch-client-secret MASTODON_SERVER=https://mastodon.social MASTODON_CLIENT_ID=your-mastodon-client-id MASTODON_CLIENT_SECRET=your-mastodon-client-secret MASTODON_ACCESS_TOKEN=your-mastodon-access-token BLUESKY_SERVER=https://bsky.social/ BLUESKY_PASSWORD=your-bluesky-app-password SPOTIFY_CLIENT_ID=your-spotify-client-id SPOTIFY_CLIENT_SECRET=your-spotify-client-secret
# This is only necessary if you want to use the Spotify integration - adjust your redirect URL accordingly
$ export SPOTIFY_REFRESH_TOKEN=$(go run ./cmd/ps-spotify-get-refresh-token --client-id=${SPOTIFY_CLIENT_ID} --client-secret=${SPOTIFY_CLIENT_SECRET} --redirect-url='http://localhost:1318/callback')
$ go run .
```

## License

felicitas.pojtinger.com (c) 2026 Felicitas Pojtinger and contributors

SPDX-License-Identifier: AGPL-3.0
