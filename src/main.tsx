import {lazy,Suspense,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Route,Routes,useLocation} from 'react-router-dom';
import '@fontsource-variable/outfit';
import './styles.css';
import {Home} from './home';
import {Culture,Credits,DestinationPage,Discover,Experiences,NotFound,Privacy,Saved,Story,Visit} from './discovery';
import {Header,Footer} from './ui';
import {TripProvider} from './storage';
import {places,sitePath} from './data';
import {stories} from './editorial';
import routes from './routes.json';

const MapPage=lazy(()=>import('./map').then(module=>({default:module.MapPage})));
const Planner=lazy(()=>import('./planner').then(module=>({default:module.Planner})));

function RouteEffects() {
  const {pathname,hash}=useLocation();
  const previous=useRef('');
  useEffect(()=>{
    const path=pathname.replace(/\/$/,'')||'/';
    const rootMeta=(routes as Record<string,string[]>)[path];
    const place=path.startsWith('/discover/')?places[path.split('/')[2]]:undefined;
    const story=path.startsWith('/culture/')?stories.find(entry=>entry.slug===path.split('/')[2]):undefined;
    const title=rootMeta?.[0]??place?.name??story?.title??'Page unavailable';
    const description=rootMeta?.[1]??place?.description??story?.deck??'Return to the Kohima Tourism destination guide.';
    document.title=title+' | Kohima Tourism';
    document.querySelector('meta[name="description"]')?.setAttribute('content',description);
    const canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if(canonical) canonical.href=new URL(sitePath(path),canonical.href).href;
    const scrollToHash=hash&&!hash.startsWith('#trip=');
    if(scrollToHash) requestAnimationFrame(()=>document.getElementById(hash.slice(1))?.scrollIntoView({behavior:'instant'}));
    else if(previous.current!==pathname) window.scrollTo({top:0,behavior:'instant'});
    if(previous.current && previous.current!==pathname && !scrollToHash) document.getElementById('main')?.focus({preventScroll:true});
    previous.current=pathname;
  },[pathname,hash]);
  return null;
}

function App() {
  return <BrowserRouter basename={import.meta.env.BASE_URL}><TripProvider><Header/><RouteEffects/><main id="main" tabIndex={-1}><Suspense fallback={<p className="shell page-loading" role="status">Loading page…</p>}><Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/discover" element={<Discover/>}/>
    <Route path="/discover/:slug" element={<DestinationPage/>}/>
    <Route path="/experiences" element={<Experiences/>}/>
    <Route path="/culture" element={<Culture/>}/>
    <Route path="/culture/:slug" element={<Story/>}/>
    <Route path="/map" element={<MapPage/>}/>
    <Route path="/visit" element={<Visit/>}/>
    <Route path="/planner" element={<Planner/>}/>
    <Route path="/saved" element={<Saved/>}/>
    <Route path="/credits" element={<Credits/>}/>
    <Route path="/privacy" element={<Privacy/>}/>
    <Route path="*" element={<NotFound/>}/>
  </Routes></Suspense></main><Footer/></TripProvider></BrowserRouter>;
}
createRoot(document.getElementById('root')!).render(<App/>);
