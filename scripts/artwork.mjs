export function escape(value) {
  return value.replace(/\s+/g, ' ').trim().replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
    .replaceAll('*', '&#42;').replaceAll('[', '&#91;');
}

const colors = ['#73ecff', '#ceb0ff', '#ff9bc9', '#ffda87'];
const daylight = ['#00647d', '#5833ab', '#a81c60', '#8a4900'];

export function galaxy(width, height, title, body, index = 0, gutter = 0) {
  const w = width + 2 * gutter;
  const h = height + 2 * gutter;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-gutter} ${-gutter} ${w} ${h}" width="${w}" height="${h}">
<title>${escape(title)}</title>
<style>
  svg{--sky:#0b1030;--ink:#f6f8ff;--muted:#c6cfef;--accent:${colors[index]};--track:#283158;--fog:#794fed}
  @media(prefers-color-scheme:light){
    svg{--sky:#f1f5ff;--ink:#111c46;--muted:#36456e;--accent:${daylight[index]};--track:#cdd8f1;--fog:#997bff}
  }
  text{font-family:'Segoe UI',Arial,sans-serif;fill:var(--ink)}
  .label{font-family:monospace;letter-spacing:1px;fill:var(--accent);font-weight:bold}
  .muted{fill:var(--muted)}
  .stars{animation:shimmer 4s ease-in-out infinite alternate}
  .nebula{animation:drift 12s ease-in-out infinite alternate}
  @keyframes shimmer{from{opacity:.28}to{opacity:.8}}
  @keyframes drift{to{transform:translate(-12%,8%)}}
  @media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<defs>
  <radialGradient id="cloud">
    <stop stop-color="var(--fog)" stop-opacity=".27"/>
    <stop offset="1" stop-color="var(--fog)" stop-opacity="0"/>
  </radialGradient>
  <pattern id="stars" width="131" height="79" patternUnits="userSpaceOnUse">
    <g fill="var(--accent)">
      <circle cx="12" cy="11" r=".8"/><circle cx="52" cy="67" r=".9"/>
      <circle cx="70" cy="34" r=".6"/><circle cx="113" cy="22" r="1"/>
      <path d="M98 51l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>
    </g>
  </pattern>
  <clipPath id="frame"><rect width="${width}" height="${height}" rx="16"/></clipPath>
</defs>
<g clip-path="url(#frame)">
  <rect width="100%" height="100%" fill="var(--sky)"/>
  <ellipse class="nebula" cx="87%" cy="33%" rx="57%" ry="90%" fill="url(#cloud)"/>
  <rect class="stars" width="100%" height="100%" fill="url(#stars)"/>
  ${body}
</g>
<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="16" fill="none" stroke="var(--accent)" opacity=".28"/>
</svg>\n`;
}

function lettering(title, x, y, size) {
  return `<g font-size="${size}" font-weight="700" text-anchor="middle">
    ${[...title].map((char, i) => char === ' ' ? '' :
      `<text class="glyph" x="${x + i * size * .75}" y="${y}" style="animation-delay:${i * 85}ms">${escape(char)}</text>`).join('\n    ')}
  </g>`;
}

const typeMotion = `.glyph{font-family:monospace;animation:lift 7s ease-in-out infinite}
  @keyframes lift{0%,14%,100%{transform:translateY(0)}7%{transform:translateY(-3px);fill:var(--accent)}}`;

export function sectionHeading(title, index) {
  const left = 240 - (title.length - 1) * 12;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="64" viewBox="0 0 480 64">
<title>${escape(title)}</title>
<style>
  svg{--accent:${colors[index]};--ink:#ebeeff}
  @media(prefers-color-scheme:light){svg{--accent:${daylight[index]};--ink:#192453}}
  text{fill:var(--ink)}
  ${typeMotion}
  .light{animation:glide 7s ease-in-out infinite}
  @keyframes glide{from{transform:translateX(-150px);opacity:0}50%,to{transform:translateX(0);opacity:1}}
  @media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<defs>
  <linearGradient id="rule"><stop stop-color="var(--accent)" stop-opacity="0"/><stop offset="1" stop-color="var(--accent)"/></linearGradient>
  <g id="wing">
    <rect x="0" y="38" width="${left - 40}" height="1.5" fill="url(#rule)"/>
    <g transform="translate(${left - 40} 39)">
      <path class="light" d="M0-10 2-2 10 0 2 2 0 10-2 2-10 0-2-2Z" fill="var(--accent)"/>
    </g>
  </g>
</defs>
<use href="#wing"/><use href="#wing" transform="translate(480 0) scale(-1 1)"/>
${lettering(title.toUpperCase(), left, 49, 32)}
</svg>\n`;
}

export function languageScene(entries, compact = false) {
  const width = compact ? 384 : 720;
  const columns = compact ? 2 : 4;
  const cell = (width - 24) / columns;
  const rows = Math.ceil(entries.length / columns);
  const items = entries.map(([name, count], i) => {
    const row = Math.floor(i / columns);
    const inRow = Math.min(columns, entries.length - row * columns);
    const x = width / 2 + (i % columns - inRow / 2) * cell + 32;
    const fit = name.length > 11 ? ' textLength="108" lengthAdjust="spacingAndGlyphs"' : '';
    return `<g transform="translate(${x} ${190 + row * 58})">
    <title>${escape(name)} · ${count} project${count === 1 ? '' : 's'}</title>
    <circle r="20" stroke="var(--track)" stroke-width="3" fill="var(--sky)"/>
    <circle class="orbit" r="20" fill="none" stroke="var(--tone${i % 4})" stroke-width="3" stroke-linecap="round" transform="rotate(-90)" pathLength="100" stroke-dasharray="${100 * count / entries[0][1]} 100" style="animation-delay:${i * 70}ms"/>
    <text text-anchor="middle" font-size="16" font-weight="700" y="6">${count}</text>
    <text x="30" y="6" font-size="17" font-weight="600"${fit}>${escape(name)}</text>
  </g>`;
  });
  return galaxy(width, 170 + rows * 58, 'Language activity · Public projects per language', `<style>
  svg{${colors.map((c, i) => `--tone${i}:${c}`).join(';')}}
  @media(prefers-color-scheme:light){svg{${daylight.map((c, i) => `--tone${i}:${c}`).join(';')}}}
  ${typeMotion}
  .moon{animation:rise 12s ease-in-out infinite alternate}
  .orbit{animation:focus 1.2s ease-out backwards}
  .meteor{animation:fly 9s linear infinite;opacity:0}
  .ridge{animation:parallax 18s ease-in-out infinite alternate}
  @keyframes rise{to{transform:translateY(-10px)}}
  @keyframes focus{from{stroke-dasharray:0 100}}
  @keyframes fly{5%{opacity:1}24%,100%{transform:translate(-230px,98px);opacity:0}}
  @keyframes parallax{to{transform:translateX(-38px)}}
</style>
<defs>
  <linearGradient id="dusk" x2="0" y2="1">
    <stop stop-color="#100e37"/><stop offset=".45" stop-color="#393182"/><stop offset=".8" stop-color="#b564ad"/><stop offset="1" stop-color="#ffbf8c"/>
  </linearGradient>
  <radialGradient id="lunar" cx=".25" cy=".2" r=".84">
    <stop stop-color="#ffefb8"/><stop offset=".56" stop-color="#ff9e96"/><stop offset="1" stop-color="#762a92"/>
  </radialGradient>
  <linearGradient id="tail"><stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
</defs>
<rect width="100%" height="148" fill="url(#dusk)"/>
<rect class="stars" width="100%" height="144" fill="url(#stars)" style="--accent:white"/>
<path class="meteor" d="M${width - 84} 1l84-36" stroke="url(#tail)" stroke-width="2"/>
<g transform="translate(${width - (compact ? 68 : 138)} 70) scale(${compact ? .72 : 1})">
  <g class="moon">
    <circle r="58" fill="#ffbbca" opacity=".1"/>
    <circle r="44" fill="url(#lunar)"/>
    <g transform="rotate(-18)" stroke="#ffe6ce" fill="none">
      <path d="M-44-10C-186 26 186 26 44-10" stroke-width="4"/>
      <path d="M-70-5C-164 30 164 30 70-5"/>
    </g>
  </g>
</g>
<g transform="scale(${width / 720} 1)">
  <path class="ridge" fill="#694889" d="M0 116 74 93 136 117 230 94 265 109 376 78 448 119 520 99 611 121 699 79 770 106V150H0Z"/>
  <path fill="#332960" d="M0 102 90 127 160 110 219 123 296 102 343 117 388 106 480 135 563 112 620 123 720 92V151H0Z"/>
  <path fill="#141838" d="M0 117 107 142 190 128 268 138 370 124 437 132 530 141 644 121 720 111V156H0Z"/>
</g>
<g transform="translate(${width - 57} 124)" fill="#141838">
  <path d="M-19 9V-4a19 19 0 0 1 38 0V9Z"/>
  <path d="M-14-13l-16-11" stroke="#141838" stroke-width="7"/>
  <path d="M-35-21l7-9" stroke="#141838" stroke-width="4"/>
  <path d="M-15-5H15" stroke="#ffa583" stroke-width="2" stroke-dasharray="3 4"/>
</g>
<g style="--ink:white;--accent:#8af3ff">
  ${lettering('LANGUAGES', 36, 61, 28)}
  <text x="26" y="88" font-size="16">Public projects per language</text>
</g>
${items.join('\n')}`);
}

const symbols = {
  agent: '<path d="M0-9 9 6H-9ZM0-9V1L9 6M0 1-9 6"/><g fill="currentColor"><circle cy="-9" r="2"/><circle cx="9" cy="6" r="2"/><circle cx="-9" cy="6" r="2"/></g>',
  cloud: '<path d="M-6 6a5 5 0 0 1-1-10 7 7 0 0 1 13 0 5 5 0 0 1 0 10Z"/>',
  data: '<ellipse cy="-7" rx="8" ry="3"/><path d="M-8-7V7a8 3 0 0 0 16 0V-7M-8 0a8 3 0 0 0 16 0"/>',
  code: '<path d="m-6-5-5 5 5 5M6-5l5 5-5 5M2-8-2 8"/>',
  platform: '<path d="M0-10 11-4 0 2-11-4ZM-11 1 0 7 11 1M-11 6 0 12 11 6"/>'
};

function skillEmblem(icon, index) {
  return `<g transform="scale(.84)">
<circle r="18" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-opacity=".45"/>
<g transform="rotate(${index % 2 ? 24 : -24})">
  <ellipse rx="34" ry="20" fill="none" stroke="currentColor" stroke-dasharray="2 4" opacity=".7"/>
  <g transform="scale(1 .588)">
    <g class="satellite" style="animation-duration:${7 + index}s"><ellipse cx="34" rx="3.5" ry="5" fill="currentColor"/></g>
  </g>
</g>
<path class="stars" d="M-29-20l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="currentColor"/>
<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  ${symbols[icon]}
</g>
</g>`;
}

function skillBadges(tools, available) {
  const widths = tools.map(tool => 20 + tool.length * 10);
  const gap = 8;
  const total = widths.reduce((sum, width) => sum + width + gap, 0);
  const rows = Math.max(1, Math.ceil(total / (available + gap)));
  const perRow = Math.ceil(tools.length / rows);
  let x = 0;
  let y = 0;
  let inRow = 0;
  const badges = tools.map((tool, i) => {
    const natural = widths[i];
    const width = Math.min(natural, available);
    if (inRow === perRow || x + width > available) {
      x = 0;
      y += 38;
      inRow = 0;
    }
    const fit = natural > available ? ` textLength="${width - 20}" lengthAdjust="spacingAndGlyphs"` : '';
    const badge = `<g transform="translate(${x} ${y})">
      <rect width="${width}" height="30" rx="9" fill="var(--sky)" fill-opacity=".85" stroke="currentColor" stroke-opacity=".4"/>
      <text x="${width / 2}" y="20" text-anchor="middle"${fit}>${escape(tool)}</text>
    </g>`;
    x += width + gap;
    inRow++;
    return badge;
  });
  return { badges: badges.join('\n'), height: y + 30 };
}

export function skillScene(groups, compact = false) {
  const width = compact ? 384 : 720;
  const start = compact ? 18 : 264;
  let bottom = 6;
  const rows = groups.map(({ area, icon, tools }, i) => {
    const { badges, height } = skillBadges(tools, width - start - 18);
    const rowHeight = compact ? height + 76 : Math.max(78, height + 32);
    const center = compact ? 30 : rowHeight / 2;
    const row = `<g transform="translate(0 ${bottom})" class="tone${i % colors.length}">
    ${i ? `<path d="M18 0H${width - 18}" stroke="currentColor" opacity=".23"/>` : ''}
    <g transform="translate(44 ${center})">${skillEmblem(icon, i)}</g>
    <text class="area" x="82" y="${center + 6}">${escape(area)}</text>
    <g class="badges" transform="translate(${start} ${compact ? 58 : center - height / 2})">${badges}</g>
  </g>`;
    bottom += rowHeight;
    return row;
  });
  return galaxy(width, bottom + 82, 'Technology stack', `<style>
  ${colors.map((c, i) => `.tone${i}{color:${c}}`).join('')}
  @media(prefers-color-scheme:light){${daylight.map((c, i) => `.tone${i}{color:${c}}`).join('')}}
  .area{font-size:17px;font-weight:700;fill:currentColor}
  .badges text{font:600 16px monospace}
  .satellite{animation:orbit linear infinite}
  .probe{animation:float 8s ease-in-out infinite alternate}
  @keyframes orbit{to{transform:rotate(360deg)}}
  @keyframes float{to{transform:translate(14px,-8px)}}
</style>
<defs>
  <linearGradient id="limb" x2="0" y2="1">
    <stop stop-color="#c3fbff"/><stop offset=".08" stop-color="#37bfff"/>
    <stop offset=".35" stop-color="#474ac2"/><stop offset="1" stop-color="#11143b"/>
  </linearGradient>
  <radialGradient id="dawn">
    <stop stop-color="#fffbe3"/><stop offset=".15" stop-color="#ffbc91"/>
    <stop offset=".5" stop-color="#ee76c7" stop-opacity=".44"/><stop offset="1" stop-color="#985fff" stop-opacity="0"/>
  </radialGradient>
  <g id="panel" stroke="#94e5ff" stroke-width=".8">
    <rect width="28" height="14" rx="1" fill="#4354ad"/>
    <path d="M7 0v14M14 0v14M21 0v14M0 7h28" opacity=".7"/>
  </g>
</defs>
${rows.join('\n')}
<g transform="translate(0 ${bottom})">
  <g transform="scale(${width / 720} 1)">
    <path d="M-8 79Q340-35 728 59" fill="none" stroke="#6cbfff" stroke-width="14" opacity=".15"/>
    <path d="M-8 79Q340-35 728 59V88H-8Z" fill="url(#limb)" stroke="#baf9ff" stroke-width="2"/>
    <path d="M-8 85Q340-29 728 65M72 79Q356-9 684 68" fill="none" stroke="#99dbff" stroke-dasharray="2 5 34 8" opacity=".55"/>
    <ellipse class="stars" cx="468" cy="20" rx="168" ry="54" fill="url(#dawn)"/>
    <path d="M350 20h236" stroke="#fff7db" opacity=".72"/>
  </g>
  <g transform="translate(${width * .19} 22) rotate(-14)">
    <g class="probe">
      <path d="M-20 0h40M0-8v-10" stroke="#9eaacd" stroke-width="3"/>
      <use href="#panel" x="-42" y="-7"/><use href="#panel" x="14" y="-7"/>
      <rect x="-9" y="-10" width="18" height="20" rx="4" fill="#ffe2a4" stroke="#ad663d"/>
      <path d="M-8-19q8 12 16 0Z" fill="#b3d6ff" stroke="#6481bb"/>
      <circle class="stars" r="3" fill="#fd637f"/>
    </g>
  </g>
</g>`, 1);
}

export function techMarquee(skills) {
  const split = Math.ceil(skills.length / 2);
  const tracks = [skills.slice(0, split), skills.slice(split)].map((items, row) => {
    let span = 0;
    const badges = items.map((skill, i) => {
      const x = span;
      const width = 42 + skill.length * 11;
      span += width + 10;
      return `<g transform="translate(${x} 0)">
      <rect width="${width}" height="36" rx="18" fill="var(--sky)" stroke="var(--accent)" stroke-opacity=".55"/>
      <circle cx="16" cy="18" r="4" fill="${colors[i % colors.length]}"/>
      <text x="28" y="24">${escape(skill)}</text>
    </g>`;
    });
    return `<g transform="translate(10 ${row * 46 + 11})">
  <g class="scroll" style="--shift:-${span}px;animation-duration:${span / 46}s;animation-direction:${row ? 'reverse' : 'normal'}">
    <g id="track-${row}">${badges.join('\n')}</g>
    <use href="#track-${row}" x="${span}"/>
  </g>
</g>`;
  });
  return galaxy(520, 104, 'Technology toolkit', `<style>
  .scroll{animation:scroll linear infinite}
  .scroll text{font:600 17px monospace}
  @keyframes scroll{to{transform:translateX(var(--shift))}}
</style>
${tracks.join('\n')}`);
}

function compact(text, limit) {
  return escape(text.length > limit ? text.slice(0, limit - 1) + '…' : text);
}

export function projectCard(repo, index) {
  const tools = repo.languages.nodes.slice(0, 3).map(item => item.name).join(' · ');
  const subtitle = tools || repo.description || 'Public repository';
  const status = repo.pushedAt ? `Pushed ${repo.pushedAt.slice(0, 10)}` : '';
  return galaxy(344, 164, [repo.name, repo.description, tools].filter(Boolean).join(' · '), `<style>
    .satellite{animation:orbit ${7 + index}s linear infinite;transform-origin:294px 47px}
    @keyframes orbit{to{transform:rotate(360deg)}}
  </style>
  <defs>
    <radialGradient id="world" cx=".28" cy=".22" r=".8">
      <stop stop-color="#ffffff"/><stop offset=".43" stop-color="${colors[index]}"/><stop offset="1" stop-color="${daylight[index]}"/>
    </radialGradient>
  </defs>
  <circle cx="294" cy="47" r="32" stroke="var(--accent)" stroke-dasharray="2 5" fill="none" opacity=".72"/>
  <circle class="satellite" cx="326" cy="47" r="3.5" fill="var(--accent)"/>
  <circle cx="294" cy="47" r="20" fill="url(#world)"/>
  <path d="M272 45c-28 19 68 12 44-4" transform="rotate(${index * 13 - 25} 294 47)" fill="none" stroke="var(--accent)" stroke-width="2"/>
  <text x="20" y="29" class="label" font-size="12">MISSION 0${index + 1}${repo.stargazerCount ? `  /  ${repo.stargazerCount} &#9733;` : ''}</text>
  <text x="19" y="65" font-size="${repo.name.length > 16 ? 19 : 23}" font-weight="700">${compact(repo.name, 20)}</text>
  <text x="20" y="93" class="muted" font-size="14">${compact(subtitle, 36)}</text>
  <path d="M20 111H324" stroke="var(--accent)" opacity=".28"/>
  <text x="20" y="141" class="label" font-size="13">VIEW CODE &#8599;</text>
  <text x="324" y="141" class="muted" font-size="13" text-anchor="end">${status}</text>`, index, 6);
}

export function contactButton(label, index) {
  const icon = label === 'Email'
    ? '<rect x="20" y="24" width="24" height="17" rx="3"/><path d="M21 25l11 9 11-9"/>'
    : '<circle cx="32" cy="27" r="5"/><path d="M22 42c0-11 20-11 20 0"/>';
  return galaxy(214, 64, label, `<style>
    .ring{transform-origin:32px 32px;animation:signal 3s ease-out infinite}
    @keyframes signal{from{transform:scale(.75)}to{transform:scale(1.25);opacity:0}}
  </style>
  <g fill="none" stroke="var(--accent)" stroke-width="2">
    <circle class="ring" cx="32" cy="32" r="21" stroke-width="1"/>
    ${icon}
  </g>
  <text x="68" y="39" font-weight="700" font-size="20">${label}</text>
  <path d="M178 39l14-14m-12 0h12v12" stroke="var(--accent)" stroke-width="2" fill="none"/>`, index, 6);
}
