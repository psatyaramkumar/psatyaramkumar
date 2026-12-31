import { readFile, rm, writeFile } from 'node:fs/promises';
import { contactButton, escape, galaxy, languageScene, projectCard, sectionHeading, skillScene, techMarquee } from './artwork.mjs';

const headings = ['Missions', 'Stack', 'Activity', 'Connect'];

const skills = [
  { area: 'Agentic AI', icon: 'agent', tools: ['LangChain', 'LangGraph', 'LangSmith'] },
  { area: 'Cloud & DevOps', icon: 'cloud', tools: ['AWS', 'Azure', 'DevOps', 'Terraform', 'Docker', 'Kubernetes', 'Linux', 'Git', 'GitHub Actions'] },
  { area: 'Data & analytics', icon: 'data', tools: ['Python', 'SQL', 'MySQL', 'PySpark', 'Databricks', 'Power BI'] },
  { area: 'Apps & APIs', icon: 'code', tools: ['C', 'Java', 'FastAPI', 'Node.js', 'React.js', 'Flutter'] },
  { area: 'Enterprise platforms', icon: 'platform', tools: ['SAP ABAP', 'ServiceNow'] }
];

// GitHub's profile sidebar appears at 768px, reducing the available README width.
const planetSizes = [
  { suffix: 'compact', width: 110, media: '(max-width: 363px)' },
  { suffix: 'medium', width: 132, media: '(max-width: 459px), (min-width: 632px) and (max-width: 767.5px), (min-width: 916px) and (max-width: 1169px)' }
];

function navigation() {
  const links = headings.map(title => {
    const name = title.toLowerCase();
    const sources = planetSizes.map(({ suffix, media }) =>
      `<source media="${media}" srcset="./assets/${name}-${suffix}.svg" />`);
    return `<a href="#${name}"><picture>${sources.join('')}<img src="./assets/${name}.svg" alt="${title}" /></picture></a>`;
  });
  return `<p align="center">${links.join('')}</p>`;
}

function scenePicture(name, alt) {
  return `<p align="center"><a name="${name}"><picture>
  <source media="(max-width: 959px)" srcset="./assets/${name}-compact.svg" />
  <img src="./assets/${name}.svg" alt="${escape(alt)}" />
</picture></a></p>`;
}

const query = `query Profile($login: String!, $after: String, $first: Boolean!) {
  user(login: $login) {
    ... on User @include(if: $first) {
      login bio websiteUrl
      followers { totalCount }
      socialAccounts(first: 4) { nodes { url } }
      pinnedItems(first: 6, types: [REPOSITORY]) { nodes { ... on Repository { nameWithOwner } } }
      contributionsCollection {
        contributionCalendar { weeks { contributionDays { contributionCount weekday date } } }
      }
    }
    repositories(first: 100, after: $after, privacy: PUBLIC, ownerAffiliations: [OWNER]) {
      pageInfo { hasNextPage endCursor }
      nodes {
        name description isFork isArchived pushedAt stargazerCount
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) { nodes { name } }
        repositoryTopics(first: 6) { nodes { topic { name } } }
      }
    }
  }
}`;

export async function loadProfile(login, token, request = fetch) {
  if (!login || !token) throw new Error('Set GITHUB_REPOSITORY_OWNER and GITHUB_TOKEN.');
  let profile;
  let after = null;
  do {
    const response = await request('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables: { login, after, first: !profile } }),
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);
    const { data, errors } = await response.json();
    if (errors?.length || !data?.user) {
      throw new Error(`GitHub GraphQL: ${errors?.[0]?.message || 'No user data returned'}`);
    }
    const { nodes, pageInfo } = data.user.repositories;
    if (!profile) profile = data.user;
    else profile.repositories.nodes.push(...nodes);
    if (!pageInfo.hasNextPage) break;
    if (!pageInfo.endCursor || pageInfo.endCursor === after) throw new Error('Invalid GitHub page cursor');
    after = pageInfo.endCursor;
  } while (after);
  return profile;
}

function count(n, unit) {
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
}

function contacts(user, url) {
  const links = new Set([url, user.websiteUrl, ...user.socialAccounts.nodes.map(item => item.url)]);
  return [...links].flatMap(value => {
    if (!URL.canParse(value)) return [];
    const link = new URL(value);
    if (link.protocol !== 'https:' || link.username || link.password) return [];
    const label = value === url ? `@${user.login}` : link.hostname.replace(/^www\./, '');
    return `<a href="${escape(link.href)}">${escape(label)}</a>`;
  }).join(' &nbsp; / &nbsp; ');
}

function missionLink(repo, url, index) {
  const alt = [repo.name, repo.description, repo.languages.nodes[0]?.name].filter(Boolean).join(' - ');
  return `<a href="${url}/${encodeURIComponent(repo.name)}"><img src="./assets/mission-${index + 1}.svg" width="356" alt="${escape(alt)}" /></a>`;
}

