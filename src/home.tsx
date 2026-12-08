import {lazy,Suspense,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowDown,MapPin,Route,Footprints,CalendarDays,Compass,Play} from 'lucide-react';
import {Action,Figure,Label,Pic,TextLink} from './ui';
import {places,placeUrl,sitePath} from './data';
import {principles,themes} from './editorial';

export function ThemeSelector() {
  const [selected,setSelected]=useState(0);
  const theme=themes[selected];
  return <section className="theme-section" aria-labelledby="theme-heading">
    <div className="shell">
      <div className="section-top"><div><Label>Find what draws you</Label><h2 id="theme-heading">Discover your Kohima.</h2></div><TextLink to="/experiences">All experiences</TextLink></div>
      <div className="theme-layout">
        <div className="theme-index" role="group" aria-label="Experience themes">{themes.map((item,index)=><button key={item.name} type="button" aria-pressed={selected===index} aria-controls="theme-content" onClick={()=>setSelected(index)}><span className="index-number">{String(index+1).padStart(2,'0')}</span>{item.name}<span className="index-marker" aria-hidden="true">↗</span></button>)}</div>
        <div className="theme-content" id="theme-content">
          <div className="theme-media">
            {themes.map(item=><figure key={item.photo} className="theme-photo" data-current={theme.photo===item.photo} aria-hidden={theme.photo!==item.photo}>
              <Pic id={item.photo} sizes="(max-width: 700px) 100vw, 57vw"/>
            </figure>)}
          </div>
          <p className="sr-only" role="status">{theme.name}. {theme.text}</p>
          <div className="theme-copy" key={theme.name}><h3>{theme.title}</h3><p>{theme.text}</p><div className="related-inline">{theme.places.map(slug=><TextLink key={slug} to={placeUrl(slug)}>{places[slug].name}</TextLink>)}</div></div>
        </div>
      </div>
    </div>
  </section>;
}

const features=[
  {theme:'Adventure & landscapes',title:'Take the longer way.',photo:'valley',extra:'valley-trail',text:'In Dzükou Valley, the path opens onto folds of green hillside and the streams below. Set aside time for the climb, speak to a local guide and check the return route before setting out.',cta:'Explore the Trails',to:'/experiences#trails',className:'trail'},
  {theme:'Living culture',title:'Tradition lives here.',photo:'rengma',extra:'weaving',text:'Kisama’s Hornbill Festival brings distinct communities together. Keep listening beyond the stage, in the stories makers tell about a textile and the conversations that happen around food.',cta:'Discover Living Culture',to:'/culture',className:'culture'},
  {theme:'History & remembrance',title:'Some hills remember.',photo:'cemetery',text:'Take a quiet hour on Garrison Hill. The terraces of Kohima War Cemetery hold the memory of the people who died here and the ground on which the battle was fought.',cta:'Explore Kohima’s History',to:'/culture/garrison-hill',className:'memory'},
  {theme:'City & everyday life',title:'A city with its own rhythm.',photo:'market',extra:'city-close',text:'A market morning, a café stop, a road that climbs to a new view. Give Kohima’s neighbourhoods a day of their own.',cta:'Discover the City',to:'/discover/kohima',className:'city'},
  {theme:'Slow travel',title:'Less rush. More wonder.',photo:'khonoma',extra:'khonoma-detail',text:'To the west, Khonoma looks out over terraces and forest. Spend time with a local guide, find out which paths are open, and let the village set the pace.',cta:'Explore Beyond the City',to:'/discover/khonoma',className:'village'}
];

const MapExplorer=lazy(()=>import('./map').then(module=>({default:module.MapExplorer})));

