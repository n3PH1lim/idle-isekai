// SVG version of the placeholder hero, used for the character creation preview.

import { CLASSES, LOOKS, type ClassId } from '../game/data';
import type { Look } from '../game/state';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

export function heroSvg(classId: ClassId, look: Look): string {
  const cls = CLASSES[classId];
  const skin = hex(LOOKS.skinTones[look.skin]);
  const hair = hex(LOOKS.hairColors[look.hair]);
  const color = hex(cls.color);
  const bw = look.body === 1 ? 18 : 14;
  const hat =
    classId === 'mage'
      ? `<polygon points="-12,-46 12,-46 2,-66" fill="${color}"/><rect x="-12" y="-48" width="24" height="3" fill="#00000055"/>`
      : '';
  const weapon =
    classId === 'warrior'
      ? `<g transform="translate(${bw / 2 + 1},-22) rotate(9)"><rect x="-1.5" y="-22" width="3" height="18" fill="#d8dde3"/><rect x="-5" y="-5" width="10" height="2.5" fill="#8a6a2a"/></g>`
      : classId === 'ranger'
        ? `<g transform="translate(${bw / 2 + 1},-22)"><path d="M -1.7 -16.5 A 14 14 0 0 1 -1.7 8.5" stroke="#8a5a2a" stroke-width="2.5" fill="none"/><line x1="-1.7" y1="-16.5" x2="-1.7" y2="8.5" stroke="#eee" stroke-width="1"/></g>`
        : `<g transform="translate(${bw / 2 + 1},-22)"><rect x="-1.5" y="-26" width="3" height="30" fill="#7a5230"/><circle cx="0" cy="-28" r="4.5" fill="#7fd0ff"/></g>`;
  return `<svg viewBox="-34 -72 68 78" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="0" cy="0" rx="13" ry="5.5" fill="#00000033"/>
    <rect x="-6" y="-15" width="5" height="15" rx="2" fill="#3a3a4a"/>
    <rect x="1" y="-15" width="5" height="15" rx="2" fill="#34343f"/>
    <rect x="${-bw / 2}" y="-33" width="${bw}" height="20" rx="5" fill="${color}"/>
    <rect x="${-bw / 2}" y="-17" width="${bw}" height="3" fill="#4a3420"/>
    <circle cx="0" cy="-42" r="9.5" fill="${hair}"/>
    <circle cx="1" cy="-40" r="8" fill="${skin}"/>
    <ellipse cx="0" cy="-47" rx="9" ry="4.5" fill="${hair}"/>
    <circle cx="4" cy="-40" r="1.3" fill="#222"/><circle cx="7.5" cy="-40" r="1.3" fill="#222"/>
    ${hat}${weapon}
  </svg>`;
}
