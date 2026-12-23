/**
 * B914: share picture, variant A (approved by the owner on 22.12.2026): the page
 * heading on the left, one product card on the right. Colours, sizes and the mark
 * come from the approved mockup.
 */
import { readFileSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
export const WIDTH = 1200;
export const HEIGHT = 630;

const RANGES = {
  cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
  latin: 'U+0000-00FF,U+0152-0153,U+2000-206F,U+20AC,U+2212',
  'latin-ext': 'U+20BD',
};

function fontFaces() {
  return [400, 500, 600, 700]
    .flatMap((weight) =>
      Object.entries(RANGES).map(([subset, range]) => {
        const file = new URL(
          `node_modules/@fontsource/onest/files/onest-${subset}-${weight}-normal.woff2`,
          ROOT,
        );
        const data = readFileSync(file).toString('base64');
        return `@font-face{font-family:Onest;font-weight:${weight};unicode-range:${range};src:url(data:font/woff2;base64,${data})}`;
      }),
    )
    .join('');
}

function icon(name) {
  const file = new URL(`node_modules/@phosphor-icons/react/dist/defs/${name}.es.js`, ROOT);
  const source = readFileSync(file, 'utf8');
  const path = /d: "([^"]+)"/u.exec(source.slice(source.indexOf('"bold"')))?.[1];
  if (!path) throw new Error(`No bold path in the ${name} icon`);
  return `<svg class="i ${name}" viewBox="0 0 256 256"><path d="${path}"/></svg>`;
}

const mark = readFileSync(new URL('public/favicon.svg', ROOT), 'utf8')
  .replace(/<title>.*?<\/title>/su, '')
  .replace(/ role="img"[^>]*?>/u, '>');

const CSS = `${fontFaces()}
:root{--bg:oklch(98.4% .004 250);--sf:oklch(99.6% .002 250);--ink:oklch(20% .02 260);--soft:oklch(42% .02 260);--line:oklch(30% .02 255/.1);--line2:oklch(30% .02 255/.18);--blue:oklch(50% .19 256);--ok:oklch(48% .12 155);--warn:oklch(50% .12 65);--sh:0 1px 2px oklch(20% .02 260/.04),0 12px 32px -16px oklch(20% .02 260/.16)}
*{box-sizing:border-box;margin:0}body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden}
.p{width:${WIDTH}px;height:${HEIGHT}px;position:relative;overflow:hidden;background:var(--bg);color:var(--ink);font-family:Onest;-webkit-font-smoothing:antialiased}
.logo{display:flex;align-items:center;gap:12px;font-weight:700;font-size:36px;letter-spacing:-.03em;line-height:1}.logo svg{width:46px;height:46px}.logo b{color:var(--blue)}
h1{font-weight:600;letter-spacing:-.035em;line-height:1.05}.sub{margin-top:22px;font-size:29px;line-height:1.35;color:var(--soft);text-wrap:balance}h1 span{display:block;text-wrap:balance}h1 .s{color:var(--blue)}
.card{background:var(--sf);border:1px solid var(--line2);border-radius:24px;box-shadow:var(--sh);position:absolute;left:640px;right:60px;top:56px;bottom:56px}
.i{width:32px;height:32px;fill:var(--blue);flex:none}.WarningCircle{fill:var(--warn)}
.num{font-variant-numeric:tabular-nums;font-weight:700;color:var(--ok);white-space:nowrap}
.l{position:absolute;left:64px;top:56px;bottom:56px;width:540px;display:flex;flex-direction:column;justify-content:space-between}
.fit{padding:32px 34px;display:flex;flex-direction:column}.fit h2{text-wrap:balance;font-size:33px;font-weight:600;letter-spacing:-.02em;line-height:1.15}.meta{font-size:24px;color:var(--soft);margin-top:6px}
.fit .big{font-size:136px;line-height:1;letter-spacing:-.05em;margin-top:16px}.fit .big small{font-size:68px;letter-spacing:0;margin-left:.12em}.fit .big.sum small{margin-left:.25em}
.fit .cov{font-size:25px;font-weight:600;margin-top:8px;line-height:1.25;text-wrap:balance}
.fit ul{list-style:none;padding:20px 0 0;margin-top:auto;border-top:1px solid var(--line);display:grid;gap:14px}.fit li{display:flex;gap:12px;align-items:center;font-size:25px;line-height:1.15}
.list{left:548px;display:flex;flex-direction:column}.list.narrow{left:640px}.row{flex:1;display:flex;align-items:center;justify-content:space-between;padding:0 30px;gap:18px}.row+.row{border-top:1px solid var(--line)}.row h2{font-size:32px;font-weight:600;letter-spacing:-.015em;line-height:1.15;text-wrap:balance}.row .num{font-size:56px;letter-spacing:-.03em}.row .num.word{font-size:36px}
.row.head~.row .num{font-variant-numeric:normal}
.row.head{flex:none;padding:24px 30px 20px}.row.head .meta{margin-top:4px}`;

/** Keeps prepositions and articles off the line end. */
const glue = (text) => text.replace(/(?<=^|[ \u00a0])(\p{L}{1,3}) /gu, '$1\u00a0');

const CARDS = {
  /** One vacancy, resume or salary: a large figure and three facts under it. */
  fit: (card) =>
    `<div class="card fit"><h2>${glue(card.title)}</h2><div class="meta">${card.meta}</div><div class="num big${card.size ? ' sum' : ''}"${card.size ? ` style="font-size:${card.size}px"` : ''}>${card.figure}<small${card.size ? ` style="font-size:${card.size / 2}px"` : ''}>${card.unit ?? ''}</small></div><div class="cov">${card.summary}</div><ul>${card.facts
      .map(([text, ok]) => `<li>${icon(ok ? 'CheckCircle' : 'WarningCircle')}${text}</li>`)
      .join('')}</ul></div>`,
  /** Rows of names with a figure on the right. */
  list: (card) =>
    `<div class="card list${card.narrow ? ' narrow' : ''}">${card.head ? `<div class="row head"><div><h2>${card.head[0]}</h2><div class="meta">${card.head[1]}</div></div></div>` : ''}${card.rows
      .map(
        ([title, meta, figure]) =>
          `<div class="row"><div><h2>${title}</h2>${meta ? `<div class="meta">${meta}</div>` : ''}</div>${figure ? `<div class="num${/\d/u.test(figure) ? '' : ' word'}">${figure}</div>` : ''}</div>`,
      )
      .join('')}</div>`,
};

export function pictureHtml({ lang, heading, caption, size, card }) {
  const [plain, accent] = heading;
  const lines = `<span>${glue(plain)}</span>${accent ? `<span class="s">${glue(accent)}</span>` : ''}`;
  const width = card.kind === 'list' && !card.narrow ? ' style="width:460px"' : '';
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${CSS}</style><div class="p"><div class="l"${width}><div class="logo">${mark}<div>open<b>qareer</b></div></div><div><h1 style="font-size:${size}px">${lines}</h1>${caption ? `<p class="sub">${glue(caption)}</p>` : ''}</div></div>${CARDS[card.kind](card)}</div></html>`;
}
