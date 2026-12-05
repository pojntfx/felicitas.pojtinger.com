package forges

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"path"
	"sort"
	"strings"
	"time"

	"codeberg.org/mvdkleijn/forgejo-sdk/forgejo"
	"github.com/google/go-github/v92/github"
	"github.com/pojntfx/felicitas.pojtinger.com/data"
	forgepkg "github.com/pojntfx/felicitas.pojtinger.com/pkg/forges"
	"golang.org/x/oauth2"
	"gopkg.in/yaml.v3"
)

const (
	typePushEvent = "PushEvent"
)

var (
	errNoActivityFoundFromAnyForge = errors.New("no activity found from any forge")
	errInvalidPushEvent            = errors.New("invalid push event")
)

type ForgeType string

const (
	ForgeTypeGitHub  ForgeType = "github"
	ForgeTypeForgejo ForgeType = "forgejo"
	ForgeTypeTangled ForgeType = "tangled"
)

type ForgeConfig struct {
	Domain string    `yaml:"domain"`
	Type   ForgeType `yaml:"type"`
	API    string    `yaml:"api"`
	CDN    string    `yaml:"cdn"`
	Icon   string    `yaml:"icon"`
	Name   string    `yaml:"name"`
	Shield string    `yaml:"shield"`
}

type Output struct {
	UserName          string `json:"username"`
	UserFollowerCount int    `json:"userFollowerCount"`
	UserURL           string `json:"userURL"`

	LastCommitTime     string `json:"lastCommitTime"`
	LastCommitRepoName string `json:"lastCommitRepoName"`
	LastCommitRepoURL  string `json:"lastCommitRepoURL"`
	LastCommitMessage  string `json:"lastCommitMessage"`
	LastCommitURL      string `json:"lastCommitURL"`

	ForgeIcon   string `json:"forgeIcon"`
	ForgeDomain string `json:"forgeDomain"`
	ForgeName   string `json:"forgeName"`
	ForgeShield string `json:"forgeShield"`
}

func ForgesHandler(w http.ResponseWriter, r *http.Request, forgesYAML []byte, tokens map[string]string) {
	username := r.URL.Query().Get("username")
	if username == "" {
		w.Write([]byte("missing username query parameter"))

		panic("missing username query parameter")
	}

	tangledUsername := r.URL.Query().Get("tangledUsername")
	if tangledUsername == "" {
		tangledUsername = username
	}

	var forgesList []ForgeConfig
	if err := yaml.Unmarshal(forgesYAML, &forgesList); err != nil {
		panic(err)
	}

	var results []Output

	for _, forge := range forgesList {
		token := tokens[forge.Domain]

		var output Output
		var err error

		switch forge.Type {
		case ForgeTypeGitHub:
			output, err = fetchGitHubActivity(r, forge, username, token)
		case ForgeTypeForgejo:
			output, err = fetchForgejoActivity(r, forge, username, token)
		case ForgeTypeTangled:
			output, err = fetchTangledActivity(r, forge, tangledUsername)
		}

		if err != nil {
			panic(err)
		}

		output.ForgeIcon = forge.Icon
		output.ForgeDomain = forge.Domain
		output.ForgeName = forge.Name
		output.ForgeShield = forge.Shield
		results = append(results, output)
	}

	if len(results) == 0 {
		panic(errNoActivityFoundFromAnyForge)
	}

	sort.Slice(results, func(i, j int) bool {
		ti, err := time.Parse(time.RFC3339, results[i].LastCommitTime)
		if err != nil {
			panic(err)
		}

		tj, err := time.Parse(time.RFC3339, results[j].LastCommitTime)
		if err != nil {
			panic(err)
		}

		return ti.After(tj)
	})

	j, err := json.Marshal(results[0])
	if err != nil {
		panic(err)
	}

	fmt.Fprintf(w, "%v", string(j))
}

