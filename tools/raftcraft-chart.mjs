// Rebuilds the commits-per-week chart and its data table in raftcraft/index.html.
import fs from 'node:fs';
const page = process.argv[2];
const weeks = [
  ['18 May', 1, 0, 0, 0], ['25 May', 10, 0, 0, 0], ['1 Jun', 18, 0, 0, 0], ['8 Jun', 4, 0, 0, 1],
  ['15 Jun', 2, 0, 0, 1], ['22 Jun', 2, 0, 0, 0], ['29 Jun', 23, 0, 0, 1], ['6 Jul', 9, 2, 0, 8],
  ['13 Jul', 0, 1, 0, 0], ['20 Jul', 0, 0, 0, 0], ['27 Jul', 0, 0, 0, 0], ['3 Aug', 0, 6, 0, 1],
  ['10 Aug', 9, 5, 2, 8], ['17 Aug', 0, 2, 15, 2], ['24 Aug', 1, 13, 3, 2], ['31 Aug', 3, 44, 0, 0],
  ['7 Sep', 6, 12, 1, 11], ['14 Sep', 0, 15, 9, 5], ['21 Sep', 0, 0, 4, 0], ['28 Sep', 0, 4, 10, 10],
  ['5 Oct', 4, 6, 4, 13], ['12 Oct', 0, 2, 1, 24], ['19 Oct', 0, 1, 1, 3], ['26 Oct', 0, 9, 4, 1],
  // from 30 October: classified commit by commit
  ['2 Nov', 0, 8, 1, 3], ['9 Nov', 3, 2, 1, 11], ['16 Nov', 3, 5, 2, 8], ['23 Nov', 0, 4, 8, 2],
  ['30 Nov', 0, 2, 1, 0], ['7 Dec', 0, 1, 1, 13], ['14 Dec', 0, 1, 6, 11],
];
const N = weeks.length, X0 = 30, X1 = 714, YB = 236, YT = 38, UNIT = (YB - YT) / 50;
const slot = (X1 - X0) / N, BW = 14, pad = (slot - BW) / 2;
const r1 = v => String(Math.round(v * 10) / 10);
const names = ['build', 'multiplayer', 'saves/stats', 'tools'];
let s = '';
s += `<line class="viz__grid viz__base" x1="${X0}" x2="${X1}" y1="${YB}" y2="${YB}"/><text class="viz__tick" x="24" y="${r1(YB + 3.5)}" text-anchor="end">0</text>`;
for (let v = 10; v <= 50; v += 10) { const y = YB - v * UNIT; s += `<line class="viz__grid" x1="${X0}" x2="${X1}" y1="${r1(y)}" y2="${r1(y)}"/><text class="viz__tick" x="24" y="${r1(y + 3.5)}" text-anchor="end">${v}</text>`; }
const idx = label => weeks.findIndex(w => w[0] === label);
const cx = i => X0 + slot * (i + 0.5);
// summer break band
const b0 = idx('20 Jul');
s += `<rect class="viz__band" x="${r1(X0 + slot * b0)}" y="${YT}" width="${r1(slot * 2)}" height="${YB - YT}"/><text class="viz__note" x="${r1(X0 + slot * (b0 + 1))}" y="137" text-anchor="middle">break</text>`;
const markers = [
  ['29 Jun', 'Team switches build system', 8, 'start'],
  ['14 Sep', 'My build code archived', 22, 'end'],
  ['26 Oct', 'Runs stop travelling', 36, 'end'],
  ['7 Dec', 'Released on Steam', 8, 'end'],
];
for (const [w, text, y, anchor] of markers) {
  const x = cx(idx(w));
  s += `<line class="viz__marker" x1="${r1(x)}" x2="${r1(x)}" y1="${y}" y2="${YB}"/><text class="viz__note" x="${r1(anchor === 'start' ? x + 6 : x - 6)}" y="${y + 10}" text-anchor="${anchor}">${text}</text>`;
}
weeks.forEach((w, i) => {
  const x = X0 + slot * i + pad, vals = w.slice(1), total = vals.reduce((a, b) => a + b, 0);
  const top = vals.map((v, k) => v > 0 ? k : -1).filter(k => k >= 0).pop();
  let acc = 0;
  vals.forEach((v, k) => {
    if (!v) return;
    const yb = YB - acc * UNIT, yt = YB - (acc + v) * UNIT; acc += v;
    if (k === top) {
      const h = yb - yt, r = Math.min(4, h / 2);
      s += `<path class="viz__s${k + 1}" d="M${r1(x)} ${r1(yb)}V${r1(yt + r)}Q${r1(x)} ${r1(yt)} ${r1(x + r)} ${r1(yt)}H${r1(x + BW - r)}Q${r1(x + BW)} ${r1(yt)} ${r1(x + BW)} ${r1(yt + r)}V${r1(yb)}Z"/>`;
    } else {
      s += `<rect class="viz__s${k + 1}" x="${r1(x)}" y="${r1(yt + 2)}" width="${BW}" height="${r1(yb - yt - 2)}"/>`;
    }
  });
  const parts = vals.map((v, k) => v ? `${v} ${names[k]}` : null).filter(Boolean).join(', ');
  const title = total ? `Week of ${w[0]}: ${total} ${total === 1 ? 'commit' : 'commits'} (${parts})` : `Week of ${w[0]}: no commits`;
  s += `<rect class="viz__hit" x="${r1(X0 + slot * i)}" y="${YT}" width="${r1(slot)}" height="${YB - YT}"><title>${title}</title></rect>`;
});
for (const [label, w] of [['May', '18 May'], ['Jun', '1 Jun'], ['Jul', '6 Jul'], ['Aug', '3 Aug'], ['Sep', '7 Sep'], ['Oct', '5 Oct'], ['Nov', '2 Nov'], ['Dec', '7 Dec']])
  s += `<text class="viz__tick" x="${r1(X0 + slot * idx(w) + 2)}" y="254">${label}</text>`;
