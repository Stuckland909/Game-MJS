# Deploy to Cloudflare Pages (free plan)

Check each step against Cloudflare's current dashboard. Menu names change.

1. Sign in at https://dash.cloudflare.com.
2. Open Workers & Pages, choose Create, then the Pages tab, then Connect to Git.
3. Authorise GitHub and pick the repository Stuckland909/Game-MJS.
4. Set these build settings:
   - Production branch: `main`
   - Framework preset: None
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = `22`
5. Choose Save and Deploy. Cloudflare builds and gives a `*.pages.dev` link.
6. Every push to `main` now deploys. Other branches get preview links.
7. Open the link on a phone and a tablet. Check the dedication screen and that mission 1 starts.

The site carries a noindex tag and a robots.txt that blocks all crawlers. Anyone with the link can still open it.

## Birthday release
The evening before the birthday, tag the best passing build: `git tag birthday-release && git push origin birthday-release`. In Cloudflare, open the project's Deployments list and use Rollback on that build if later pushes to main need to be held back.

Limits checked on 2 December 2026: 500 builds per month, 20,000 files, 25 MiB per file. Confirm at https://developers.cloudflare.com/pages/platform/limits.
