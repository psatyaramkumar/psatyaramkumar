import { readFile, rm, writeFile } from 'node:fs/promises';
import { contactButton, escape, galaxy, projectCard, techMarquee } from './artwork.mjs';

const skills = {
  'Agentic AI': ['LangChain', 'LangGraph', 'LangSmith'],
  'Cloud & DevOps': ['AWS', 'Azure', 'DevOps', 'Terraform', 'Docker', 'Kubernetes', 'Linux', 'Git', 'GitHub Actions'],
  'Data engineering & analytics': ['Python', 'SQL', 'MySQL', 'PySpark', 'Databricks', 'Power BI'],
  'Application development': ['C', 'Java', 'FastAPI', 'Node.js', 'React.js', 'Flutter'],
  'Enterprise platforms': ['SAP ABAP', 'ServiceNow']
};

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
  return `<a href="${url}/${encodeURIComponent(repo.name)}"><img src="./assets/mission-${index + 1}.svg" width="344" alt="${escape(alt)}" /></a>`;
}

function languagePanel(repos) {
  const counts = new Map();
  for (const { languages } of repos) {
    for (const { name } of languages.nodes) counts.set(name, (counts.get(name) || 0) + 1);
  }
  if (!counts.size) return { languages: null, stack: 'No languages reported by GitHub yet.' };
  const top = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12);
  const rows = top.map(([name, total], i) => {
    const width = Math.max(2, Math.round(222 * total / top[0][1]));
    const fit = name.length > 13 ? ' textLength="177" lengthAdjust="spacingAndGlyphs"' : '';
    return `<g transform="translate(20 ${i * 36 + 34})">
  <text${fit}>${escape(name)}</text>
  <rect x="182" y="-11" width="222" height="8" rx="4" fill="var(--track)"/>
  <rect x="182" y="-11" width="${width}" height="8" rx="4" fill="url(#fuel)"/>
  <circle class="comet" cx="182" cy="-7" r="4" fill="var(--ink)" style="--distance:${width}px;animation-delay:-${i * 370}ms"/>
  <text x="470" text-anchor="end" class="label">${total}</text>
</g>`;
  });
  const summary = top.map(([name, total]) => `${name}: ${total}`).join(', ');
  const languages = galaxy(512, rows.length * 36 + 20, `Projects by language: ${summary}`, `<style>
  .comet{opacity:0;animation:scan 4s ease-in-out infinite}
  @keyframes scan{
    0%{transform:translateX(0)}
    15%,70%{opacity:1}
    85%,100%{transform:translateX(var(--distance));opacity:0}
  }
</style>
<defs>
  <linearGradient id="fuel">
    <stop stop-color="var(--accent)"/><stop offset="1" stop-color="#9372ef"/>
  </linearGradient>
</defs>
<g font-size="19" font-weight="600">
${rows.join('\n')}
</g>`);
  return {
    languages,
    stack: `Public projects using each language, including secondary languages. Updated daily.\n\n<p align="center"><a name="languages"><img src="./assets/languages.svg" width="600" alt="${escape(summary)}" /></a></p>`
  };
}

function snakeGraph(weeks) {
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
  return galaxy(width, 136, 'Contribution snake: each square represents one day', `<style>
  .moving{display:none}
  @media(prefers-color-scheme:light){.body{stroke:#b01665}.head{stroke:#342079}}
  @media(prefers-reduced-motion:no-preference){
    .moving{display:inline;animation:travel 26s linear infinite}
    @keyframes travel{0%{stroke-dashoffset:var(--start)}95%,100%{stroke-dashoffset:calc(var(--start) - 100px)}}
    .wake{animation-name:eat}
    @keyframes eat{0%{stroke-dashoffset:100}95%,100%{stroke-dashoffset:0}}
  }
</style>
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
</g>`);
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
  const { languages, stack } = languagePanel(repos);
  const toolkit = Object.entries(skills).map(([group, tools]) => `- **${group}:** ${tools.join(' · ')}`).join('\n');
  const featured = repos.slice(0, 4);
  const topics = new Set(repos.flatMap(repo => repo.repositoryTopics.nodes.map(node => node.topic.name)));
  const topicLinks = [...topics].slice(0, 10).map(topic =>
    `<a href="https://github.com/topics/${encodeURIComponent(topic)}">${escape(topic)}</a>`
  );
  const stars = repos.reduce((sum, repo) => sum + repo.stargazerCount, 0);
  const stats = `<p align="center"><a href="${url}?tab=repositories">${count(repos.length, 'public project')}</a>${stars ? ` &middot; ${count(stars, 'star')}` : ''}${user.followers.totalCount ? ` &middot; <a href="${url}?tab=followers">${count(user.followers.totalCount, 'follower')}</a>` : ''}</p>`;
  const { weeks } = user.contributionsCollection.contributionCalendar;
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
  const sections = {
    intro: user.bio ? `<p align="center">${escape(user.bio)}</p>` : '',
    missions: repos.length
      ? `${stats}\n\n<p align="center">\n${featured.map((repo, i) => missionLink(repo, url, i)).join('\n')}\n</p>\n\n[All repositories](${url}?tab=repositories)`
      : `${stats}\n\nNo public projects to feature yet.`,
    stack: `<p align="center"><a name="toolkit"><img src="./assets/tech-marquee.svg" width="680" alt="Animated skills listed below" /></a></p>

${toolkit}

### Language activity

${stack}${topicLinks.length ? `\n\n<p>Project topics: ${topicLinks.join(' &middot; ')}</p>` : ''}`,
    activity: `**Last ${recent.length} days** &middot; ${count(total, 'contribution')} &middot; ${count(active, 'active day')}

<a name="snake"><img src="./assets/snake.svg" width="100%" alt="Contribution calendar from ${days[0].date} to ${days.at(-1).date}. Each square represents one day." /></a>

${days[0].date} to ${days.at(-1).date} &middot; ${longest ? `${longest}-day longest streak` : 'No contributions in this period'}`,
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
  return { readme, languages, marquee: techMarquee(Object.values(skills).flat()), snake: snakeGraph(weeks), cards: featured.map(projectCard) };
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
  if (output.languages) await writeFile('assets/languages.svg', output.languages);
  else await rm('assets/languages.svg', { force: true });
  await writeFile('assets/snake.svg', output.snake);
  await writeFile('README.md', output.readme);
}

if (import.meta.main) {
  await publish(await loadProfile(process.env.GITHUB_REPOSITORY_OWNER, process.env.GITHUB_TOKEN));
}
