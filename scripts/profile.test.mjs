import assert from 'node:assert/strict';
import test from 'node:test';
import { loadProfile, render } from './profile.mjs';
import { contactButton } from './artwork.mjs';

const template = ['intro', 'missions', 'stack', 'activity', 'connect']
  .map(key => `<!-- ${key}:start -->\nold\n<!-- ${key}:end -->`).join('\n');

function repo(name, overrides = {}) {
  return {
    name, description: null, languages: { nodes: [{ name: 'Ruby' }] },
    stargazerCount: 4, pushedAt: '2025-05-13T00:00:00Z', repositoryTopics: { nodes: [] },
    ...overrides
  };
}

function profile(repos = []) {
  return {
    login: 'luna', name: null, bio: null, websiteUrl: null,
    followers: { totalCount: 12 }, pinnedItems: { nodes: [] }, socialAccounts: { nodes: [] },
    repositories: { nodes: repos, pageInfo: { hasNextPage: false } },
    contributionsCollection: { contributionCalendar: {
      weeks: [{ contributionDays: [0, 2, 3, 0].map((contributionCount, weekday) => ({
        contributionCount, weekday, date: `2025-05-${11 + weekday}`
      })) }]
    } }
  };
}

test('features owned pins first, then recent projects, without forks, archives or the profile', () => {
  const user = profile([
    repo('Luna'), repo('fork', { isFork: true }), repo('archive', { isArchived: true }),
    repo('recent'), repo('older', { pushedAt: null, languages: { nodes: [] } }),
    repo('pinned', { pushedAt: '2020-01-02T00:00:00Z' }), repo('more'), repo('last')
  ]);
  user.pinnedItems.nodes = [{ nameWithOwner: 'other/recent' }, { nameWithOwner: 'luna/pinned' }];
  const { readme, snake, languages, cards } = render(template, user);
  assert.deepEqual([...readme.matchAll(/href="https:\/\/github.com\/luna\/([^"]+)"><img/g)].map(m => m[1]),
    ['pinned', 'recent', 'more', 'last']);
  assert.doesNotMatch(readme, /<details/);
  assert.match(cards[0], /pinned/);
  assert.match(cards[1], /recent/);
  assert.match(readme, /20 stars/);
  assert.match(readme, /Ruby.*4/);
  assert.match(readme, /5 contributions/);
  assert.match(readme, /2 active days/);
  assert.match(readme, /2-day/);
  assert.match(snake, /prefers-reduced-motion/);
  assert.match(languages, /Ruby/);
  assert.equal(render(readme, user).readme, readme);
});

test('keeps a new profile readable without links to missing assets or invented stats', () => {
  const user = profile([repo('empty', { languages: { nodes: [] }, pushedAt: null })]);
  const { readme, languages } = render(template, user);
  assert.match(readme, /@luna/);
  assert.doesNotMatch(readme, /null|undefined|NaN|languages\.svg/);
  assert.equal(languages, null);
  assert.match(render(template, profile()).readme, /No public projects/);
  assert.throws(() => render('no markers', user), /intro/);
});

test('treats public text as text, never as markup or an unsafe contact URL', () => {
  const user = profile([repo('demo', { description: '</details>\n![x](bad)', languages: { nodes: [{ name: 'A&B' }] } })]);
  user.name = 'Jo <K>';
  user.bio = '<img src="x"> **oops**';
  user.websiteUrl = 'javascript:alert(1)';
  const { readme, languages, cards } = render(template, user);
  assert.doesNotMatch(readme, /<K>|<img src="x"|!\[x\]|\*\*oops\*\*|javascript:/);
  assert.doesNotMatch(cards[0], /<\/details>|!\[x\]/);
  assert.match(languages, /A&amp;B/);
  user.websiteUrl = 'https://example.org/a?x=1&y=2';
  assert.match(render(template, user).readme, /https:\/\/example.org\/a\?x=1&amp;y=2/);
});

test('counts secondary languages and refreshes animated cards without losing custom copy', () => {
  const user = profile([repo('app'), repo('api')]);
  const custom = '<p>My personal introduction</p>\n' + template;
  const first = render(custom, user);
  user.repositories.nodes[0].languages.nodes.push({ name: 'Python' });
  const next = render(first.readme, user);
  assert.match(next.readme, /Ruby: 2, Python: 1/);
  assert.match(next.readme, /My personal introduction/);
  assert.notEqual(first.languages, next.languages);
  assert.match(next.cards[0], /Python/);
  for (const image of [next.languages, next.snake, ...next.cards]) {
    assert.match(image, /prefers-color-scheme/);
    assert.match(image, /prefers-reduced-motion/);
    assert.match(image, /infinite/);
  }
  assert.match(next.readme, /<a name="languages"><picture>/);
  assert.match(next.readme, /<a name="snake"><img src="\.\/assets\/snake\.svg"/);
});

