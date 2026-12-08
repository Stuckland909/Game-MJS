# Put the game online with Cloudflare (free plan)

Checked against Cloudflare's dashboard and docs on 8 December 2026. Menu names change.

The site is a Worker that serves the built files in `dist`. The file `wrangler.jsonc` in the repository's top folder describes it, and its name there is `marks-gambit`. The live rooms server is a second Worker with its own file in `server/`.

1. Sign in at https://dash.cloudflare.com.
2. Open Workers & Pages, choose Create application, then From Git repository, then Continue with GitHub.
3. Authorise GitHub and pick the repository Stuckland909/Game-MJS.
4. Set these:
   - Project name: `marks-gambit`. It must match the name in `wrangler.jsonc` or the build fails.
   - Production branch: `main`
   - Build command: `npm run build:site`
   - Deploy command: `npx wrangler deploy` (the default)
   - Root directory: leave empty
5. Choose Save and Deploy. The site's address is `https://marks-gambit.<your subdomain>.workers.dev`.
6. Every push to `main` now deploys.
7. Open the address on a phone and a tablet. Check the dedication screen and that mission 1 starts.
8. Run `npm run deploy` in `server` once more, so the live rooms server accepts the site's address. That address is listed in `ALLOWED_ORIGINS` in `server/wrangler.jsonc`.

`npm run build:site` builds with the live rooms server's address set. `.node-version` holds the build to Node 22. If the workers.dev subdomain changes, change the address in `package.json` (`build:site`) and in `server/wrangler.jsonc` (`ALLOWED_ORIGINS`) to match.

## Check the live site
From the top folder: `E2E_LIVE=https://marks-gambit.<your subdomain>.workers.dev npx playwright test`. It runs the browser tests against the live address and builds nothing. One test is skipped, because it is for a build with live rooms switched off. The rooms server has its own check in `stage3.md`.

## If the repository does not show up

- Cloudflare lists only the GitHub account you are signed in to and organisations you belong to. The repository belongs to the GitHub user Stuckland909, so the browser must be signed in to GitHub as Stuckland909. Signed in as anyone else, the list stays empty.
- To switch GitHub users, open https://github.com/settings/apps/authorizations, choose Revoke on "Cloudflare Workers and Pages", sign in to GitHub as Stuckland909, then connect again from Cloudflare.
- If the account shows but the repository does not, open https://github.com/settings/installations, choose Configure on "Cloudflare Workers and Pages", and under Repository access add Game-MJS or choose All repositories. Save, then go back to Cloudflare.
- If that page shows the app as suspended, choose Unsuspend at the bottom.
- A pop-up blocker can stop the GitHub window from opening. Allow pop-ups for dash.cloudflare.com and try again.

## Without the Git connection
`npm run deploy:site` in `server` builds the site and uploads it from your own computer as the same Worker, `marks-gambit`. It needs no GitHub link. The Worker can be joined to the repository later under its Settings, Builds, Connect.

The site carries a noindex tag and a robots.txt that blocks all crawlers. Anyone with the link can still open it.

## Birthday release
The evening before the birthday, tag the best passing build: `git tag birthday-release && git push origin birthday-release`. In Cloudflare, open the Worker's Deployments list and roll back to that build if later pushes to main need to be held back.

Limits for the free plan are at https://developers.cloudflare.com/workers/platform/limits. The site is about 660 files.
