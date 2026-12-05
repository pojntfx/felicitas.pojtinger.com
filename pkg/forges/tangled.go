package forges

import (
	"context"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/bluesky-social/indigo/atproto/atclient"
	"github.com/bluesky-social/indigo/atproto/identity"
	"github.com/bluesky-social/indigo/atproto/syntax"
	"github.com/google/licensecheck"
	"tangled.org/core/api/org_tangled"
)

const (
	// See https://www.rfc-editor.org/rfc/rfc9110#section-10.1.5
	tangledUserAgent       = "felicitas.pojtinger.com/1.0 (+https://felicitas.pojtinger.com)"
	tangledLicenseMinScore = 75.0
)

type tangledClient struct {
	ctx    context.Context
	cdn    string
	client *atclient.APIClient
	dir    identity.Directory
}

type TangledActivity struct {
	UserName           string
	UserFollowerCount  int
	UserURL            string
	LastCommitTime     string
	LastCommitRepoName string
	LastCommitRepoURL  string
	LastCommitMessage  string
	LastCommitURL      string
}

func newTangled(ctx context.Context, api, cdn string) *tangledClient {
	return &tangledClient{
		ctx:    ctx,
		cdn:    cdn,
		client: newTangledAPIClient(api),
		dir:    identity.DefaultDirectory(),
	}
}

func FetchTangledActivity(ctx context.Context, api, cdn, handle string) (*TangledActivity, error) {
	return newTangled(ctx, api, cdn).activity(handle)
}

func newTangledAPIClient(host string) *atclient.APIClient {
	client := atclient.NewAPIClient(host)
	client.Client = &http.Client{
		Timeout: 20 * time.Second,
	}
	client.Headers.Set("User-Agent", tangledUserAgent)

	return client
}

func tangledKnotURL(knot string) string {
	return (&url.URL{
		Scheme: "https",
		Host:   knot,
	}).String()
}

func (t *tangledClient) project(handle, name string, input InputProject, forge ForgeConfig) (OutputProject, error) {
	owner, err := t.resolveHandle(handle)
	if err != nil {
		return OutputProject{}, err
	}

	project, err := org_tangled.RepoGetRepoByName(t.ctx, t.client, name, string(owner))
	if err != nil {
		return OutputProject{}, fmt.Errorf("failed to get Tangled repository %s: %w", name, err)
	}

	manifest, err := tangledManifest(project)
	if err != nil {
		return OutputProject{}, err
	}

	if project.Knot == nil {
		return OutputProject{}, fmt.Errorf("missing knot for Tangled repository: %s", name)
	}

	uri, err := syntax.ParseATURI(project.Uri)
	if err != nil {
		return OutputProject{}, fmt.Errorf("failed to parse Tangled repository URI: %w", err)
	}

	repoDID := string(uri.Authority())
	knot := newTangledAPIClient(tangledKnotURL(*project.Knot))

	branches, err := org_tangled.GitListBranches(t.ctx, knot, "", 0, repoDID)
	if err != nil {
		return OutputProject{}, fmt.Errorf("failed to list Tangled branches: %w", err)
	}

	if branches.DefaultBranch == nil {
		return OutputProject{}, fmt.Errorf("missing default branch for Tangled repository: %s", name)
	}

	branch := *branches.DefaultBranch

	commit, err := org_tangled.GitGetBranch(t.ctx, knot, branch, repoDID)
	if err != nil {
		return OutputProject{}, fmt.Errorf("failed to get Tangled branch %s: %w", branch, err)
	}

	if commit.Author == nil {
		return OutputProject{}, fmt.Errorf("missing author for Tangled commit: %s", branch)
	}

	commitDate, err := time.Parse(time.RFC3339, commit.Author.When)
	if err != nil {
		return OutputProject{}, fmt.Errorf("failed to parse Tangled commit date: %w", err)
	}

	languages, err := org_tangled.GitListLanguages(t.ctx, knot, branch, repoDID)
	if err != nil {
		return OutputProject{}, fmt.Errorf("failed to list Tangled languages: %w", err)
	}

	stars, err := org_tangled.FeedCountStars(t.ctx, t.client, repoDID)
	if err != nil {
		return OutputProject{}, fmt.Errorf("failed to count Tangled stars: %w", err)
	}

	forks, err := org_tangled.RepoCountForks(t.ctx, t.client, repoDID)
	if err != nil {
		return OutputProject{}, fmt.Errorf("failed to count Tangled forks: %w", err)
	}

	issues, err := org_tangled.RepoCountIssues(t.ctx, t.client, "", "", repoDID)
	if err != nil {
		return OutputProject{}, fmt.Errorf("failed to count Tangled issues: %w", err)
	}

	license, err := t.license(knot, repoDID, branch)
	if err != nil {
		return OutputProject{}, err
	}

	language := ""
	largest := int64(0)
	for _, candidate := range languages.Languages {
		if candidate.Size > largest {
			largest = candidate.Size
			language = candidate.Name
		}
	}

	topics := manifest.Topics
	if topics == nil {
		topics = []string{}
	}

	description := ""
	if manifest.Description != nil {
		description = *manifest.Description
	}

	webURL, err := url.JoinPath(t.cdn, handle, name)
	if err != nil {
		return OutputProject{}, fmt.Errorf("failed to construct project URL: %w", err)
	}

	icon := ""
	if input.Icon != "" {
		icon, err = url.JoinPath(t.cdn, handle, name, "raw", branch, input.Icon)
		if err != nil {
			return OutputProject{}, fmt.Errorf("failed to construct icon URL: %w", err)
		}
	}

	return OutputProject{
		URL:         webURL,
		Title:       name,
		Description: description,
		Language:    language,
		License:     license,
		Date:        commitDate.Format(time.RFC3339),
		Topics:      topics,
		Stars:       int(stars.Count),
		Forks:       int(forks.Count),
		Issues:      int(issues.Count),
		Background:  input.Background,
		Icon:        icon,
		ForgeDomain: forge.Domain,
		ForgeIcon:   forge.Icon,
		ForgeName:   forge.Name,
	}, nil
}

