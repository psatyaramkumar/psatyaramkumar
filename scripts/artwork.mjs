export function escape(value) {
  return value.replace(/\s+/g, ' ').trim().replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
    .replaceAll('*', '&#42;').replaceAll('[', '&#91;');
}

const colors = ['#73ecff', '#ceb0ff', '#ff9bc9', '#ffda87'];
const daylight = ['#00647d', '#5833ab', '#a81c60', '#8a4900'];

export function galaxy(width, height, title, body, index = 0) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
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
  <clipPath id="frame"><rect width="100%" height="100%" rx="16"/></clipPath>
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
  <text x="324" y="141" class="muted" font-size="13" text-anchor="end">${status}</text>`, index);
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
  <path d="M178 39l14-14m-12 0h12v12" stroke="var(--accent)" stroke-width="2" fill="none"/>`, index);
}
