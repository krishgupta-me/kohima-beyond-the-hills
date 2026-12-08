import destinationData from './destinations.json';
import photoData from './photos.json';

export type PhotoRecord = {title:string;alt:string;author:string;license:string;source:string;w:number;h:number};
export const photos:Record<string,PhotoRecord> = photoData;
export const verified = '30 November 2026';
export const categories = ['Nature','City','Heritage','Culture','Food','Villages','Visitor services'];
export const destinations = destinationData.map(place=>({...place, verified, imageCredits:place.images.flatMap(id=>photos[id] ? [photos[id]] : [])}));
export type Destination = typeof destinations[number];
export const places = Object.fromEntries(destinations.map(place=>[place.slug,place]));
export const placeUrl = (slug:string) => '/discover/'+slug;
export const sitePath = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, '');
export const photoUrl = (id:string,size = 1280) => sitePath(`photos/${id}-${size}.webp`);
export const osmUrl = (place: Destination) => {
  const [lat,lon] = place.coordinates;
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`;
};
