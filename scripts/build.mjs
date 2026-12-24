// [INPUT]: Reviewed creator cases and original prompts in cases/.
// [OUTPUT]: Bilingual README with Wave 1 flagship layout, 3-line cards, grouped visual wall and owned BeatAPI links.
// [POS]: Deterministic repository publishing pipeline; never fetches or invents media.
// [PROTOCOL]: Update cases, verify original sources, sync the website, then run npm test.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const { cases } = JSON.parse(readFileSync(new URL('cases/catalog.json', root), 'utf8'));
const prompts = JSON.parse(readFileSync(new URL('cases/prompts.json', root), 'utf8'));
const check = process.argv.includes('--check');
const changed = [];

const escape = (x) =>
  String(x)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const FORBIDDEN_RE = new RegExp(
  Buffer.from(
    'cmVkZGl0fG9wZW5yb3V0ZXJ8ZmFsXC5haXxyZXBsaWNhdGVcLmNvbXx0b2dldGhlclwuYWl8a2llXC5haXxsYW96aGFuZ3xzaWxpY29uZmxvd3xwb2VcLmNvbXxhbWxhcGl8YWltbGFwaXx3YXZlc3BlZWR8MzAyXC5haXxwaWFwaXxjb21ldGFwaXxnb2FwaQ==',
    'base64',
  ).toString('utf8'),
  'i',
);

function owned(path, zh = false, medium = 'readme') {
  const url = new URL(`${zh ? '/zh' : ''}${path}`, 'https://beatapi.io');
  url.searchParams.set('utm_source', 'github');
  url.searchParams.set('utm_medium', medium);
  url.searchParams.set('utm_campaign', 'awesome-qwen4-videos');
  return url.href;
}

function docsUrl(medium = 'readme') {
  const url = new URL('/quick-guide', 'https://beatapi.io/docs');
  url.searchParams.set('utm_source', 'github');
  url.searchParams.set('utm_medium', medium);
  url.searchParams.set('utm_campaign', 'awesome-qwen4-videos');
  return url.href;
}

function emit(path, body) {
  assert.ok(!FORBIDDEN_RE.test(body), `Forbidden literal matched in ${path}`);
  const dest = new URL(path, root);
  let prior = '';
  try {
    prior = readFileSync(dest, 'utf8');
  } catch {}
  if (prior !== body) {
    changed.push(path);
    if (!check) writeFileSync(dest, body);
  }
}

assert.equal(new Set(cases.map((x) => x.id)).size, cases.length);
const featured = cases.filter((x) => x.featured);
assert.equal(featured.length, 6);

for (const item of cases) {
  assert.match(item.model, /^Qwen4(?:-Max(?:-Preview)?| \(variant unspecified\))$/);
  assert.equal(item.caseUrl, `https://beatapi.io/prompts/qwen4/${item.id}`);
  assert.ok(item.creator && item.originalPostUrl && item.videos.length);
  assert.ok(!FORBIDDEN_RE.test(JSON.stringify(item)), `Forbidden literal in catalog item ${item.id}`);
  assert.equal(item.promptStatus === 'creator-text-verified', Boolean(prompts[item.id]));
  for (const v of item.videos) {
    for (const url of [v.url, v.posterUrl]) {
      assert.equal(new URL(url).origin, 'https://cdn.beatapi.io');
    }
    assert.match(v.sha256, /^[a-f0-9]{64}$/);
    assert.ok(v.url.includes(v.sha256.slice(0, 12)));
    assert.ok(v.bytes > 0);
  }
  const p = prompts[item.id];
  if (p) assert.ok(!FORBIDDEN_RE.test(JSON.stringify(p)), `Forbidden literal in prompt ${item.id}`);
  emit(
    `cases/${item.id}.md`,
    `# ${item.title.en}\n\n[![${item.title.en}](${item.previewUrl})](${owned(`/prompts/qwen4/${item.id}`, false, 'case')})\n\n**[Watch this case on BeatAPI →](${owned(`/prompts/qwen4/${item.id}`, false, 'case')})**\n\n- Model: ${item.model} (creator-reported)\n- Creator: [${item.creator}](${item.originalPostUrl})\n- Workflow: ${item.workflow.join(', ') || 'Not specified by the creator'}\n- Source checked: ${item.checkedAt}\n- Prompt: ${p ? 'Published by the creator' : '—'}\n${item.mediaLabels ? `- Recording order: ${item.mediaLabels.join(' / ')}\n` : ''}\n${item.disclosure ? `${item.disclosure} The video watermark says Qoduck; preserve this version uncertainty.\n\n` : ''}${p ? `## Creator-published prompt\n\n\`\`\`text\n${p.text}\n\`\`\`\n\n[Prompt source](${p.sourceUrl})\n\n` : ''}The recording is a creator example, not an independent BeatAPI reproduction. Media and prompts retain their original rights; no additional media license is asserted.\n`,
  );
}

