import credits from './photo-credits.json';

declare global {
  interface Window {
    kohimaMedia?: (path: string) => string | undefined;
  }
}

export const asset = (path: string) => window.kohimaMedia?.(path) ?? `${import.meta.env.BASE_URL}media/${path}`;

export const DIVE = 9;
export const RETURN = 43.28;
export const FINALE = 48.78;
export const RESET = 55.18;
export const END = 60.68;

export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(v, hi));
export function ease(from: number, to: number, t: number) {
  const k = clamp((t - from) / (to - from));
  return k * k * (3 - 2 * k);
}

export const chapters = [
  {
    numeral: 'I', title: 'The Land', theme: 'Discovery', place: 'Dzükou Valley',
    thumbnail: 'valley', start: DIVE, end: 21.79,
    photo: 'valley', paragraphs: [
      'Dzükou Valley sits along the Nagaland–Manipur border. Its rounded ridges guide the eye down to streams that wind across the valley floor.',
      'The view changes on foot. From forest paths to open slopes, the trail makes room for details that disappear from a distance.',
    ],
    lines: ['The world looks different from here.', 'Beyond every ridge, another world unfolds.', 'Take the longer way.', 'But the hills are only the beginning.'],
    shots: [['city', 76], ['mist', 38], ['valley', 72], ['valley-trail', 65], ['floral', 56]],
  },
  {
    numeral: 'II', title: 'The People', theme: 'Connection', place: 'Living Culture',
    thumbnail: 'rengma', start: 21.79, end: 33.38,
    photo: 'rengma', paragraphs: [
      'In Khonoma, homes and paths follow the fold of the hillside. In Kohima, market stalls are part of the everyday life of the city.',
      'Kisama Heritage Village hosts the Hornbill Festival. The photograph shows Rengma participants at the 2024 festival. The chapter also visits backstrap weavers in Dhansiripar, near Dimapur.',
    ],
    lines: ['Tradition lives here.', 'Every tradition carries a story.', 'A city with its own rhythm.', 'Some hills remember.'],
    shots: [['khonoma', 72], ['weaving', 72], ['city-close', 58], ['kisama', 18], ['rengma', 60]],
  },
  {
    numeral: 'III', title: 'The Spirit', theme: 'Belonging', place: 'Kohima',
    thumbnail: 'cemetery', start: 33.38, end: RETURN,
    photo: 'cemetery', paragraphs: [
      'Kohima War Cemetery occupies hillside terraces in the heart of the city. It commemorates Commonwealth service members who died in the Second World War.',
      'Beyond the cemetery, roads curve through Kohima Village and roofs climb the slopes. The closing view is a twilight interpretation of a hillside panorama of the city.',
    ],
    lines: ['Every hill holds a story.', 'The past is remembered.\nThe future is being written.', 'Arrive as a traveller.\nLeave with a story.', 'And there is still more to discover.'],
    shots: [['cemetery', 74], ['city-street', 64], ['dusk', 100]],
  },
] as const;

export type Chapter = (typeof chapters)[number];
export const getChapter = (t: number) => t < chapters[1].start ? 0 : t < chapters[2].start ? 1 : 2;
export const getCredit = (id: keyof typeof credits) => credits[id];
export const chapterAt = (index: number): Chapter => chapters[index] ?? chapters[0];
