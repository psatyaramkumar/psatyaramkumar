# Launch your space profile

This is a GitHub profile README, not a website. GitHub displays the animated SVGs, planet links and expandable projects directly. No GitHub Pages, server, third-party widgets or personal access token required.

## Publish

1. Sign in to your **personal GitHub account**. In [profile settings](https://github.com/settings/profile), fill in your public name, bio, website and social links. Use full `https://` URLs. The display name falls back to your username.
2. [Create a public repository](https://github.com/new) under your account. Its name must be **exactly your username**. For example, `octocat` would use `octocat/octocat`. Leave the repository empty. If it already exists, clone it first and merge these files without overwriting work you want to keep.
3. Put the following items at the repository root, not inside another folder:

   ```text
   README.md
   SETUP.md
   assets/
   scripts/
   .github/workflows/profile.yml
   ```

   The `.github` folder is essential. Use Git rather than dragging a ZIP into the GitHub upload page. The old standalone skill gauges and marquee from the draft are not needed.

4. For a **new, empty remote**, open PowerShell in the folder containing these files. Replace `YOUR_LOGIN` once. Check the staged files before committing.

   ```powershell
   $login = 'YOUR_LOGIN'
   git init -b main
   git add README.md SETUP.md assets scripts .github
   git status --short
   git commit -m "Launch space profile"
   git remote add origin "https://github.com/$login/$login.git"
   git push -u origin main
   ```

5. Open **Actions → Refresh space profile**. The push starts the first run. If needed, select **Run workflow** on the default branch. After it succeeds, visit your GitHub profile's **Overview** tab. Check that the greeting, projects and activity have replaced the starter text. Click a planet and expand a mission.

## Personalize

- **Missions:** Use **Customize your pins** on your profile. Up to four eligible repositories appear, pinned first and then by latest push. Projects are public repositories you own, excluding forks, archives and the profile repository. Add descriptions and topics in each repository's **About** settings.
- **Stack:** The chart counts projects by primary language, not proficiency or lines of code. It shows up to six languages, plus up to ten distinct topics from the first six topics of each project.
- **Activity:** The snake uses GitHub's contribution calendar. Totals cover the last 31 calendar days; the longest streak covers the full date range shown. Visibility follows GitHub's contribution settings. No private repository names or email addresses are requested.
- **Contact:** The workflow links to GitHub and your public HTTPS website and social accounts. Review your public profile before publishing.
- **Layout:** Edit text outside the five `<!-- ...:start -->` / `<!-- ...:end -->` blocks in [README.md](./README.md). The workflow replaces their contents. To change generated content, edit [profile.mjs](./scripts/profile.mjs). The artwork in [assets](./assets) respects reduced motion. GitHub blocks scripts inside READMEs, so interaction uses links and native disclosure panels.

## Updates and troubleshooting

The [workflow](./.github/workflows/profile.yml) runs on default-branch pushes, manually and daily at **03:23 UTC**. It uses GitHub's automatic `GITHUB_REPOSITORY_OWNER` and `GITHUB_TOKEN` and commits only changed output. Pull those updates with `git pull --ff-only` before editing locally.

- **Skipped or missing workflow:** Check visibility, owner, repository name, default branch, the `.github/workflows` path and **Settings → Actions → General**. Re-enable the schedule if GitHub disables it after inactivity.
- **Push denied:** The built-in token needs `contents: write` for this repository. Check Actions policy and branch protection with the repository administrator. Do not paste a token into the files.
- **No projects or languages:** Verify the filters above. GitHub may not report a language for empty or documentation-only projects.
- **Failed API request:** The previous published version stays in place. Check the failed step in Actions and rerun after the service or rate limit recovers.
- **Local checks:** With Node.js 24.2+ installed, run `node --test scripts\profile.test.mjs` from PowerShell. Tests use sample data, not the network. No package installation is necessary.

[GitHub's profile README requirements](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme)
