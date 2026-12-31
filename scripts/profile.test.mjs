import assert from 'node:assert/strict';
import test from 'node:test';
import { loadProfile, render } from './profile.mjs';

const template = ['intro', 'missions', 'stack', 'activity', 'connect']
  .map(key => `<!-- ${key}:start -->\nold\n<!-- ${key}:end -->`).join('\n');

function repo(name, overrides = {}) {
  return {
    name, description: null, primaryLanguage: { name: 'Ruby' },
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
    repo('recent'), repo('older', { pushedAt: null, primaryLanguage: null }),
    repo('pinned', { pushedAt: '2020-01-02T00:00:00Z' }), repo('more'), repo('last')
  ]);
  user.pinnedItems.nodes = [{ nameWithOwner: 'other/recent' }, { nameWithOwner: 'luna/pinned' }];
  const { readme, snake, languages } = render(template, user);
  assert.deepEqual([...readme.matchAll(/<summary>.*?<b>(.*?)<\/b>/g)].map(m => m[1]),
    ['pinned', 'recent', 'more', 'last']);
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
  const user = profile([repo('empty', { primaryLanguage: null, pushedAt: null })]);
  const { readme, languages } = render(template, user);
  assert.match(readme, /@luna/);
  assert.doesNotMatch(readme, /null|undefined|NaN|languages\.svg/);
  assert.equal(languages, null);
  assert.match(render(template, profile()).readme, /No public projects/);
  assert.throws(() => render('no markers', user), /intro/);
});

test('treats public text as text, never as markup or an unsafe contact URL', () => {
  const user = profile([repo('demo', { description: '</details>\n![x](bad)', primaryLanguage: { name: 'A&B' } })]);
  user.name = 'Jo <K>';
  user.bio = '<img src="x"> **oops**';
  user.websiteUrl = 'javascript:alert(1)';
  const { readme, languages } = render(template, user);
  assert.doesNotMatch(readme, /<K>|<img src="x"|!\[x\]|\*\*oops\*\*|javascript:/);
  assert.match(languages, /A&amp;B/);
  user.websiteUrl = 'https://example.org/a?x=1&y=2';
  assert.match(render(template, user).readme, /https:\/\/example.org\/a\?x=1&amp;y=2/);
});

test('surfaces distinct project topics and public HTTPS social links', () => {
  const repositoryTopics = { nodes: [{ topic: { name: 'web-components' } }] };
  const user = profile([repo('one', { repositoryTopics }), repo('two', { repositoryTopics })]);
  user.socialAccounts.nodes.push({ url: 'https://www.example.org/luna' });
  const { readme } = render(template, user);
  assert.equal(readme.match(/github\.com\/topics\/web-components/g)?.length, 1);
  assert.match(readme, /https:\/\/www.example.org\/luna">example.org/);
});

test('limits activity totals to 31 days but computes the streak across the whole calendar', () => {
  const user = profile();
  user.contributionsCollection.contributionCalendar.weeks = Array.from({ length: 5 }, (_, week) => ({
    contributionDays: Array.from({ length: 7 }, (_, weekday) => ({
      weekday, contributionCount: 1, date: new Date(Date.UTC(2025, 4, 4 + week * 7 + weekday)).toISOString().slice(0, 10)
    }))
  }));
  const { readme } = render(template, user);
  assert.match(readme, /31 contributions.*31 active days/);
  assert.match(readme, /35-day longest streak/);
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