function languagePanel(repos) {
  const counts = new Map();
  for (const { languages } of repos) {
    for (const { name } of languages.nodes) counts.set(name, (counts.get(name) || 0) + 1);
  }
  if (!counts.size) return { languages: null, compactLanguages: null, stack: '<p align="center">No languages reported by GitHub yet.</p>' };
  const top = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12);
  const summary = top.map(([name, total]) => `${name}: ${total}`).join(', ');
  return {
    languages: languageScene(top),
    compactLanguages: languageScene(top, true),
    stack: scenePicture('languages', `Public projects per language: ${summary}`)
  };
}

function activityPanel(weeks) {
  const days = weeks.flatMap(week => week.contributionDays);
  if (!days.length) throw new Error('GitHub returned an empty calendar');
  let streak = 0;
  let longest = 0;
  for (const day of days) {
    streak = day.contributionCount ? streak + 1 : 0;
    longest = Math.max(longest, streak);
  }
  const recent = days.slice(-31);
  const total = recent.reduce((sum, day) => sum + day.contributionCount, 0);
  const active = recent.filter(day => day.contributionCount > 0).length;
  const period = `Last ${recent.length} days`;
  const start = days[0].date;
  const end = days.at(-1).date;
  const summary = `${period}: ${count(total, 'contribution')}, ${count(active, 'active day')}. ${start} to ${end}: ${longest}-day longest streak.`;
  const metrics = [
    [total, 'Contributions', period],
    [active, 'Active days', period],
    [count(longest, 'day'), 'Best streak', 'Full calendar']
  ].map(([value, label, range], i) => `<g transform="translate(${96 + i * 176} 0)">
    <text class="label" font-size="30" y="41">${value}</text>
    <text font-size="18" font-weight="600" y="66">${label}</text>
    <text class="muted" font-size="15" y="87">${range}</text>
  </g>`);
  const width = weeks.length * 16 + 24;
  const cells = weeks.flatMap(({ contributionDays }, column) => contributionDays.map(day => {
    const n = day.contributionCount;
    const color = n === 0 ? 'var(--track)' : n < 3 ? '#7563d6' : n < 6 ? '#ad75f2' : n < 10 ? '#238fe3' : 'var(--accent)';
    return `<rect x="${column * 16 + 14}" y="${day.weekday * 16 + 14}" width="12" height="12" rx="4" fill="${color}"/>`;
  }));
  // Traverse alternate rows in opposite directions, sharing one path for the snake and its wake.
  let path = 'M20 20';
  for (let row = 0; row < 7; row++) {
    path += `H${row % 2 ? 20 : width - 20}`;
    if (row < 6) path += 'v16';
  }
  const snake = galaxy(544, 224, summary, `<style>
  .moving{display:none}
  @media(prefers-color-scheme:light){.body{stroke:#b01665}.head{stroke:#342079}}
  @media(prefers-reduced-motion:no-preference){
    .moving{display:inline;animation:travel 26s linear infinite}
    @keyframes travel{0%{stroke-dashoffset:var(--start)}95%,100%{stroke-dashoffset:calc(var(--start) - 100px)}}
    .wake{animation-name:eat}
    @keyframes eat{0%{stroke-dashoffset:100}95%,100%{stroke-dashoffset:0}}
  }
</style>
<path d="M184 24v60M360 24v60M124 200h296" stroke="var(--accent)" stroke-dasharray="2 5" opacity=".46"/>
<g text-anchor="middle">${metrics.join('\n')}</g>
<svg x="12" y="100" width="520" height="82" viewBox="0 0 ${width} 136">
<defs>
  <path id="route" d="${path}" pathLength="100" fill="none"/>
  <mask id="trail">
    <rect width="100%" height="100%" fill="white"/>
    <use href="#route" class="moving wake" stroke="#505050" stroke-width="15" stroke-dasharray="100 100"/>
  </mask>
</defs>
<g mask="url(#trail)">
${cells.join('\n')}
</g>
<g stroke-linecap="round" stroke-linejoin="round">
  <use href="#route" class="moving body" style="--start:2px" stroke="#ff88cb" stroke-width="9" stroke-dasharray="2 110"/>
  <use href="#route" class="moving head" style="--start:0.05px" stroke="#fff5d9" stroke-width="12" stroke-dasharray="0.05 110"/>
</g>
</svg>
<text class="muted" font-size="16" x="20" y="206">${start}</text>
<text class="muted" font-size="16" x="524" y="206" text-anchor="end">${end}</text>`);
  return { snake, summary };
}

