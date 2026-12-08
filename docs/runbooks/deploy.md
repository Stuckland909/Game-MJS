# Deploy to Cloudflare Pages (free plan)

Check each step against Cloudflare's current dashboard. Menu names change.

1. Sign in at https://dash.cloudflare.com.
2. Open Workers & Pages and choose Create application. At the bottom of that page, follow the link to Pages (it reads "Get started" or "Continue to Pages"), then choose Import an existing Git repository. The large Git button at the top of the page makes a Worker, which is the wrong kind of project for this site.
3. Authorise GitHub and pick the repository Stuckland909/Game-MJS.
4. Set these build settings:
   - Production branch: `main`
   - Framework preset: None
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = `22`
   - Environment variable: `VITE_ONLINE_API` = the Worker's address with no slash at the end (see `docs/runbooks/stage3.md`). Without it the site builds with live rooms switched off.
5. Choose Save and Deploy. Cloudflare builds and gives a `*.pages.dev` link.
6. Every push to `main` now deploys. Other branches get preview links.
7. Open the link on a phone and a tablet. Check the dedication screen and that mission 1 starts.
8. Put the `*.pages.dev` address in `ALLOWED_ORIGINS` in `server/wrangler.jsonc`, then run `npm run deploy` in `server` again.

## If the repository does not show up
Checked against Cloudflare's GitHub integration page on 8 December 2026.

- Cloudflare lists only the GitHub account you are signed in to and organisations you belong to. The repository belongs to the GitHub user Stuckland909, so the browser must be signed in to GitHub as Stuckland909. Signed in as anyone else, the list stays empty.
- To switch GitHub users, open https://github.com/settings/apps/authorizations, choose Revoke on "Cloudflare Workers and Pages", sign in to GitHub as Stuckland909, then connect again from Cloudflare.
- If the account shows but the repository does not, open https://github.com/settings/installations, choose Configure on "Cloudflare Workers and Pages", and under Repository access add Game-MJS or choose All repositories. Save, then go back to Cloudflare.
- If that page shows the app as suspended, choose Unsuspend at the bottom.
- A pop-up blocker can stop the GitHub window from opening. Allow pop-ups for dash.cloudflare.com and try again.
- "This repository is being used for a Cloudflare Pages project on a different Cloudflare account" means a second Cloudflare account already holds it. Delete the project there first.

## Without the Git connection
`npm run deploy:site` in `server` builds the site and uploads `dist` straight to a Pages project named `marks-gambit`. It needs no GitHub link. A project made this way cannot be joined to Git later, and each update needs the command run again.

The site carries a noindex tag and a robots.txt that blocks all crawlers. Anyone with the link can still open it.

## Birthday release
The evening before the birthday, tag the best passing build: `git tag birthday-release && git push origin birthday-release`. In Cloudflare, open the project's Deployments list and use Rollback on that build if later pushes to main need to be held back.

Limits checked on 2 December 2026: 500 builds per month, 20,000 files, 25 MiB per file. Confirm at https://developers.cloudflare.com/pages/platform/limits.