func fetchGitHubActivity(r *http.Request, forge ForgeConfig, username string, token string) (Output, error) {
	opts := []github.ClientOptionsFunc{
		github.WithEnterpriseURLs(forge.API, forge.API),
	}
	if token != "" {
		opts = append(opts, github.WithHTTPClient(oauth2.NewClient(
			r.Context(),
			oauth2.StaticTokenSource(
				&oauth2.Token{
					AccessToken: token,
				},
			),
		)))
	}

	client, err := github.NewClient(opts...)
	if err != nil {
		return Output{}, err
	}

	user, _, err := client.Users.Get(r.Context(), username)
	if err != nil {
		return Output{}, err
	}

	events, _, err := client.Activity.ListEventsPerformedByUser(r.Context(), username, true, nil)
	if err != nil {
		return Output{}, err
	}

	output := Output{
		UserName:          user.GetLogin(),
		UserFollowerCount: user.GetFollowers(),
		UserURL:           user.GetHTMLURL(),
	}

	var event *github.Event
	for _, candidate := range events {
		if candidate.GetType() == typePushEvent {
			event = candidate

			break
		}
	}

	if event != nil {
		output.LastCommitTime = event.GetCreatedAt().Format(time.RFC3339)

		owner, repoName := path.Split(event.GetRepo().GetName())
		owner = strings.TrimSuffix(owner, "/")

		repo, _, err := client.Repositories.Get(r.Context(), owner, repoName)
		if err != nil {
			return Output{}, err
		}

		if repo != nil {
			output.LastCommitRepoName = repo.GetFullName()
			output.LastCommitRepoURL = repo.GetHTMLURL()
		}

		rawPayload, err := event.ParsePayload()
		if err != nil {
			return Output{}, err
		}

		pushEvent, ok := rawPayload.(*github.PushEvent)
		if !ok {
			return Output{}, errInvalidPushEvent
		}

		if pushEvent.Head != nil {
			commit, _, err := client.Repositories.GetCommit(r.Context(), owner, repoName, pushEvent.GetHead(), nil)
			if err != nil {
				return Output{}, err
			}

			output.LastCommitURL = commit.GetHTMLURL()

			if commit.Commit != nil {
				output.LastCommitMessage = commit.Commit.GetMessage()
			}
		}
	}

	return output, nil
}

func Handler(w http.ResponseWriter, r *http.Request) {
	tokens := map[string]string{}
	if forgeTokens := os.Getenv("FORGE_TOKENS"); forgeTokens != "" {
		if err := json.Unmarshal([]byte(forgeTokens), &tokens); err != nil {
			panic(fmt.Errorf("failed to parse forge tokens: %w", err))
		}
	}

	ForgesHandler(w, r, data.ForgesYAML, tokens)
}

func fetchForgejoActivity(r *http.Request, forge ForgeConfig, username string, token string) (Output, error) {
	options := []forgejo.ClientOption{
		forgejo.SetContext(r.Context()),
	}
	if token != "" {
		options = append(options, forgejo.SetToken(token))
	}

	client, err := forgejo.NewClient(forge.API, options...)
	if err != nil {
		return Output{}, err
	}

	user, _, err := client.GetUserInfo(username)
	if err != nil {
		return Output{}, err
	}

	output := Output{
		UserName:          user.UserName,
		UserFollowerCount: user.FollowerCount,
		UserURL:           fmt.Sprintf("%s%s", forge.API, user.UserName),
	}

	repos, _, err := client.ListUserRepos(username, forgejo.ListReposOptions{})
	if err != nil {
		return Output{}, err
	}

	if len(repos) > 0 {
		sort.Slice(repos, func(i, j int) bool {
			return repos[i].Updated.After(repos[j].Updated)
		})

		mostRecentRepo := repos[0]

		commits, _, err := client.ListRepoCommits(mostRecentRepo.Owner.UserName, mostRecentRepo.Name, forgejo.ListCommitOptions{
			ListOptions: forgejo.ListOptions{
				PageSize: 1,
			},
		})
		if err != nil {
			return Output{}, err
		}

		if len(commits) > 0 {
			commit := commits[0]
			output.LastCommitTime = commit.CommitMeta.Created.Format(time.RFC3339)
			output.LastCommitRepoName = mostRecentRepo.FullName
			output.LastCommitRepoURL = mostRecentRepo.HTMLURL
			output.LastCommitMessage = commit.RepoCommit.Message
			output.LastCommitURL = commit.HTMLURL
		}
	}

	return output, nil
}

func fetchTangledActivity(r *http.Request, forge ForgeConfig, username string) (Output, error) {
	activity, err := forgepkg.FetchTangledActivity(r.Context(), forge.API, forge.CDN, username)
	if err != nil {
		return Output{}, err
	}

	return Output{
		UserName:           activity.UserName,
		UserFollowerCount:  activity.UserFollowerCount,
		UserURL:            activity.UserURL,
		LastCommitTime:     activity.LastCommitTime,
		LastCommitRepoName: activity.LastCommitRepoName,
		LastCommitRepoURL:  activity.LastCommitRepoURL,
		LastCommitMessage:  activity.LastCommitMessage,
		LastCommitURL:      activity.LastCommitURL,
	}, nil
}