func (t *tangledClient) activity(handle string) (*TangledActivity, error) {
	owner, err := t.resolveHandle(handle)
	if err != nil {
		return nil, err
	}

	repos, err := org_tangled.RepoListRepos(t.ctx, t.client, "", 50, 0, "", string(owner))
	if err != nil {
		return nil, fmt.Errorf("failed to list Tangled repositories: %w", err)
	}

	followers, err := org_tangled.GraphCountFollows(t.ctx, t.client, string(owner))
	if err != nil {
		return nil, fmt.Errorf("failed to count Tangled followers: %w", err)
	}

	var (
		latestTime    time.Time
		latestName    string
		latestHash    string
		latestMessage string
	)

	for _, item := range repos.Items {
		if item.Value == nil {
			return nil, fmt.Errorf("missing manifest for Tangled repository: %s", item.Uri)
		}

		manifest, ok := item.Value.Val.(*org_tangled.RepoManifest)
		if !ok || manifest.Declaration == nil {
			return nil, fmt.Errorf("invalid manifest for Tangled repository: %s", item.Uri)
		}

		name := manifest.Declaration.Name

		uri, err := syntax.ParseATURI(item.Uri)
		if err != nil {
			return nil, fmt.Errorf("failed to parse Tangled repository URI: %w", err)
		}

		project, err := org_tangled.RepoGetRepoByName(t.ctx, t.client, name, string(owner))
		if err != nil {
			return nil, fmt.Errorf("failed to get Tangled repository %s: %w", name, err)
		}

		if project.Knot == nil {
			return nil, fmt.Errorf("missing knot for Tangled repository: %s", name)
		}

		knot := newTangledAPIClient(tangledKnotURL(*project.Knot))

		branches, err := org_tangled.GitListBranches(t.ctx, knot, "", 0, string(uri.Authority()))
		if err != nil {
			return nil, fmt.Errorf("failed to list Tangled branches: %w", err)
		}

		if branches.DefaultBranch == nil {
			return nil, fmt.Errorf("missing default branch for Tangled repository: %s", name)
		}

		commit, err := org_tangled.GitGetBranch(t.ctx, knot, *branches.DefaultBranch, string(uri.Authority()))
		if err != nil {
			return nil, fmt.Errorf("failed to get Tangled branch %s: %w", *branches.DefaultBranch, err)
		}

		if commit.Author == nil {
			return nil, fmt.Errorf("missing author for Tangled commit: %s", *branches.DefaultBranch)
		}

		when, err := time.Parse(time.RFC3339, commit.Author.When)
		if err != nil {
			return nil, fmt.Errorf("failed to parse Tangled commit date: %w", err)
		}

		if latestTime.IsZero() || when.After(latestTime) {
			latestTime = when
			latestName = name
			latestHash = commit.Hash
			latestMessage = commit.Message
		}
	}

	if latestTime.IsZero() {
		return nil, fmt.Errorf("no commits found for Tangled handle: %s", handle)
	}

	userURL, err := url.JoinPath(t.cdn, handle)
	if err != nil {
		return nil, fmt.Errorf("failed to construct user URL: %w", err)
	}

	repoURL, err := url.JoinPath(t.cdn, handle, latestName)
	if err != nil {
		return nil, fmt.Errorf("failed to construct repository URL: %w", err)
	}

	commitURL, err := url.JoinPath(t.cdn, handle, latestName, "commit", latestHash)
	if err != nil {
		return nil, fmt.Errorf("failed to construct commit URL: %w", err)
	}

	return &TangledActivity{
		UserName:           handle,
		UserFollowerCount:  int(followers.Count),
		UserURL:            userURL,
		LastCommitTime:     latestTime.Format(time.RFC3339),
		LastCommitRepoName: latestName,
		LastCommitRepoURL:  repoURL,
		LastCommitMessage:  latestMessage,
		LastCommitURL:      commitURL,
	}, nil
}

