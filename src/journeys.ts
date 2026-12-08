import type { Trip } from './trip-model';

export const journeys = [
  {
    slug: 'kohima-1944',
    name: 'Kohima 1944',
    theme: 'History and remembrance',
    photo: 'cemetery',
    description: 'Begin on Garrison Hill, then visit the State Museum for a wider view of Nagaland’s history and material culture.',
    days: [['kohima-war-cemetery', 'nagaland-state-museum']],
    story: 'garrison-hill',
  },
  {
    slug: 'beyond-hornbill',
    name: 'Beyond Hornbill',
    theme: 'Made in the Hills',
    photo: 'weaving',
    description: 'Look closely at textiles at the State Museum, then give Kisama its own day. Ask makers how they describe their work and confirm what is open outside festival dates.',
    days: [['nagaland-state-museum'], ['kisama']],
    story: 'made-in-nagaland',
  },
  {
    slug: 'follow-the-hills',
    name: 'Follow the Hills',
    theme: 'Green Village Journey',
    photo: 'khonoma',
    description: 'Set aside a day for the Dzükou Valley trek, then explore Khonoma and Dzüleke at village pace. Check trail access and arrange the village visits in advance.',
    days: [['dzukou-valley'], ['khonoma'], ['dzuleke']],
    story: 'khonoma-at-village-pace',
  },
  {
    slug: 'a-taste-of-kohima',
    name: 'A Taste of Kohima',
    theme: 'Through the Lens',
    photo: 'city-close',
    description: 'Let a market morning lead into a walk through the city. Leave time for lunch and ask permission before photographing people or stalls.',
    days: [['kohima-markets', 'kohima']],
    story: 'a-market-morning',
  },
  {
    slug: 'stay-local',
    name: 'Stay Local',
    theme: 'Community-hosted stays',
    photo: 'dzuleke',
    description: 'Plan an unhurried outing in Khonoma and an overnight visit in Dzüleke. Arrange a room and meals with a local host before setting out.',
    days: [['khonoma'], ['dzuleke']],
    story: 'khonoma-at-village-pace',
  },
];

export function journeyTrip(slug: string | null): Trip | null {
  const journey = journeys.find(item => item.slug === slug);
  return journey ? { name: journey.name, days: journey.days.map(day => [...day]) } : null;
}
