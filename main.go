package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"

	"github.com/pojntfx/felicitas.pojtinger.com/data"
	"github.com/pojntfx/felicitas.pojtinger.com/pkg/handlers/bluesky"
	"github.com/pojntfx/felicitas.pojtinger.com/pkg/handlers/forges"
	imageshandler "github.com/pojntfx/felicitas.pojtinger.com/pkg/handlers/images"
	"github.com/pojntfx/felicitas.pojtinger.com/pkg/handlers/mastodon"
	"github.com/pojntfx/felicitas.pojtinger.com/pkg/handlers/spotify"
	"github.com/pojntfx/felicitas.pojtinger.com/pkg/handlers/twitch"
	"github.com/pojntfx/felicitas.pojtinger.com/pkg/handlers/twitter"
	"github.com/pojntfx/felicitas.pojtinger.com/pkg/handlers/youtube"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	laddr := net.JoinHostPort("", port)

	origin := os.Getenv("CORS_ORIGIN")
	if origin == "" {
		origin = "*"
	}

	twitchClientID := os.Getenv("TWITCH_CLIENT_ID")
	twitchClientSecret := os.Getenv("TWITCH_CLIENT_SECRET")

	mastodonServer := os.Getenv("MASTODON_SERVER")
	if mastodonServer == "" {
		mastodonServer = "https://mastodon.social"
	}
	mastodonClientID := os.Getenv("MASTODON_CLIENT_ID")
	mastodonClientSecret := os.Getenv("MASTODON_CLIENT_SECRET")
	mastodonAccessToken := os.Getenv("MASTODON_ACCESS_TOKEN")

	blueskyServer := os.Getenv("BLUESKY_SERVER")
	if blueskyServer == "" {
		blueskyServer = "https://bsky.social/"
	}
	blueskyPassword := os.Getenv("BLUESKY_PASSWORD")

	forgeTokens := os.Getenv("FORGE_TOKENS")
	tokens := map[string]string{}
	if forgeTokens != "" {
		if err := json.Unmarshal([]byte(forgeTokens), &tokens); err != nil {
			log.Fatal(fmt.Errorf("failed to parse forge tokens: %w", err))
		}
	}

	youtubeToken := os.Getenv("YOUTUBE_TOKEN")

	spotifyClientID := os.Getenv("SPOTIFY_CLIENT_ID")
	spotifyClientSecret := os.Getenv("SPOTIFY_CLIENT_SECRET")
	spotifyRefreshToken := os.Getenv("SPOTIFY_REFRESH_TOKEN")

	cors := func(next http.HandlerFunc) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
			w.Header().Set("Content-Type", "application/json")
			w.Header().Set("Cache-Control", "public, max-age=300")

			if r.Method == http.MethodOptions {
				w.WriteHeader(http.StatusNoContent)
				return
			}

			next(w, r)
		}
	}

	mux := http.NewServeMux()

	mux.HandleFunc("/api/twitch", cors(func(rw http.ResponseWriter, r *http.Request) {
		defer func() {
			if err := recover(); err != nil {
				log.Println("Error occured in Twitch API:", err)

				http.Error(rw, "Error occured in Twitch API", http.StatusInternalServerError)

				return
			}
		}()

		twitch.TwitchStatusHandler(rw, r, twitchClientID, twitchClientSecret)
	}))

	mux.HandleFunc("/api/twitter", cors(func(rw http.ResponseWriter, r *http.Request) {
		defer func() {
			if err := recover(); err != nil {
				log.Println("Error occured in Twitter API:", err)

				http.Error(rw, "Error occured in Twitter API", http.StatusInternalServerError)

				return
			}
		}()

		twitter.Handler(rw, r)
	}))

	mux.HandleFunc("/api/mastodon", cors(func(rw http.ResponseWriter, r *http.Request) {
		defer func() {
			if err := recover(); err != nil {
				log.Println("Error occured in Mastodon API:", err)

				http.Error(rw, "Error occured in Mastodon API", http.StatusInternalServerError)

				return
			}
		}()

		mastodon.MastodonFeedHandler(rw, r, mastodonServer, mastodonClientID, mastodonClientSecret, mastodonAccessToken)
	}))

	mux.HandleFunc("/api/bluesky", cors(func(rw http.ResponseWriter, r *http.Request) {
		defer func() {
			if err := recover(); err != nil {
				log.Println("Error occured in Bluesky API:", err)

				http.Error(rw, "Error occured in Bluesky API", http.StatusInternalServerError)

				return
			}
		}()

		bluesky.BlueskyFeedHandler(rw, r, blueskyServer, blueskyPassword)
	}))

	mux.HandleFunc("/api/forges", cors(func(rw http.ResponseWriter, r *http.Request) {
		defer func() {
			if err := recover(); err != nil {
				log.Println("Error occured in forges API:", err)

				http.Error(rw, "Error occured in forges API", http.StatusInternalServerError)

				return
			}
		}()

		forges.ForgesHandler(rw, r, data.ForgesYAML, tokens)
	}))

	mux.HandleFunc("/api/youtube", cors(func(rw http.ResponseWriter, r *http.Request) {
		defer func() {
			if err := recover(); err != nil {
				log.Println("Error occured in YouTube API:", err)

				http.Error(rw, "Error occured in YouTube API", http.StatusInternalServerError)

				return
			}
		}()

		youtube.YouTubeHandler(rw, r, youtubeToken)
	}))

	mux.HandleFunc("/api/spotify", cors(func(rw http.ResponseWriter, r *http.Request) {
		defer func() {
			if err := recover(); err != nil {
				log.Println("Error occured in Spotify API:", err)

				http.Error(rw, "Error occured in Spotify API", http.StatusInternalServerError)

				return
			}
		}()

		spotify.SpotifyStatusHandler(rw, r, spotifyClientID, spotifyClientSecret, spotifyRefreshToken)
	}))

	// Adapted from https://git.vanlug.ca/vanlug/vanlug.ca/src/branch/main/main.go
	mux.HandleFunc("/api/image", cors(func(rw http.ResponseWriter, r *http.Request) {
		defer func() {
			if err := recover(); err != nil {
				log.Println("Error occured in image proxy:", err)

				http.Error(rw, "Error occured in image proxy", http.StatusInternalServerError)

				return
			}
		}()

		imageshandler.ImageProxyHandler(rw, r)
	}))

	log.Println("Listening on", laddr)
	if err := http.ListenAndServe(laddr, mux); err != nil {
		log.Fatal(err)
	}
}
