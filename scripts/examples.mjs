import { writeFile } from 'node:fs/promises';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as icons from '@ba/unit-icons';

const amber = '#ffbd84';
const blue = '#8bd6ff';
const mint = '#8ce6d2';

function sample(name, size, cx, cy, color, square = false, variant = 'solid') {
  return renderToStaticMarkup(h(icons[name], {
    size,
    variant,
    color,
    x: cx - size / 2,
    y: cy - size / (square ? 2 : 4),
  }));
}

function sheet(file, width, height, body, background = '#101c29') {
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, Microsoft YaHei, sans-serif" text-anchor="middle">`,
    `<rect width="${width}" height="${height}" rx="12" fill="${background}"/>`,
    ...body,
    '</svg>',
    '',
  ];
  return writeFile(new URL(`../docs/${file}.svg`, import.meta.url), svg.join('\n'));
}

function row(items, width, y, labelY, size, color, square = false) {
  const spacing = (width - 24) / items.length;
  return items.flatMap(([name, label], i) => {
    const x = 12 + spacing * (i + 0.5);
    return [
      sample(name, size, x, y, color, square),
      `<text x="${x}" y="${labelY}" fill="#eef4fa" font-size="18" font-weight="600">${label}</text>`,
    ];
  });
}

const subjects = [
  ['RuSu57Icon', 'Su-57'], ['UsM1A2Icon', 'M1A2'], ['RuKa52Icon', 'Ka-52'],
  ['WeaponInfM4A1Icon', 'M4A1'], ['UiAbilityRadarIcon', 'Radar', true],
];
const variants = icons.iconVariants.map((variant, index) => ({
  variant,
  label: variant[0].toUpperCase() + variant.slice(1),
  color: [amber, blue, mint][index],
}));

await sheet('styles', 880, 342, [
  '<path d="M22 53H858M22 145H858M22 237H858M130 20V322" stroke="#2c3e50"/>',
  ...subjects.map(([, label], col) =>
    `<text x="${204 + col * 147}" y="35" fill="#e7eef8" font-size="16" font-weight="600">${label}</text>`),
  ...variants.flatMap(({ variant, label, color }, i) => {
    const y = 99 + i * 92;
    return [
      `<text x="72" y="${y + 6}" fill="${color}" font-size="18" font-weight="600">${label}</text>`,
      ...subjects.map(([name, , square], j) =>
        sample(name, square ? 58 : 116, 204 + j * 147, y, color, square, variant)),
    ];
  }),
]);

await sheet('styles-mobile', 360, 354, [
  '<path d="M10 44H350M10 104H350M10 164H350M10 224H350M10 284H350M63 12V342" stroke="#2c3e50"/>',
  ...variants.map(({ label, color }, i) =>
    `<text x="${112 + i * 96}" y="29" fill="${color}" font-size="14" font-weight="600">${label}</text>`),
  ...subjects.flatMap(([name, label, square], i) => {
    const y = 74 + i * 60;
    return [
      `<text x="32" y="${y + 5}" fill="#e7eef8" font-size="13" font-weight="600">${label}</text>`,
      ...variants.map(({ variant, color }, j) =>
        sample(name, square ? 38 : 76, 112 + j * 96, y, color, square, variant)),
    ];
  }),
]);

await sheet('units', 880, 324, [
  '<path d="M24 162H856M226 20V304M440 20V304M654 20V304" stroke="#2c3e50"/>',
  ...row([
    ['RuSu57Icon', 'Su-57'], ['RuKa52Icon', 'Ka-52'],
    ['RuT90MIcon', 'T-90M'], ['RuS400Icon', 'S-400'],
  ], 880, 70, 135, 166, amber),
  ...row([
    ['UsF22Icon', 'F-22'], ['UsAh64ApacheIcon', 'AH-64'],
    ['UsM1A2Icon', 'M1A2'], ['UsPatriotPac2Icon', 'Patriot PAC-2'],
  ], 880, 224, 289, 166, blue),
]);

await sheet('units-2.1', 684, 316, [
  '<path d="M24 158H660M232 18V298M452 18V298" stroke="#2c3e50"/>',
  ...row([
    ['Dlc4CrrcIcon', 'CRRC'], ['UsOfficerEstIcon', 'EST Officer'],
    ['UsTomahawkStrikeIcon', 'Tomahawk Strike'],
  ], 684, 68, 131, 178, blue),
  ...row([
    ['Dlc3BarsAntiMaterialIcon', 'BARS'], ['UsOfficerUsmcIcon', 'USMC Officer'],
    ['Dlc3ChaborzSpg9Icon', 'Chaborz SPG-9'],
  ], 684, 222, 285, 178, amber),
]);

await sheet('equipment', 780, 432, [
  '<path d="M24 112H756M24 216H756M24 320H756M264 16V416M516 16V416M138 20V96M390 20V96M642 20V96M138 336V412M390 336V412M642 336V412" stroke="#2c3e50"/>',
  ...row([
    ['UiAbilityRadarIcon', '雷达'], ['UiFuelIcon', '燃料'], ['UiOpticsIcon', '双筒镜'],
    ['ChromeAccuracyIcon', '准星'], ['ChromeDamageIcon', '伤害'], ['ChromePenetrationIcon', '穿透'],
  ], 780, 45, 93, 46, mint, true),
  ...row([
    ['AmmoAim9MIcon', 'AIM-9M'], ['Ammo40MmGrenadeIcon', '40 mm'], ['AmmoJavelinIcon', 'Javelin'],
  ], 780, 150, 198, 142, amber),
  ...row([
    ['WeaponInfM4A1Icon', 'M4A1'], ['WeaponInfAk74MIcon', 'AK-74M'], ['WeaponGau8AvengerIcon', 'GAU-8'],
  ], 780, 255, 303, 142, blue),
  ...row([
    ['FlagUsaIcon', '美国'], ['FlagRusIcon', '俄罗斯'], ['FlagMixedIcon', '混合'],
    ['FlagBlankIcon', '默认'], ['FlagRandomIcon', '随机'], ['FlagRusWavingIcon', '飘旗'],
  ], 780, 359, 409, 76),
]);

await sheet('sizes', 336, 88, [
  ...[[32, 34], [48, 101], [56, 174], [96, 267]].flatMap(([size, x]) => [
    sample('RuSu57Icon', size, x, 33, size === 32 ? 'royalblue' : '#19324a'),
    `<text x="${x}" y="76" font-size="13" fill="#334155">${size} × ${size / 2}</text>`,
  ]),
], '#f1f5f9');

await sheet('details', 568, 170, [
  '<path d="M288 18V152" stroke="#31485f"/>',
  ...[[32, 48], [48, 132], [72, 228], [236, 428]].flatMap(([size, x]) => [
    sample('UsRangersM240Icon', size, x, 76, '#e6f5ff'),
    `<text x="${x}" y="153" font-size="14" fill="#b9d8f0">${size} × ${size / 2}</text>`,
  ]),
]);
