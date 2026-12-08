import {destinations, places} from './data';

export type Trip = {name:string; days:string[][]};
export type Preferences = {count:number; interests:string[]; level:string; pace:string; chosen:string[]};
export const emptyTrip:Trip = {name:'My Kohima journey',days:[[]]};
const effort = ['Easy','Moderate','Strenuous'];
const limits:Record<string,number> = {Slow:2,Balanced:3,Full:4};
const supportsPlace = (item:unknown):item is string => typeof item==='string' && Object.hasOwn(places,item);

export function checkTrip(value:unknown):Trip | null {
  if (!value || typeof value!=='object' || !('days' in value) || !Array.isArray(value.days)) return null;
  if (value.days.length<1 || value.days.length>7 || value.days.some(day=>!Array.isArray(day))) return null;
  const name = 'name' in value && typeof value.name==='string' ? value.name.slice(0,80) : emptyTrip.name;
  return {name,days:value.days.map(day=>[...new Set((day as unknown[]).filter(supportsPlace))])};
}

export function suggest({count,interests,level,pace,chosen}:Preferences):string[][] {
  const plans:string[][] = Array.from({length:count},()=>[]);
  const max = limits[pace];
  const preferred = new Set(chosen);
  const rank = (slug:string) => 4*Number(preferred.has(slug))+2*Number(interests.includes(places[slug].category));
  const eligible = destinations.filter(place=>preferred.has(place.slug) ||
    (place.zone!=='gateway' && effort.indexOf(place.level)<=effort.indexOf(level)));
  const ranked = eligible.sort((a,b)=>rank(b.slug)-rank(a.slug));
  const use = (day:string[],slug:string) => {
    day.push(slug);
    ranked.splice(ranked.findIndex(place=>place.slug===slug),1);
  };
  for (const day of plans) {
    if (!ranked.length) break;
    const lead = ranked[0];
    use(day,lead.slug);
    if (lead.level==='Strenuous' || lead.zone==='gateway') continue;
    const nearby = ranked.filter(place=>place.zone===lead.zone && place.level!=='Strenuous');
    for (const place of nearby.slice(0,max-1)) use(day,place.slug);
  }
  return plans;
}

export function tripText(trip:Trip) {
  return [trip.name || emptyTrip.name,'Beyond the Hills · Kohima Tourism',
    ...trip.days.map((day,index)=>`Day ${index+1}\n`+ (day.length ? day.map(slug=>`• ${places[slug].name} — ${places[slug].area}`).join('\n') : 'Open day')),
    'Confirm local access, conditions and travel times before departure.'].join('\n\n');
}

export function encodeTrip(trip:Trip) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(trip))));
}

export function decodeTrip(encoded:string) {
  if (encoded.length>18000) return null;
  try {
    return checkTrip(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)))));
  } catch {return null;}
}
