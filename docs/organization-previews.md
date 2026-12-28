# Organization approval previews

Use a request like “Include Turning Forward and Employment Readiness and Job Search, and build for Second Chance Works.” The organization name and at least one course are required. Brand colors, a logo, and a URL slug are optional. The preview uses a text wordmark and default colors when assets are unavailable.

## Configure a preview

Start from the organization preview workflow branch, or from its merged changes when available. Bring in the latest compatible TCF Learn changes and make a branch for the organization. Use one quoted course title or catalog slug per flag.

```sh
yarn preview:organization --name "Second Chance Works" \
  --course "Turning Forward" \
  --course "Employment Readiness and Job Search" \
  --primary "#172e4b" --accent "#e4bb65"
```

Use `--logo ./logo.png` for a supplied PNG, JPEG, or WebP file up to 2 MB, and `--slug organization-name` to choose the URL segment. The command validates the choices against the TCF Learn catalog and prints the preview route. Ask which course the requester meant if an exact title or slug cannot be resolved.

## Deploy for review

1. Run `yarn build` and commit the manifest and any logo to the organization’s preview branch.
2. Push the branch to the GitHub repository connected to the existing `tcf-learn` Vercel project. Wait for the Preview deployment for that commit.
3. Open `https://<deployment>.vercel.app/organization-preview/<slug>`. Verify the brand, listed courses, learner survey results, staff sample, and sample certificate. Share the immutable deployment URL with the approver. Vercel project access controls still apply.
4. Record the exact preview URL, commit, and course selections being reviewed.

The route responds only in Vercel Preview or local development. The preview reads the catalog, sample lesson text, and the count of facilitator guides from the existing app. Survey picks stay in browser memory and staff views use fictional activity. Preview pages do not connect to learner records, invite accounts, grant enrollments, or issue credentials.

A decision to publish requires a separate production rollout. Bind the approved brand and course list to a verified organization, scope lesson access, progress, reports and certificate issuance to its membership, and verify that scope before assigning a domain or enabling access. The current preview does not enable a production organization portal.

## Private owner builder

On the private builder’s Vercel preview, open `/super-admin/white-label` and sign in with the verified TCF Learn owner account. The builder reuses the TCF platform super-admin allowlist by authenticated user ID and additionally requires the owner’s verified email. It checks access before reading the published course list or preparing a preview. The route and API are available only on preview deployments or in local development.

Use **Create preview** to generate the approval screens in the builder’s current session. Use **Edit setup** to revise them. The browser keeps that preview in memory while the page is open. This preview build has no publishing endpoint and does not add an organization or learner records.