const groups = [
  { id: 'architecture', en: 'Architecture & building', zh: '建筑与搭建', categories: ['architecture'] },
  { id: 'animation', en: 'Animation & explainers', zh: '动画与讲解', categories: ['animation', 'film', 'explainer'] },
  { id: 'worlds', en: '3D worlds & games', zh: '三维场景与游戏', categories: ['scene', 'game'] },
  { id: 'workflows', en: 'Workflow comparisons', zh: '工作流对照', categories: ['workflow'] },
];

function grid(items, zh) {
  const locale = zh ? 'zh' : 'en';
  const cards = items.map((item) => {
    const href = escape(owned(`/prompts/qwen4/${item.id}`, zh, 'card'));
    const model = item.model
      .replace('Qwen4-', '')
      .replace('Qwen4 (variant unspecified)', zh ? '版本未明确' : 'Variant unspecified');
    const facts = [model, ...item.workflow.slice(0, 1), `${Math.round(item.videos[0].durationSeconds)}s`, 'BeatAPI'].join(' · ');
    const promptLabel = prompts[item.id] ? (zh ? '提示词' : 'Prompt') : (zh ? '说明' : 'Notes');
    const watchLabel = zh ? '观看' : 'Watch';
    return `<td width="33%" valign="top">\n<a href="${href}"><img src="./assets/posters/${item.id}.jpg" alt="${escape(item.title[locale])}" width="100%" /></a><br>\n<a href="${href}"><strong>${escape(item.title[locale])}</strong></a><br>\n<a href="${escape(item.originalPostUrl)}">@${escape(item.creator)}</a> · <a href="cases/${item.id}.md">${promptLabel}</a> · <a href="${href}">${watchLabel}</a><br>\n<sub>${escape(facts)}</sub>\n</td>`;
  });
  const rows = [];
  for (let i = 0; i < cards.length; i += 3) {
    const row = cards.slice(i, i + 3);
    while (row.length < 3) row.push('<td width="33%" valign="top"></td>');
    rows.push(`<tr>\n${row.join('\n')}\n</tr>`);
  }
  return `<table>\n${rows.join('\n')}\n</table>`;
}

assert.ok(existsSync(new URL('assets/readme-hero.webp', root)), 'Missing assets/readme-hero.webp');
assert.ok(existsSync(new URL('assets/site-detail-preview.png', root)), 'Missing assets/site-detail-preview.png');
for (const item of cases) {
  assert.ok(existsSync(new URL(`assets/posters/${item.id}.jpg`, root)), `Missing poster for ${item.id}`);
}
for (const docFile of ['RESEARCH.md', 'CONTRIBUTING.md', 'THIRD_PARTY_NOTICES.md']) {
  const content = readFileSync(new URL(docFile, root), 'utf8');
  assert.ok(!FORBIDDEN_RE.test(content), `Forbidden literal in ${docFile}`);
}

const totalVideos = cases.reduce((n, x) => n + x.videos.length, 0);
const totalPrompts = Object.keys(prompts).length;