test('the landscape and compact sky show the same ranked language counts and update together', () => {
  const names = ['JavaScript', 'C++', 'A&B', 'Dart', 'Rust', 'Java', 'SQL', 'Swift', 'Python', 'C'];
  const user = profile([repo('web', { languages: { nodes: names.map(name => ({ name })) } }),
    repo('app'), repo('other')]);
  const first = render(template, user);
  assert.match(first.readme, /<source media="\(max-width: \d+px\)" srcset="\.\/assets\/languages-compact\.svg"/);
  for (const scene of [first.languages, first.compactLanguages]) {
    const labels = [...scene.matchAll(/<title>([^<]+) · (\d+) projects?<\/title>/g)];
    assert.equal(labels.length, 11);
    assert.deepEqual(labels[0].slice(1), ['Ruby', '2']);
    assert.ok(labels.some(match => match[1] === 'A&amp;B'));
  }
  user.repositories.nodes = [];
  const empty = render(first.readme, user);
  assert.equal(empty.compactLanguages, null);
  assert.doesNotMatch(empty.readme, /languages-compact\.svg/);
});

test('groups the marquee skills in an accessible table, even without repository languages', () => {
  const { readme, marquee, emblems } = render(template, profile());
  assert.match(readme, /src="\.\/assets\/tech-marquee\.svg"/);
  const table = readme.match(/<table[^>]*>[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const rows = [...table.matchAll(/<th scope="row"[^>]*>(.*?)<\/th>\s*<td[^>]*>(.*?)<\/td>/g)];
  assert.equal(rows.length, 5);
  assert.match(rows[0][1], /Agentic AI/);
  assert.match(rows[0][2], /LangGraph/);
  assert.match(rows[1][2], /GitHub Actions/);
  for (const [, category] of rows) {
    const file = category.match(/src="\.\/assets\/([^"]+)"/)[1];
    assert.match(emblems[file], /prefers-reduced-motion/);
    assert.match(emblems[file], /prefers-color-scheme/);
  }
  const listed = [...table.matchAll(/<code>([^<]+)<\/code>/g)].map(match => match[1]);
  const animated = [...marquee.matchAll(/<text [^>]*>([^<]+)<\/text>/g)].map(match => match[1]);
  assert.ok(listed.includes('LangChain') && listed.includes('GitHub Actions'));
  assert.deepEqual(animated.sort(), listed.sort());
  assert.equal(new Set(listed).size, listed.length);
  assert.match(marquee, /prefers-reduced-motion/);
  assert.match(marquee, /prefers-color-scheme/);
});

test('keeps repository counts in Missions rather than the personal introduction', () => {
  const user = profile([repo('demo')]);
  user.bio = 'I build cloud data pipelines.';
  const { readme } = render(template, user);
  const [intro, missions] = readme.split('<!-- missions:start -->');
  assert.match(intro, /cloud data pipelines/);
  assert.doesNotMatch(intro, /public project|tab=repositories/);
  assert.match(missions, /1 public project/);
  assert.equal((missions.match(/\?tab=repositories/g) || []).length, 1);
});

test('surfaces distinct project topics and public HTTPS social links', () => {
  const repositoryTopics = { nodes: [{ topic: { name: 'web-components' } }] };
  const user = profile([repo('one', { repositoryTopics }), repo('two', { repositoryTopics })]);
  user.socialAccounts.nodes.push({ url: 'https://www.example.org/luna' });
  const { readme } = render(template, user);
  assert.equal(readme.match(/github\.com\/topics\/web-components/g)?.length, 1);
  assert.match(readme, /https:\/\/www.example.org\/luna">example.org/);
});

test('contact buttons have separate accessible labels and respect motion and color preferences', () => {
  for (const [label, index] of [['LinkedIn', 0], ['Email', 2]]) {
    const svg = contactButton(label, index);
    assert.ok(svg.includes(`<title>${label}</title>`));
    assert.match(svg, /prefers-reduced-motion/);
    assert.match(svg, /prefers-color-scheme/);
    assert.match(svg, /animation:signal/);
  }
});

test('limits activity totals to 31 days but computes the streak across the whole calendar', () => {
  const user = profile();
  user.contributionsCollection.contributionCalendar.weeks = Array.from({ length: 5 }, (_, week) => ({
    contributionDays: Array.from({ length: 7 }, (_, weekday) => ({
      weekday, contributionCount: 1, date: new Date(Date.UTC(2025, 4, 4 + week * 7 + weekday)).toISOString().slice(0, 10)
    }))
  }));
  const { readme, snake } = render(template, user);
  assert.match(readme, /31 contributions.*31 active days/);
  assert.match(readme, /35-day longest streak/);
  assert.match(snake, />31<\/text>\s*<text [^>]*>Contributions<\/text>/);
  assert.match(snake, />35 days<\/text>\s*<text [^>]*>Best streak<\/text>/);
  assert.match(snake, /2025-05-04.*2025-06-07/s);
});

test('follows cursors and fails rather than publishing partial API responses', async () => {
  const first = profile([repo('one')]);
  first.repositories.pageInfo = { hasNextPage: true, endCursor: 'next' };
  const user = await loadProfile('luna', 'token', async (url, options) => {
    const { variables } = JSON.parse(options.body);
    assert.equal(variables.login, 'luna');
    return Response.json({ data: { user: variables.after === 'next' ? profile([repo('two')]) : first } });
  });
  assert.deepEqual(user.repositories.nodes.map(r => r.name), ['one', 'two']);
  await assert.rejects(loadProfile('luna', 'token', async () => Response.json({ errors: [{}] })), /GraphQL/);
  await assert.rejects(loadProfile('luna', 'token', async () => new Response(null, { status: 403 })), /403/);
});
