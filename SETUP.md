# Launch your space profile

This is a GitHub profile README, not a website. GitHub displays animated SVGs, planet links and clickable projects directly. No GitHub Pages, server, third-party widgets or personal access token required.

## Publish

1. Check the name and role in [header.svg](./assets/header.svg) and the introduction, LinkedIn URL and email address in [README.md](./README.md) before publishing. These details are public. The workflow also reads your bio, website and public social links from [profile settings](https://github.com/settings/profile).
2. [Create a public repository](https://github.com/new) under your account. Its name must be **exactly your username**. For example, `octocat` would use `octocat/octocat`. Leave the repository empty. If it already exists, clone it first and merge these files without overwriting work you want to keep.
3. Put the following items at the repository root, not inside another folder:

   ```text
   README.md
   SETUP.md
   assets/
   scripts/
   .github/workflows/profile.yml
   ```

   The `.github` folder is essential. Use Git rather than dragging a ZIP into the GitHub upload page.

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

5. Open **Actions → Refresh space profile**. The push starts the first run. If needed, select **Run workflow** on the default branch. After it succeeds, visit your GitHub profile's **Overview** tab. Click a planet to jump to a section, then a mission card to visit its repository.

## Personalize

- **Missions:** Up to four public repositories you own appear, excluding forks, archives and the profile repository. Eligible pins come first. Remaining slots go to the most recently pushed projects, not necessarily the newest by creation date. If four pins fill the grid, change **Customize your pins** to feature something else. A push to another repository does not trigger the profile workflow. Wait for the daily refresh or use **Actions → Refresh space profile → Run workflow**.
- **Stack:** Edit the `tools` lists in `skills` in [profile.mjs](./scripts/profile.mjs). The next refresh rebuilds [the marquee](./assets/tech-marquee.svg), [wide skills scene](./assets/skills.svg), [compact scene](./assets/skills-compact.svg) and image description from the same curated groups. The scene wraps whole badges and stacks labels above the tools on narrow screens. GitHub language detection does not change this list.
- **Planet navigation:** The intro block generates the four links. Edit the original 180px planet SVGs, not the smaller variants. The workflow creates the smaller sizes for narrow screens and GitHub's sidebar layout. Keep the links adjacent so the desktop row fits the 720px banner.
- **Language activity:** The landscape shows project counts for the twelve most frequent languages, using each project's ten largest languages by code size. The rings compare each count to the highest count, not to a proficiency rating. One project can count toward several languages, including platform scaffolding. The compact and wide layouts use the same data. Up to ten project topics appear below the scene.
- **Activity:** The snake uses GitHub's contribution calendar. Totals cover the last 31 calendar days; the longest streak covers the full date range shown. Visibility follows GitHub's contribution settings. No private repository names or email addresses are requested.
- **Contact:** Edit both the destination and image alt text for the LinkedIn and email buttons outside the generated block. The email address is visible in the repository. The workflow does not request private contact details.
- **Layout:** Edit text outside the five `<!-- ...:start -->` / `<!-- ...:end -->` blocks in [README.md](./README.md). The workflow replaces their contents. Keep the named section anchors aligned with the four planet links. The refresh builds the animated headings and both language layouts using [artwork.mjs](./scripts/artwork.mjs). GitHub controls the page background and blocks README scripts, so spacing and animation live inside the SVGs. They honor color scheme and reduced motion. Decorative images use named anchors without destinations.

## Updates and troubleshooting

The [workflow](./.github/workflows/profile.yml) runs on default-branch pushes, manually and daily at **03:23 UTC**. It uses GitHub's automatic `GITHUB_REPOSITORY_OWNER` and `GITHUB_TOKEN` and commits only changed output. Pull those updates with `git pull --ff-only` before editing locally.

- **Skipped or missing workflow:** Check visibility, owner, repository name, default branch, the `.github/workflows` path and **Settings → Actions → General**. Re-enable the schedule if GitHub disables it after inactivity.
- **Push denied:** The built-in token needs `contents: write` for this repository. Check Actions policy and branch protection with the repository administrator. Do not paste a token into the files.
- **No projects or languages:** Verify the filters above. GitHub may not report a language for empty or documentation-only projects.
- **Failed API request:** The previous published version stays in place. Check the failed step in Actions and rerun after the service or rate limit recovers.
- **Local checks:** With Node.js 24.2+ installed, run `node --test scripts\profile.test.mjs` from PowerShell. Tests use sample data, not the network. No package installation is necessary.

[GitHub's profile README requirements](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme)
