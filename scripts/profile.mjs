import { readFile, rm, writeFile } from 'node:fs/promises';

const query = `query Profile($login: String!, $after: String, $first: Boolean!) {
  user(login: $login) {
    ... on User @include(if: $first) {
      login name bio websiteUrl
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
        primaryLanguage { name }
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

function escape(value) {
  return value.replace(/\s+/g, ' ').trim().replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
    .replaceAll('*', '&#42;').replaceAll('[', '&#91;');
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

function mission(repo, url, index) {
  const href = `${url}/${encodeURIComponent(repo.name)}`;
  const language = repo.primaryLanguage ? ` &middot; ${escape(repo.primaryLanguage.name)}` : '';
  const pushed = repo.pushedAt ? ` &middot; Last push: ${repo.pushedAt.slice(0, 10)}` : '';
  return `<details${index === 0 ? ' open' : ''}>
<summary>0${index + 1} &nbsp; <b>${escape(repo.name)}</b>${language}</summary>

${repo.description ? `<p>${escape(repo.description)}</p>\n\n` : ''}<p><a href="${href}">Browse code</a> &middot; ${count(repo.stargazerCount, 'star')}${pushed}</p>

</details>`;
}

function languagePanel(repos) {
  const counts = new Map();
  for (const { primaryLanguage } of repos) {
    if (primaryLanguage) counts.set(primaryLanguage.name, (counts.get(primaryLanguage.name) || 0) + 1);
  }
  if (!counts.size) return { languages: null, stack: 'No primary languages reported by GitHub yet.' };
  const top = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6);
  const palette = ['#70faff', '#bda7ff', '#ff96d9', '#ffde97', '#7af0c0', '#83afff'];
  const rows = top.map(([name, total], i) => {
    const width = Math.max(2, Math.round(220 * total / top[0][1]));
    const fit = name.length > 13 ? ' textLength="177" lengthAdjust="spacingAndGlyphs"' : '';
    return `<g transform="translate(20 ${i * 42 + 32})">
  <text${fit}>${escape(name)}</text>
  <rect x="192" y="-13" width="220" height="10" rx="5" fill="#222950"/>
  <rect class="bar" x="192" y="-13" width="${width}" height="10" rx="5" fill="${palette[i]}" style="animation-delay:${i * 120}ms"/>
  <text x="470" text-anchor="end">${total}</text>
</g>`;
  });
  const summary = top.map(([name, total]) => `${escape(name)}: ${total}`).join(', ');
  const height = rows.length * 42 + 12;
  const languages = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 ${height}" width="512" height="${height}">
<title>Projects by primary language: ${summary}</title>
<style>
  @media(prefers-reduced-motion:no-preference){
    .bar{transform-box:fill-box;transform-origin:left;animation:fill 1.2s ease-out backwards}
    @keyframes fill{from{transform:scaleX(0)}}
  }
</style>
<rect width="100%" height="100%" rx="14" fill="#0c1030"/>
<g font-family="monospace" font-size="21" fill="#edf4ff">
${rows.join('\n')}
</g>
</svg>\n`;
  return {
    languages,
    stack: `Top primary languages by public project count.\n\n<img src="./assets/languages.svg" width="512" alt="${summary}" />`
  };
}

function snakeGraph(weeks) {
  const width = weeks.length * 16 + 24;
  const cells = weeks.flatMap(({ contributionDays }, column) => contributionDays.map(day => {
    const n = day.contributionCount;
    const color = n === 0 ? '#21284b' : n < 3 ? '#5653ad' : n < 6 ? '#9484ff' : n < 10 ? '#5ebfff' : '#70faff';
    return `<rect x="${column * 16 + 14}" y="${day.weekday * 16 + 14}" width="12" height="12" rx="4" fill="${color}"/>`;
  }));
  // Traverse alternate rows in opposite directions, sharing one path for the snake and its wake.
  let path = 'M20 20';
  for (let row = 0; row < 7; row++) {
    path += `H${row % 2 ? 20 : width - 20}`;
    if (row < 6) path += 'v16';
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 136" width="${width}" height="136">
<title>Contribution snake: brighter stars mean more contributions</title>
<style>
  .moving{display:none}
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
<rect width="100%" height="100%" rx="14" fill="#0c1030"/>
<g mask="url(#trail)">
${cells.join('\n')}
</g>
<g stroke-linecap="round" stroke-linejoin="round">
  <use href="#route" class="moving" style="--start:2px" stroke="#ff88cb" stroke-width="9" stroke-dasharray="2 110"/>
  <use href="#route" class="moving" style="--start:0.05px" stroke="#fff5d9" stroke-width="12" stroke-dasharray="0.05 110"/>
</g>
</svg>\n`;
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
  const topics = new Set(repos.flatMap(repo => repo.repositoryTopics.nodes.map(node => node.topic.name)));
  const topicLinks = [...topics].slice(0, 10).map(topic =>
    `<a href="https://github.com/topics/${encodeURIComponent(topic)}">${escape(topic)}</a>`
  );
  const stars = repos.reduce((sum, repo) => sum + repo.stargazerCount, 0);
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
    intro: `<h1 align="center">Hi, I'm ${escape(user.name || user.login)}</h1>
${user.bio ? `<p align="center">${escape(user.bio)}</p>\n` : ''}<p align="center"><a href="${url}?tab=repositories">${count(repos.length, 'public project')}</a> &middot; ${count(stars, 'star')} &middot; <a href="${url}?tab=followers">${count(user.followers.totalCount, 'follower')}</a></p>`,
    missions: repos.length
      ? repos.slice(0, 4).map((repo, i) => mission(repo, url, i)).join('\n\n') + `\n\n[All repositories](${url}?tab=repositories)`
      : 'No public projects to feature yet.',
    stack: topicLinks.length ? `${stack}\n\n<p>Project topics: ${topicLinks.join(' &middot; ')}</p>` : stack,
    activity: `**Last ${recent.length} days** &middot; ${count(total, 'contribution')} &middot; ${count(active, 'active day')}

<img src="./assets/snake.svg" width="100%" alt="Contribution calendar from ${days[0].date} to ${days.at(-1).date}. Brighter cells mean more contributions." />

${days[0].date} to ${days.at(-1).date} &middot; ${longest ? `${longest}-day longest streak` : 'No contributions in this period'}`,
    connect: `<p>${contacts(user, url)}</p>`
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
  return { readme, languages, snake: snakeGraph(weeks) };
}

if (import.meta.main) {
  const user = await loadProfile(process.env.GITHUB_REPOSITORY_OWNER, process.env.GITHUB_TOKEN);
  const output = render(await readFile('README.md', 'utf8'), user);
  if (output.languages) await writeFile('assets/languages.svg', output.languages);
  else await rm('assets/languages.svg', { force: true });
  await writeFile('assets/snake.svg', output.snake);
  await writeFile('README.md', output.readme);
}