export function Home() {
  const [mapOpen,setMapOpen]=useState(false);
  return <>
    <section className="hero" aria-labelledby="campaign-title">
      <figure className="hero-image"><Pic id="valley" priority sizes="100vw"/></figure>
      <div className="hero-shade" aria-hidden="true"/>
      <img className="hero-horn" src={sitePath("horn-outline.svg")} alt="" aria-hidden="true"/>
      <div className="shell hero-layout">
        <div className="hero-content">
          <p className="hero-where"><span/> KOHIMA · NAGALAND, INDIA</p>
          <h1 id="campaign-title" className="campaign-title"><span className="sr-only">Beyond the Hills.</span><img src={sitePath("campaign-lettering.svg")} alt="" width="292" height="131"/></h1>
          <p className="hero-description">Discover a destination where landscapes, living traditions and everyday stories come together.</p>
          <div className="button-row"><Action to="/discover">Discover Kohima</Action><Action to="/planner" kind="light">Plan Your Journey</Action></div>
          <a className="film-link" href={sitePath("journey/")}><Play size={16} aria-hidden="true" /> Enter the cinematic journey</a>
        </div>
        <div className="hero-bottom"><a className="scroll-link" href="#intro"><ArrowDown size={17}/> Scroll to discover</a><Link to="/discover/dzukou-valley" className="hero-locator"><MapPin size={17}/> Dzükou Valley</Link></div>
      </div>
    </section>
    <section className="intro shell" id="intro">
      <div className="intro-copy"><Label>A different side of India</Label><h2>You haven’t seen this side of India.</h2><p>Kohima is more than a hillside city. It is a meeting point of landscapes, histories, communities and living traditions. Every journey reveals another side of the place, and another story worth discovering.</p><TextLink to="/experiences#journeys">Explore curated journeys</TextLink></div>
      <div className="intro-photos"><Figure id="city" className="intro-wide"/><Figure id="city-close" className="intro-detail"/></div>
    </section>
    <ThemeSelector/>
    {features.map(feature=><section className={`feature feature-${feature.className}`} id={feature.className==='trail'?'adventure':undefined} key={feature.title}>
      <div className="shell feature-layout">
        <div className="feature-photos"><Figure id={feature.photo}/>{feature.extra&&<Figure id={feature.extra} className="feature-extra"/>}</div>
        <div className="feature-copy"><Label>{feature.theme}</Label><h2>{feature.title}</h2><p>{feature.text}</p>
          {feature.className==='trail'&&<p className="trail-note"><Footprints size={19}/> Strenuous walking · Confirm conditions locally</p>}
          <TextLink to={feature.to}>{feature.cta}</TextLink>
        </div>
      </div>
    </section>)}
    <section className="shell tools-section" aria-label="Travel tools">
      <div className="map-promo">
        <div className="promo-copy"><Label>Destination map</Label><h2>Find your own way.</h2><p>See how the city, villages and trail destinations fit together. Filter the map and add stops as you go.</p><button className="btn btn-light" type="button" aria-expanded={mapOpen} aria-controls="homepage-map" onClick={()=>setMapOpen(!mapOpen)}>{mapOpen?"Hide interactive map":"Open interactive map"}</button><TextLink to="/map">Full map page</TextLink></div>
        <div className="map-art" aria-hidden="true"><Compass size={74} strokeWidth={1}/><Route size={128} strokeWidth={.6}/></div>
      </div>
      <div className="planner-promo">
        <CalendarDays size={35} strokeWidth={1.3} aria-hidden="true"/><Label>Itinerary planner</Label><h2>Make the journey yours.</h2><p>Choose your interests, set a pace and shape up to seven days around the places you want to see.</p><Action to="/planner">Build My Itinerary</Action>
      </div>
    </section>
    <div id="homepage-map">{mapOpen&&<Suspense fallback={<p className="shell" role="status">Loading map…</p>}><MapExplorer/></Suspense>}</div>
    <section className="responsible"><div className="shell responsible-grid"><div><Label>Travel with care</Label><h2>Leave with stories.<br/>Leave places better.</h2></div><ul>{principles.map(item=><li key={item}>{item}</li>)}</ul></div></section>
    <section className="closing"><figure><Pic id="valley-trail" sizes="100vw" /></figure><div className="closing-shade"/><div className="shell closing-content"><img src={sitePath("emblem.webp")} width="75" height="76" alt=""/><h2>There’s more on the other side.</h2><Action to="/visit" kind="light">Make Kohima Your Next Destination</Action></div></section>
  </>;
}
