import {useEffect,useState,type ReactNode} from 'react';
import {Link,NavLink,useLocation} from 'react-router-dom';
import {ArrowDown,ArrowUpRight,Bookmark,Menu,Plus,X} from 'lucide-react';
import {photos,photoUrl,placeUrl,places,sitePath, type Destination} from './data';
import {useTrip} from './storage';

export const nav=[['Discover','/discover'],['Experiences','/experiences'],['Culture','/culture'],['Explore the Map','/map'],['Plan Your Visit','/visit']];
export function Header() {
  const {pathname}=useLocation();
  const {saved}=useTrip();
  const [scrolled,setScrolled]=useState(false);
  const [open,setOpen]=useState(false);
  useEffect(()=>{
    const change=()=>setScrolled(window.scrollY>42);
    change(); window.addEventListener('scroll',change,{passive:true});
    return ()=>window.removeEventListener('scroll',change);
  },[]);
  useEffect(()=>setOpen(false),[pathname]);
  const overlay=pathname==='/'&&!scrolled&&!open;
  return <header className={`header ${overlay?'header-overlay':''}`} onKeyDown={e=>{if(e.key==='Escape'&&open){setOpen(false);document.getElementById('menu-toggle')?.focus();}}}>
    <a href="#main" className="skip-link">Skip to main content</a>
    <div className="nav-inner">
      <Link className="brand" to="/" aria-label="Kohima Tourism home"><img src={sitePath("kohima-lockup.webp")} alt="Kohima Tourism" width="144" height="42"/></Link>
      <nav className={`main-nav ${open?'nav-open':''}`} id="main-navigation" aria-label="Main navigation">
        {nav.map(([label,url])=><NavLink onClick={()=>setOpen(false)} key={url} to={url}>{label}</NavLink>)}
        <Link to="/planner" onClick={()=>setOpen(false)} className="mobile-plan">Plan Your Journey</Link>
      </nav>
      <div className="nav-actions">
        <Link className="save-nav" to="/saved" aria-label={`Saved places, ${saved.length} saved`}><Bookmark size={21}/>{saved.length>0&&<span>{saved.length}</span>}</Link>
        <Link className="btn nav-plan" to="/planner">Plan Your Journey</Link>
        <button className="menu-toggle" id="menu-toggle" type="button" aria-expanded={open} aria-controls="main-navigation" aria-label={open?'Close menu':'Open menu'} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
      </div>
    </div>
  </header>;
}

export function Pic({id,priority=false,className='',sizes='(max-width: 700px) 100vw, 65vw'}:{id:string;priority?:boolean;className?:string;sizes?:string}) {
  const item=photos[id];
  if(!item) return null;
  return <img className={className} src={photoUrl(id)} srcSet={[640,1280,1920].map(size=>`${photoUrl(id,size)} ${Math.min(size,item.w)}w`).filter((_,i)=>i===0||item.w>[640,1280,1920][i-1]).join(', ')} sizes={sizes} width={item.w} height={item.h} alt={item.alt} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':undefined} decoding="async"/>;
}
export function Figure({id,className=''}:{id:string;className?:string}) {
  return <figure className={`photo ${className}`}><Pic id={id}/></figure>;
}
export function Label({children}:{children:ReactNode}) {return <p className="eyebrow"><span aria-hidden="true"/>{children}</p>;}
export function Action({to,children,kind='primary'}:{to:string;children:ReactNode;kind?:string}) {
  return <Link to={to} className={`btn btn-${kind}`}>{children}</Link>;
}
export function TextLink({to,children}:{to:string;children:ReactNode}) {
  return <Link className="text-link" to={to}>{children}<ArrowUpRight aria-hidden="true" size={17}/></Link>;
}
export function Sources({links}:{links:string[][]}) {
  return <ul className="sources">{links.map(([name,url])=><li key={url}><a href={url}>{name}</a></li>)}</ul>;
}
export function PlaceActions({place}:{place:Destination}) {
  const {saved,toggle,add}=useTrip();
  const active=saved.includes(place.slug);
  return <div className="button-row">
    <button type="button" className="btn btn-outline" aria-pressed={active} onClick={()=>toggle(place.slug)}><Bookmark size={17} fill={active?'currentColor':'none'} aria-hidden="true"/>{active?'Saved':'Save place'}<span className="sr-only"> {place.name}</span></button>
    <button type="button" className="btn btn-primary" onClick={()=>add(place.slug)}><Plus size={18} aria-hidden="true"/>Add to itinerary<span className="sr-only"> {place.name}</span></button>
  </div>;
}
export function PageHead({label,title,description,children}:{label:string;title:string;description?:string;children?:ReactNode}) {
  return <section className="page-head"><div className="shell"><Label>{label}</Label><h1>{title}</h1>{description&&<p className="lede">{description}</p>}{children}</div><span className="head-horn" aria-hidden="true"/></section>;
}
export function PlaceRow({place,compact=false}:{place:Destination;compact?:boolean}) {
  const id=place.images.find(id=>photos[id]);
  return <article className={`place-row ${compact?'compact':''}`}>
    {id&&<Figure id={id}/>}
    <div className="place-copy">
      <Label>{place.category} · {place.area}</Label>
      <h2><Link to={placeUrl(place.slug)}>{place.name}</Link></h2>
      <p>{place.description}</p>
      {!compact&&<p className="place-practical">{place.practical}</p>}
      <div className="related-inline"><TextLink to={placeUrl(place.slug)}>Destination guide</TextLink><TextLink to={'/map?place='+place.slug}>On the map</TextLink></div>
      {!compact&&<p className="related-inline"><strong>Nearby and related</strong> {place.related.slice(0,2).map(slug=><Link key={slug} to={placeUrl(slug)}>{destName(slug)}</Link>)}</p>}
      <PlaceActions place={place}/>
    </div>
  </article>;
}
const destName=(slug:string)=>places[slug].name;

export function Footer() {
  return <footer className="footer"><div className="shell">
    <div className="footer-main"><div><Link to="/" aria-label="Kohima Tourism home"><img className="footer-brand" src={sitePath("kohima-lockup.webp")} width="200" height="60" alt="Kohima Tourism"/></Link><p className="footer-title">Beyond the Hills.</p></div>
      <nav aria-label="Footer navigation">{nav.map(([label,url])=><Link key={url} to={url}>{label}</Link>)}<Link to="/saved">Saved Places</Link></nav>
      <div className="footer-tools"><TextLink to="/planner">Build your itinerary</TextLink><a href={sitePath("journey/")}>Cinematic journey</a><Link to="/credits">Sources & photography</Link><Link to="/privacy">Privacy</Link></div>
    </div>
    <div className="footer-bottom"><p>A conceptual destination branding project, independent of the Government of Nagaland.</p><a href="#main">Back to top <ArrowDown className="turn-up" size={16}/></a></div>
  </div></footer>;
}