const sums = [1, 2, 3, 4].map(k => weeks.reduce((a, w) => a + w[k], 0));
const total = sums.reduce((a, b) => a + b, 0);
const aria = `Stacked bar chart of my ${total} non-merge commits per week from May to December 2026, by system area. Build systems dominate May to July; multiplayer and saves take over from August; tools and performance work peaks in mid October; late October is the in-place run flow; November is netcode and achievements; December is localization and release.`;
const svg = `<svg class="viz__svg" viewBox="0 0 720 262" role="img" aria-label="${aria}">${s}</svg>`;
let html = fs.readFileSync(page, 'utf8');
const nl = html.includes('\r\n') ? '\r\n' : '\n';
const a = html.indexOf('<svg class="viz__svg" viewBox="0 0 720 262"'), b = html.indexOf('</svg>', a) + 6;
if (a < 0) throw new Error('chart not found');
html = html.slice(0, a) + svg + html.slice(b);
const t0 = html.indexOf('<tbody>', a), t1 = html.indexOf('</tbody>', t0);
const ind = '                ';
const rows = weeks.map(w => `${ind}<tr><td>${w[0]}</td><td>${w[1]}</td><td>${w[2]}</td><td>${w[3]}</td><td>${w[4]}</td></tr>`).join(nl);
html = html.slice(0, t0) + '<tbody>' + nl + rows + nl + ind + html.slice(t1);
const labels = ['Build &amp; spawn systems', 'Multiplayer &amp; run flow', 'Saves, stats &amp; unlocks', 'Tools, performance &amp; shipping'];
labels.forEach((l, k) => {
  const re = new RegExp(`(${l} <span class="viz__count">)\\d+(</span>)`);
  if (!re.test(html)) throw new Error('legend ' + l);
  html = html.replace(re, `$1${sums[k]}$2`);
});
fs.writeFileSync(page, html);
console.log('weeks', N, 'sums', sums.join('/'), 'total', total, 'newline', JSON.stringify(nl));
