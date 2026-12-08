import {useEffect,useRef,useState} from 'react';
import {Link,useParams,useSearchParams} from 'react-router-dom';
import {ArrowLeft,ChevronLeft,ChevronRight,MapPin,Search} from 'lucide-react';
import {categories,destinations,osmUrl,places,placeUrl} from './data';
import {Action,Figure,Label,PageHead,Pic,PlaceActions,PlaceRow,Sources,TextLink} from './ui';
import {ThemeSelector} from './home';
import {CuratedJourneys} from './journey-index';
import {stories,themes,visit} from './editorial';
import {useTrip} from './storage';
import {photos,verified} from './data';

const clean = (s:string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
export function Discover() {
  const [params,setParams]=useSearchParams();
  const query=params.get('q')??'';
  const category=params.get('category')??'All';
  const results=destinations.filter(place=>(category==='All'||place.category===category) && clean([place.name,place.description,place.area,place.category].join(' ')).includes(clean(query.trim())));
  function filter(key:string,value:string) {
    const next=new URLSearchParams(params);
    if(value&&value!=='All') next.set(key,value); else next.delete(key);
    setParams(next,{replace:true,preventScrollReset:true});
  }
  return <>
    <PageHead label="The city and the hills" title="Discover Kohima." description="Look for a place by name or follow what interests you."/>
    <section className="shell search-section" aria-label="Find destinations">
      <label className="search-box"><Search aria-hidden="true"/><span className="sr-only">Search destinations</span><input type="search" placeholder="Search places, areas or interests…" value={query} onChange={e=>filter('q',e.target.value)}/></label>
      <div className="filters" role="group" aria-label="Destination categories">{['All',...categories].map(item=><button key={item} type="button" aria-pressed={category===item} onClick={()=>filter('category',item)}>{item}</button>)}</div>
      <p className="results-count" role="status">{results.length} {results.length===1?'place':'places'} found</p>
      {results.length===0?<div className="empty"><h2>No places found.</h2><p>Try another search or reset the filters.</p><button className="btn btn-primary" onClick={()=>setParams({}, {replace:true})}>Clear search and filters</button></div>:results.map(place=><PlaceRow key={place.slug} place={place}/>)}
    </section>
  </>;
}

export function DestinationPage() {
  const {slug}=useParams();
  const place=slug&&Object.hasOwn(places,slug)?places[slug]:null;
  if(!place) return <NotFound/>;
  return <DestinationArticle key={place.slug} place={place}/>;
}
function DestinationArticle({place}:{place:typeof destinations[number]}) {
  const [index,setIndex]=useState(0);
  const images=place.images.filter(id=>photos[id]);
  const hero=images[0];
  const image=images[index];
  return <>
    <section className="inner-hero">
      {hero&&<figure><Pic id={hero} priority sizes="100vw"/></figure>}
      <div className="shell inner-hero-copy"><Link className="back-link" to="/discover"><ArrowLeft size={17}/> Discover</Link><Label>{place.category} · {place.area}</Label><h1>{place.name}</h1><p>{place.description}</p></div>
    </section>
    <section className="shell destination-body">
      <div className="destination-main">
        <Label>About the destination</Label><h2>Get to know {place.name}.</h2><p className="lede">{place.context}</p>
        <h3>Things to experience</h3><ul className="editorial-list">{place.things.map(item=><li key={item}>{item}</li>)}</ul>
        {image&&<div className="gallery"><h3>In photographs</h3><Figure key={image} id={image} className="gallery-frame"/>{images.length>1&&<div className="gallery-tools"><button className="icon-btn" aria-label="Previous photograph" onClick={()=>setIndex((index+images.length-1)%images.length)}><ChevronLeft/></button><span role="status">{index+1} of {images.length}</span><button className="icon-btn" aria-label="Next photograph" onClick={()=>setIndex((index+1)%images.length)}><ChevronRight/></button></div>}</div>}
        <h3>Travel with care</h3><p>{place.care}</p>
        <h3>Sources</h3><p className="muted">Reviewed {verified}.</p><Sources links={place.sources}/><TextLink to="/credits">Photography credits</TextLink>
      </div>
      <aside className="place-side"><Label>Before you go</Label><h2>Visitor information</h2><p>{place.practical}</p><p className="muted">Confirm current access, opening hours, fees and accessibility with the relevant operator.</p><p className="place-location"><MapPin size={20}/>{place.area}</p><TextLink to={'/map?place='+place.slug}>See location on map</TextLink><p><a href={osmUrl(place)}>Open the location in OpenStreetMap</a></p><PlaceActions place={place}/></aside>
    </section>
    <section className="shell related-section"><h2>Keep exploring.</h2>{place.related.map(id=><PlaceRow key={id} place={places[id]} compact/>)}</section>
  </>;
}

export function Experiences() {
  return <>
    <PageHead label="Ways to explore" title="Experiences in Kohima." description="Start with the kind of day you’d like to have."/>
    <CuratedJourneys/>
    <ThemeSelector/>
    <section id="trails" className="shell trail-guide"><div className="section-top"><div><Label>Walking in the hills</Label><h2>Explore the trails.</h2></div></div><p className="lede">The effort labels below are planning guidance. A local guide can help confirm the route, the real time needed and when to turn back.</p>{['dzukou-valley','japfu-peak'].map(id=><PlaceRow key={id} place={places[id]}/>)}</section>
    <section className="shell related-section"><h2>More ways to spend a day.</h2><div className="simple-index">{themes.slice(1).map(theme=><div key={theme.name}><h3>{theme.name}</h3><p>{theme.text}</p>{theme.places.map(id=><TextLink key={id} to={placeUrl(id)}>{places[id].name}</TextLink>)}</div>)}</div></section>
  </>;
}

export function Culture() {
  return <><PageHead label="The Kohima journal" title="Culture & stories." description="A closer look at the people, places and histories that give Kohima its character."/>
  <section className="shell journal">
    {stories.map((story,index)=><article className={`journal-story ${index===0?'journal-lead':''}`} key={story.slug}><Figure id={story.photo}/><div><Label>{story.category}</Label><h2><Link to={'/culture/'+story.slug}>{story.title}</Link></h2><p>{story.deck}</p><TextLink to={'/culture/'+story.slug}>Read the story</TextLink></div></article>)}
  </section></>;
}

function ReadingProgress() {
  const bar=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    function update() {
      const height=document.documentElement.scrollHeight-innerHeight;
      if(bar.current)bar.current.style.transform=`scaleX(${!motion.matches&&height>0?Math.min(1,Math.max(0,scrollY/height)):0})`;
    }
    update();
    addEventListener('scroll',update,{passive:true});
    addEventListener('resize',update,{passive:true});
    motion.addEventListener('change',update);
    return ()=>{removeEventListener('scroll',update);removeEventListener('resize',update);motion.removeEventListener('change',update);};
  },[]);
  return <div className="reading-progress" aria-hidden="true"><span ref={bar}/></div>;
}