func (t *tangledClient) resolveHandle(handle string) (syntax.DID, error) {
	h, err := syntax.ParseHandle(handle)
	if err != nil {
		return "", fmt.Errorf("failed to parse Tangled handle %s: %w", handle, err)
	}

	ident, err := t.dir.LookupHandle(t.ctx, h)
	if err != nil {
		return "", fmt.Errorf("failed to resolve Tangled handle %s: %w", handle, err)
	}

	return ident.DID, nil
}

func (t *tangledClient) license(client *atclient.APIClient, repo, ref string) (string, error) {
	tree, err := org_tangled.GitGetTree(t.ctx, client, "", ref, repo)
	if err != nil {
		return "", fmt.Errorf("failed to list Tangled files: %w", err)
	}

	name := ""
	for _, entry := range tree.Entries {
		if tangledIsLicenseFile(entry.Name) {
			name = entry.Name

			break
		}
	}

	if name == "" {
		return "", nil
	}

	b, err := org_tangled.GitGetBlob(t.ctx, client, name, ref, repo)
	if err != nil {
		return "", fmt.Errorf("failed to read Tangled license: %w", err)
	}

	coverage := licensecheck.Scan(b)
	if coverage.Percent < tangledLicenseMinScore || len(coverage.Match) == 0 {
		return "", nil
	}

	return coverage.Match[0].ID, nil
}

func tangledManifest(project *org_tangled.RepoGetRepoByName_Output) (*org_tangled.RepoManifest, error) {
	if project.Value == nil {
		return nil, fmt.Errorf("missing manifest for Tangled repository: %s", project.Uri)
	}

	manifest, ok := project.Value.Val.(*org_tangled.RepoManifest)
	if !ok {
		return nil, fmt.Errorf("invalid manifest for Tangled repository: %s", project.Uri)
	}

	return manifest, nil
}

func tangledIsLicenseFile(name string) bool {
	base, _, _ := strings.Cut(strings.ToUpper(name), ".")

	switch base {
	case "LICENSE", "LICENCE", "COPYING", "UNLICENSE":
		return true
	default:
		return false
	}
}