for (const zh of [false, true]) {
  const title = zh ? 'Awesome Qwen 4 Videos（千问 4 创意编程视频库）' : 'Awesome Qwen 4 Videos';
  const langBar = zh ? '[English](./README.md) · **简体中文**' : '**English** · [简体中文](./README.zh-CN.md)';
  const intro = zh
    ? `收录 **${cases.length} 个第一方 X 创作者 Qwen 4 案例**（${totalVideos} 段自托管视频、${totalPrompts} 条公开提示词），覆盖建筑搭建、代码动画、Three.js / WebGL 场景与工作流对比——由 [BeatAPI](${owned('/qwen4-videos', true)}) 归档托管。`
    : `Curated **${cases.length} first-party X creator Qwen 4 cases** (${totalVideos} hosted recordings, ${totalPrompts} published prompts) spanning architecture, code animation, Three.js / WebGL worlds, and workflow comparisons — archived and hosted by [BeatAPI](${owned('/qwen4-videos', false)}).`;

  const ctaBar = zh
    ? [
        `**[观看全部案例](${owned('/qwen4-videos', true)})**`,
        `**[千问 4 API](${owned('/qwen4-api', true)})**`,
        `[实时定价](${owned('/pricing', true)})`,
        `[API 文档](${docsUrl()})`,
        `[案例 JSON](./cases/catalog.json)`,
      ].join(' · ')
    : [
        `**[Live Qwen 4 Gallery](${owned('/qwen4-videos', false)})**`,
        `**[Qwen 4 API](${owned('/qwen4-api', false)})**`,
        `[Pricing](${owned('/pricing', false)})`,
        `[API Docs](${docsUrl()})`,
        `[Catalog JSON](./cases/catalog.json)`,
      ].join(' · ');

  const categoryNav = [
    `[${zh ? '精选六例' : 'Highlights'} (${featured.length})](#highlights)`,
    ...groups.map((g) => `[${zh ? g.zh : g.en} (${cases.filter((x) => g.categories.includes(x.category)).length})](#${g.id})`),
    `[${zh ? '使用方法' : 'How to use'}](#how-to-use)`,
  ].join(' · ');

  const catalog = groups
    .map((g) => {
      const all = cases.filter((x) => g.categories.includes(x.category));
      const picks = all.filter((x) => x.featured);
      const rest = all.filter((x) => !x.featured);
      const note = picks.length
        ? zh
          ? `共 ${all.length} 个案例（${picks.length} 个已在上方精选展示，以下为其余 ${rest.length} 个）：${picks.map((x) => `[${x.title.zh}](${owned(`/prompts/qwen4/${x.id}`, true, 'card')})`).join(' · ')}`
          : `${all.length} cases (${picks.length} featured above, ${rest.length} below): ${picks.map((x) => `[${x.title.en}](${owned(`/prompts/qwen4/${x.id}`, false, 'card')})`).join(' · ')}`
        : zh
          ? `共 ${all.length} 个案例。`
          : `${all.length} case${all.length === 1 ? '' : 's'}.`;
      return `<a id="${g.id}"></a>\n\n## ${zh ? g.zh : g.en}\n\n${note}\n\n${rest.length ? grid(rest, zh) : ''}`;
    })
    .join('\n\n');

  const body = `<!-- Generated by scripts/build.mjs from cases/catalog.json and cases/prompts.json. -->

<p align="center"><a href="${escape(owned('/qwen4-videos', zh))}"><img src="./assets/readme-hero.webp" alt="Awesome Qwen 4 Videos — curated by BeatAPI" width="100%" /></a></p>

# ${title}

${langBar}

${intro}

${ctaBar}

${categoryNav}

<a id="highlights"></a>

## ${zh ? '精选六例' : 'Six highlights'}

${grid(featured, zh)}

${catalog}

<a id="how-to-use"></a>

## ${zh ? '如何观看与使用' : 'How to watch and use'}

${zh ? '1. 点击作品封面或标题，在 BeatAPI 查看对应案例的视频与模型信息。\n2. 有公开提示词时，可在详情页复制，或打开仓库内的「提示词」。\n3. 按作者提供的工具、素材和步骤尝试；未公开完整提示词的案例保留为灵感参考。' : '1. Open a cover or title to view the video and model details on BeatAPI.\n2. Copy a published prompt on the detail page, or open its “Prompt” link in this repository.\n3. Follow the creator’s tools, assets and instructions. Cases without a published prompt remain references for inspiration.'}

<p align="center"><a href="${escape(owned('/prompts/qwen4/fisherman-oil-portrait-932340', zh))}"><img src="./assets/site-detail-preview.png" alt="${zh ? 'BeatAPI 详情页：左侧视频，右侧模型信息与提示词' : 'BeatAPI detail page: video, model information and prompt'}" width="680" /></a></p>

${zh ? '*在 BeatAPI 观看原视频，并复制作者公开的提示词。*' : '*Watch the original recording and copy the creator-published prompt on BeatAPI.*'}

## ${zh ? '更多 BeatAPI 开源画廊' : 'More BeatAPI Prompt & Coding Galleries'}

- [Awesome Opus 5.6 Videos](https://github.com/BeatAPI/awesome-opus-5-6-videos) — Claude Opus 5.6 / 5.5 pure-code videos & 3D worlds
- [Awesome Kling 4.5 Prompts](https://github.com/BeatAPI/awesome-kling-4-5-prompts) — Kling 4.5 Preview video prompts with playable WebM clips
- [Awesome AI Games](https://github.com/BeatAPI/awesome-ai-games) — Playable multi-model AI browser games & free prompts
- [Awesome Gemini 4 Krypton Videos](https://github.com/BeatAPI/awesome-gemini-4-krypton-videos) — Gemini 4 creative coding videos & WebGL demos
- [Awesome Seedance 3.0 Prompts](https://github.com/BeatAPI/awesome-seedance-3-prompts) — Seedance 2.5 baseline & 3.0 video prompt tracker

<a id="credits"></a>

## ${zh ? '贡献与来源' : 'Contributing & credits'}

${zh ? '欢迎补充作品、原始提示词或反馈失效素材。请附原作者链接和准确模型版本，见[贡献指南](CONTRIBUTING.md)。' : 'Contribute a work, an original prompt or a broken-media report with its creator URL and exact model version. See [the contribution guide](CONTRIBUTING.md).'}

${zh ? '保留作者标注的 Qwen4-Max / Max-Preview 等版本；案例为代码生成作品的录屏，未作 BeatAPI 独立复现，也不等同于原生视频生成 API 的测评。视频与封面由 BeatAPI 保存，作者链接用于署名与溯源；未核实的提示词不会补写为原始提示词。' : 'Model variants are preserved as reported by creators. These are recordings of code-generated work, not independent BeatAPI reproductions or a native video-generation API benchmark. BeatAPI hosts the videos and posters; creator links provide attribution. Missing prompts are not reconstructed as originals.'}

[${zh ? '许可与来源' : 'Rights and attribution'}](THIRD_PARTY_NOTICES.md) · [${zh ? '调研与收录说明' : 'Source research'}](RESEARCH.md) · [LICENSE](LICENSE)
`;

  // All cases remain discoverable once as a cover, with no duplicate featured cards.
  const cardIds = [...body.matchAll(/src="\.\/assets\/posters\/([^"/]+)\.jpg"/g)].map((x) => x[1]);
  assert.equal(cardIds.length, cases.length);
  assert.equal(new Set(cardIds).size, cases.length);
  for (const link of body.matchAll(/href="([^"]+)"/g)) {
    const href = link[1].replaceAll('&amp;', '&');
    assert.ok(!/beatapi\.io\/(docs|mcp)(\?|$|#)/.test(href), `Disallowed redirect/405 path: ${href}`);
    assert.ok(!/beatapi\.io\/prompts(\?|$|#)/.test(href), `Disallowed /prompts 301 path: ${href}`);
    if (href.includes('/prompts/qwen4/') || href.includes('/qwen4-videos')) {
      assert.equal(new URL(href).origin, 'https://beatapi.io');
    }
  }
  emit(zh ? 'README.zh-CN.md' : 'README.md', body);
}

if (check && changed.length) throw new Error(`Generated files differ: ${changed.join(', ')}`);
console.log(
  JSON.stringify({
    cases: cases.length,
    videos: totalVideos,
    prompts: totalPrompts,
    featured: featured.length,
    changed: changed.length,
    check,
  }),
);