export function Story() {
  const {slug}=useParams();
  const story=stories.find(entry=>entry.slug===slug);
  if(!story) return <NotFound/>;
  return <>
    <ReadingProgress/>
    <section className="inner-hero"><figure><Pic id={story.photo} priority sizes="100vw"/></figure><div className="shell inner-hero-copy"><Link className="back-link" to="/culture"><ArrowLeft size={17}/> Culture & stories</Link><Label>{story.category}</Label><h1>{story.title}</h1><p>{story.deck}</p></div></section>
    <article className="story-body shell">
      {story.sections.map(([title,body],i)=><section key={title}><h2>{title}</h2><p>{body}</p>{i===0&&story.inset&&<Figure id={story.inset}/>}</section>)}
      <TextLink to={placeUrl(story.place)}>Visit {places[story.place].name}</TextLink>
      <h2>Sources</h2><Sources links={story.sources}/><TextLink to="/credits">Photography credits</TextLink>
    </article>
    <section className="shell related-section"><h2>Related stories</h2><div className="simple-index">{stories.filter(entry=>entry.slug!==slug).slice(0,3).map(entry=><div key={entry.slug}><Label>{entry.category}</Label><h3><Link to={'/culture/'+entry.slug}>{entry.title}</Link></h3></div>)}</div></section>
  </>;
}
export function Visit() {
  return <><PageHead label="Travel information" title="Plan your visit." description="Find the practical details and official resources you’ll need before heading to Kohima."><Action to="/planner">Build an itinerary</Action></PageHead>
    <section className="shell visit-layout"><nav aria-label="Travel information sections"><p>On this page</p>{visit.map((item,index)=><a key={item.title} href={'#travel-'+index}>{item.title}</a>)}</nav><div>{visit.map((item,index)=><section id={'travel-'+index} key={item.title}><h2>{item.title}</h2><p>{item.body}</p>{index===8&&<a className="btn btn-primary" href="tel:112">Call 112</a>}<Sources links={item.links}/></section>)}<p className="muted">Source review · {verified}</p></div></section>
  </>;
}
export function Saved() {
  const {saved,clear}=useTrip();
  const [confirm,setConfirm]=useState(false);
  return <><PageHead label="Your journey" title="Saved places." description="Keep the places you want to return to, then add them to your itinerary."><Action to="/planner">Open itinerary</Action></PageHead>
    <section className="shell related-section">
      {saved.length?saved.map(slug=><PlaceRow key={slug} compact place={places[slug]}/>):<div className="empty"><h2>No saved places yet.</h2><p>Use the bookmark control on a destination to keep it here.</p><Action to="/discover">Discover places</Action></div>}
      <div className="clear-data">{confirm?<><p>Clear your saved places and the itinerary stored in this browser?</p><div className="button-row"><button className="btn btn-primary" type="button" onClick={()=>{clear();setConfirm(false);}}>Clear saved data</button><button className="btn btn-outline" type="button" onClick={()=>setConfirm(false)}>Cancel</button></div></>:<button className="btn btn-outline" type="button" onClick={()=>setConfirm(true)}>Clear saved data</button>}</div>
    </section></>;
}
export function Credits() {
  const allSources = [...new Map([...destinations.flatMap(place=>place.sources), ...visit.flatMap(item=>item.links), ...stories.flatMap(story=>story.sources)].map(entry=>[entry[1],entry])).values()];
  return <><PageHead label="Project notes" title="Sources & photography."/><div className="shell credits-content">
    <h2>Photography</h2><p>Images are documentary photographs. Web versions are resized and may be cropped by the composition. The original lockup, emblem and campaign artwork come from the Branding Studio project files.</p>
    <ul className="photo-register">{Object.entries(photos).map(([id,photo])=><li key={id}><Pic id={id} sizes="130px"/><div><strong>{photo.title}</strong><p><a href={photo.source}>{photo.author} · Original photograph</a><br/><a href={photo.license}>Creative Commons {photo.license.split('/').slice(-2).join(' ').toUpperCase()}</a></p></div></li>)}</ul>
    <h2>Destination and visitor sources</h2><p>Content reviewed {verified}. Follow the relevant official source for current conditions and entry requirements.</p><Sources links={allSources}/>
    <h2>Map data</h2><p>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. The interactive map loads OpenStreetMap tiles.</p>
  </div></>;
}
export function Privacy() {
  return <><PageHead label="Project notes" title="Privacy."/><div className="shell credits-content"><h2>Saved places and itinerary</h2><p>Your bookmarks and current itinerary are kept in this browser’s local storage. Clearing saved data in <Link to="/saved">Saved Places</Link> resets both. The website does not require an account or use an analytics tracker.</p><h2>Sharing and maps</h2><p>A shared itinerary link contains its name and stops in the link fragment. Anyone with the full link can see the itinerary. Opening the map requests tiles from OpenStreetMap, subject to the <a href="https://osmfoundation.org/wiki/Privacy_Policy">OpenStreetMap Foundation privacy policy</a>.</p></div></>;
}
export function NotFound() {
  return <PageHead label="Page unavailable" title="This path ends here." description="The page you’re looking for may have moved."><Action to="/discover">Discover Kohima</Action></PageHead>;
}