export function render(template, user) {
  const url = `https://github.com/${user.login}`;
  const pins = user.pinnedItems.nodes.map(pin => pin.nameWithOwner);
  const rank = repo => {
    const index = pins.indexOf(`${user.login}/${repo.name}`);
    return index < 0 ? pins.length : index;
  };
  const repos = user.repositories.nodes.filter(repo =>
    !repo.isFork && !repo.isArchived && repo.name.toLowerCase() !== user.login.toLowerCase()
  ).sort((a, b) => rank(a) - rank(b) || (b.pushedAt || '').localeCompare(a.pushedAt || ''));
  const { languages, compactLanguages, stack } = languagePanel(repos);
  const skillSummary = skills.map(({ area, tools }) => `${area}: ${tools.join(', ')}`).join('; ');
  const featured = repos.slice(0, 4);
  const topics = new Set(repos.flatMap(repo => repo.repositoryTopics.nodes.map(node => node.topic.name)));
  const topicLinks = [...topics].slice(0, 10).map(topic =>
    `<a href="https://github.com/topics/${encodeURIComponent(topic)}">${escape(topic)}</a>`
  );
  const stars = repos.reduce((sum, repo) => sum + repo.stargazerCount, 0);
  const stats = [
    `<a href="${url}?tab=repositories">Explore all ${count(repos.length, 'public project')} &#8599;</a>`,
    stars && count(stars, 'star'),
    user.followers.totalCount && `<a href="${url}?tab=followers">${count(user.followers.totalCount, 'follower')}</a>`
  ].filter(Boolean).join(' &nbsp; &middot; &nbsp; ');
  const { snake, summary } = activityPanel(user.contributionsCollection.contributionCalendar.weeks);
  const sections = {
    intro: user.bio ? `<p align="center">${escape(user.bio)}</p>\n\n${navigation()}` : navigation(),
    missions: repos.length
      ? `<p align="center">\n${featured.map((repo, i) => missionLink(repo, url, i)).join('\n')}\n</p>\n\n<p align="center">${stats}</p>`
      : '<p align="center">No public projects to feature yet.</p>',
    stack: `<p align="center"><a name="toolkit"><img src="./assets/tech-marquee.svg" width="720" alt="Animated overview of the skills below" /></a></p>

${scenePicture('skills', skillSummary)}

${stack}${topicLinks.length ? `\n\n<p align="center">Topics &nbsp; ${topicLinks.join(' &middot; ')}</p>` : ''}`,
    activity: `<p align="center"><a name="snake"><img src="./assets/snake.svg" width="720" alt="${summary}" /></a></p>`,
    connect: `<p align="center">${contacts(user, url)}</p>`
  };
  let readme = template;
  for (const [key, value] of Object.entries(sections)) {
    const start = `<!-- ${key}:start -->`;
    const end = `<!-- ${key}:end -->`;
    const from = readme.indexOf(start);
    const to = readme.indexOf(end);
    if (from < 0 || to < from) throw new Error(`Missing or invalid README markers: ${key}`);
    readme = `${readme.slice(0, from + start.length)}\n${value}\n${readme.slice(to)}`;
  }
  return {
    readme, languages, compactLanguages, toolkit: skillScene(skills), compactToolkit: skillScene(skills, true),
    marquee: techMarquee(skills.flatMap(group => group.tools)),
    snake, cards: featured.map(projectCard)
  };
}

export async function publish(user) {
  const output = render(await readFile('README.md', 'utf8'), user);
  for (let i = 0; i < 4; i++) {
    const path = `assets/mission-${i + 1}.svg`;
    if (output.cards[i]) await writeFile(path, output.cards[i]);
    else await rm(path, { force: true });
  }
  await writeFile('assets/linkedin.svg', contactButton('LinkedIn', 0));
  await writeFile('assets/email.svg', contactButton('Email', 2));
  await writeFile('assets/tech-marquee.svg', output.marquee);
  await writeFile('assets/skills.svg', output.toolkit);
  await writeFile('assets/skills-compact.svg', output.compactToolkit);
  for (const [index, title] of headings.entries()) {
    const name = title.toLowerCase();
    await writeFile(`assets/heading-${name}.svg`, sectionHeading(title, index));
    const planet = await readFile(`assets/${name}.svg`, 'utf8');
    for (const { suffix, width } of planetSizes) {
      const resized = planet.replace('width="180"', `width="${width}"`);
      if (resized === planet) throw new Error(`Expected a 180px navigation planet: ${name}`);
      await writeFile(`assets/${name}-${suffix}.svg`, resized);
    }
  }
  for (const [name, svg] of [['languages', output.languages], ['languages-compact', output.compactLanguages]]) {
    if (svg) await writeFile(`assets/${name}.svg`, svg);
    else await rm(`assets/${name}.svg`, { force: true });
  }
  await writeFile('assets/snake.svg', output.snake);
  await writeFile('README.md', output.readme);
}

if (import.meta.main) {
  await publish(await loadProfile(process.env.GITHUB_REPOSITORY_OWNER, process.env.GITHUB_TOKEN));
}
