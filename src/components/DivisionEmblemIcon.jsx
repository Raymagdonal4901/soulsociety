import React from 'react';
import divisionOneEmblem from '../assets/images/division_one_emblem_1796719897131.jpg';
import divisionTwoEmblem from '../assets/images/division_two_emblem_1796721465323.jpg';
import divisionThreeEmblem from '../assets/images/division_three_emblem_1796721466678.jpg';
import divisionFourEmblem from '../assets/images/division_four_emblem_1796721466281.jpg';
import divisionFiveEmblem from '../assets/images/division_five_emblem_1796721465409.jpg';
import divisionSixEmblem from '../assets/images/division_six_emblem_1796721467529.jpg';
import divisionSevenEmblem from '../assets/images/division_seven_emblem_1796721466818.jpg';
import divisionEightEmblem from '../assets/images/division_eight_emblem_1796721509002.jpg';
import divisionNineEmblem from '../assets/images/division_nine_emblem_1796721510873.jpg';
import divisionTenEmblem from '../assets/images/division_ten_emblem_1796721512357.jpg';
import divisionElevenEmblem from '../assets/images/division_eleven_emblem_1796721514587.jpg';
import divisionTwelveEmblem from '../assets/images/division_twelve_emblem_1796721514106.jpg';
import divisionThirteenEmblem from '../assets/images/division_thirteen_emblem_1796721515183.jpg';

const DIVISION_EMBLEMS = {
  1: {
    src: divisionOneEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 1',
    frameCls: 'border-amber-400/75 shadow-[0_0_12px_rgba(245,158,11,0.45)]',
  },
  2: {
    src: divisionTwoEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 2',
    frameCls: 'border-cyan-400/75 shadow-[0_0_12px_rgba(34,211,238,0.4)]',
  },
  3: {
    src: divisionThreeEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 3',
    frameCls: 'border-rose-500/75 shadow-[0_0_12px_rgba(244,63,94,0.4)]',
  },
  4: {
    src: divisionFourEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 4',
    frameCls: 'border-emerald-400/75 shadow-[0_0_12px_rgba(16,185,129,0.4)]',
  },
  5: {
    src: divisionFiveEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 5',
    frameCls: 'border-blue-400/75 shadow-[0_0_12px_rgba(59,130,246,0.45)]',
  },
  6: {
    src: divisionSixEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 6',
    frameCls: 'border-amber-400/75 shadow-[0_0_12px_rgba(168,85,247,0.4)]',
  },
  7: {
    src: divisionSevenEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 7',
    frameCls: 'border-amber-500/75 shadow-[0_0_12px_rgba(245,158,11,0.4)]',
  },
  8: {
    src: divisionEightEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 8',
    frameCls: 'border-yellow-400/75 shadow-[0_0_12px_rgba(250,204,21,0.45)]',
  },
  9: {
    src: divisionNineEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 9',
    frameCls: 'border-red-500/75 shadow-[0_0_12px_rgba(239,68,68,0.45)]',
  },
  10: {
    src: divisionTenEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 10',
    frameCls: 'border-teal-400/75 shadow-[0_0_12px_rgba(20,184,166,0.45)]',
  },
  11: {
    src: divisionElevenEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 11',
    frameCls: 'border-red-700/80 shadow-[0_0_12px_rgba(185,28,28,0.5)]',
  },
  12: {
    src: divisionTwelveEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 12',
    frameCls: 'border-orange-500/75 shadow-[0_0_12px_rgba(249,115,22,0.45)]',
  },
  13: {
    src: divisionThirteenEmblem,
    alt: 'ตราสัญลักษณ์หน่วยที่ 13',
    frameCls: 'border-sky-400/75 shadow-[0_0_12px_rgba(56,189,248,0.45)]',
  },
};

export function DivisionEmblemIcon({ divisionId, className = 'w-6 h-6' }) {
  const id = Number(divisionId);
  const emblem = DIVISION_EMBLEMS[id] || DIVISION_EMBLEMS[1];

  return (
    <img
      src={emblem.src}
      alt={emblem.alt}
      referrerPolicy="no-referrer"
      className={`${className} object-cover rounded-lg border ${emblem.frameCls}`}
    />
  );
}
