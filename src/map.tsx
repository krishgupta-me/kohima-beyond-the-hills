import {useEffect,useRef,useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {LocateFixed,MapPin} from 'lucide-react';
import type {Map as LeafletMap, LayerGroup, LatLngTuple, Marker} from 'leaflet';
import {categories,destinations,places,placeUrl,osmUrl,type Destination} from './data';
import {Label,PageHead,Pic,PlaceActions,TextLink} from './ui';

const symbols:Record<string,string>={'Nature':'▲','City':'▦','Heritage':'▥','Culture':'✦','Food':'●','Villages':'⌂','Visitor services':'i'};
const coord=(place:Destination)=>place.coordinates as LatLngTuple;
const area:LatLngTuple=[25.636,94.074];
const allowMapMotion=()=>window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
const pinSize=44;
const clusterCentre=(group:Destination[]):LatLngTuple=>[
  group.reduce((sum,place)=>sum+place.coordinates[0],0)/group.length,
  group.reduce((sum,place)=>sum+place.coordinates[1],0)/group.length
];

function groupPins(map:LeafletMap, visible:Destination[], zoom:number) {
  const groups=visible.map(place=>[place]);
  let combined=true;
  while(combined) {
    combined=false;
    for(let i=0;i<groups.length;i++){
      const point=map.project(clusterCentre(groups[i]),zoom);
      const near=groups.findIndex((other,j)=>{
        if(j<=i)return false;
        const position=map.project(clusterCentre(other),zoom);
        return Math.abs(position.x-point.x)<pinSize+5 && Math.abs(position.y-point.y)<pinSize+5;
      });
      if(near<0)continue;
      groups[i].push(...groups.splice(near,1)[0]);
      combined=true;
      break;
    }
  }
  return groups;
}

export function MapPage() {
  const [params]=useSearchParams();
  const requested=params.get('place')??'';
  return <><PageHead label="The city and the hills" title="Find your own way." description="Explore the map or destination list. Pins identify places and general areas. Check local advice for trailheads, transport and access."/>
    <MapExplorer key={requested} initial={Object.hasOwn(places,requested)?requested:'kohima'}/></>;
}

export function MapExplorer({initial='kohima'}:{initial?:string}) {
  const [category,setCategory]=useState('All');
  const [active,setActive]=useState(initial);
  const [status,setStatus]=useState<'loading'|'ready'|'failed'>('loading');
  const [tileError,setTileError]=useState(false);
  const [zoom,setZoom]=useState(initial==='kohima'?11:13);
  const mount=useRef<HTMLDivElement>(null);
  const map=useRef<LeafletMap|null>(null);
  const layer=useRef<LayerGroup|null>(null);
  const factory=useRef<typeof import('leaflet')|null>(null);
  const markers=useRef(new Map<string,Marker>());
  const shown=destinations.filter(place=>category==='All'||category===place.category);
  const selected=shown.find(place=>place.slug===active)??shown[0];
  useEffect(()=>{
    const element=mount.current;
    if(!element)return;
    let disposed=false;
    let instance:LeafletMap|undefined;
    let resize:ResizeObserver|undefined;
    Promise.all([import('leaflet'),import('leaflet/dist/leaflet.css')]).then(([L])=>{
      if(disposed)return;
      factory.current=L;
      instance = L.map(element,{scrollWheelZoom:false,zoomControl:true,minZoom:5,maxZoom:19,zoomAnimation:allowMapMotion(),fadeAnimation:allowMapMotion(),markerZoomAnimation:allowMapMotion()}).setView(initial==='kohima'?area:coord(places[initial]),initial==='kohima'?11:13);
      map.current=instance;
      instance.on('zoomend',()=>{if(instance)setZoom(instance.getZoom());});
      const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'});
      tiles.on('tileerror',()=>setTileError(true));tiles.on('load',()=>{if(element.querySelector('.leaflet-tile-loaded'))setTileError(false);});tiles.addTo(instance);
      layer.current=L.layerGroup().addTo(instance);
      resize=new ResizeObserver(()=>instance?.invalidateSize());resize.observe(element);
      setStatus('ready');
    }).catch(()=>{if(!disposed)setStatus('failed');});
    return ()=>{disposed=true;resize?.disconnect();instance?.remove();map.current=null;layer.current=null;};
  },[initial]);
  function choose(slug:string,pan:boolean) {
    setActive(slug);
    const instance=map.current;
    if(instance&&pan)instance.setView(coord(places[slug]),Math.max(instance.getZoom(),13),{animate:allowMapMotion()});
  }
  useEffect(()=>{
    const L=factory.current,layerGroup=layer.current,m=map.current;
    if(!L||!layerGroup||!m||status!=='ready')return;
    layerGroup.clearLayers();
    markers.current.clear();
    const groups=groupPins(m,destinations.filter(place=>category==='All'||category===place.category),zoom);
    for(const group of groups){
      const place=group[0];
      const single=group.length===1;
      const title=single?place.name:`Zoom to ${group.length} destinations`;
      const iconContent=single
        ? `<span data-category="${place.category}" class="marker" aria-hidden="true">${symbols[place.category]}</span>`
        : `<span class="marker marker-group" aria-hidden="true">${group.length}</span>`;
      const icon=L.divIcon({className:'destination-marker',html:iconContent,iconSize:[pinSize,pinSize],iconAnchor:[pinSize/2,pinSize/2]});
      const marker=L.marker(clusterCentre(group),{icon,title,alt:title}).addTo(layerGroup);
      function activate() {
        if(single){setActive(place.slug);return;}
        m?.setView(clusterCentre(group),Math.min(19,m.getZoom()+2),{animate:allowMapMotion()});
        m?.getContainer().focus({preventScroll:true});
      }
      marker.on('click',activate);
      const element=marker.getElement();
      element?.setAttribute('aria-label',title);
      element?.addEventListener('keydown',event=>{
        if(event.key==='Enter'||event.key===' '){
          event.preventDefault();
          event.stopPropagation();
          activate();
        }
      });
      if(single)markers.current.set(place.slug,marker);
    }
  },[status,category,zoom]);
  useEffect(()=>{
    for(const [slug,marker] of markers.current){
      const isActive=slug===selected.slug;
      marker.setZIndexOffset(isActive?1000:0);
      marker.getElement()?.querySelector('.marker')?.classList.toggle('active',isActive);
      marker.getElement()?.setAttribute('aria-pressed',String(isActive));
    }
  },[status,category,zoom,selected.slug]);
  const filter=(next:string)=>{
    setCategory(next);
    const available=destinations.filter(place=>next==='All'||place.category===next);
    const nextPlace=available.find(place=>place.slug===active)??available[0];
    setActive(nextPlace.slug);
    const m=map.current,L=factory.current;
    if(m&&L){if(available.length===1)m.setView(coord(available[0]),13,{animate:false});
      else m.fitBounds(L.latLngBounds(available.map(coord)),{padding:[46,46],maxZoom:13,animate:false});}
  };
  const image=selected.images[0];
  return <section className="shell map-explorer" aria-label="Explore the destination map">
    <div className="filters" role="group" aria-label="Map categories">{['All',...categories].map(item=><button key={item} type="button" aria-pressed={item===category} onClick={()=>filter(item)}>{item}</button>)}</div>
    <div className="map-grid">
      <div className="map-wrap">
        <div className="map-canvas" ref={mount} role="region" aria-label="Interactive OpenStreetMap of Kohima"/>
        {status==='loading'&&<p className="map-status" role="status">Loading map…</p>}
        {(status==='failed'||tileError)&&<p className="map-status" role="status">Map tiles are unavailable. Use the destination list or open OpenStreetMap.</p>}
        {status==='ready'&&<button className="map-reset icon-btn" type="button" aria-label="Centre map on Kohima" onClick={()=>map.current?.setView(area,11,{animate:allowMapMotion()})}><LocateFixed size={19}/></button>}
      </div>
      <aside className="map-preview" aria-label="Selected destination">
        <figure key={image}><Pic id={image} sizes="(max-width: 700px) 100vw, 330px"/></figure>
        <div key={selected.slug}><Label>{selected.category} · {selected.area}</Label><h2>{selected.name}</h2><p role="status">{selected.description}</p><p className="muted">{selected.practical}</p><TextLink to={placeUrl(selected.slug)}>Destination guide</TextLink><p><a href={osmUrl(selected)}>Open in OpenStreetMap</a></p><PlaceActions place={selected}/></div>
      </aside>
    </div>
    <div className="map-list-head"><h2 className="map-list-title">Destination list</h2><a href="https://www.openstreetmap.org/fixthemap">Report a map issue</a></div>
    <ul className="map-list">{shown.map(place=><li key={place.slug}><button type="button" className={selected.slug===place.slug?'chosen':''} aria-pressed={selected.slug===place.slug} onClick={()=>choose(place.slug,true)}><MapPin size={16}/>{place.name}</button></li>)}</ul>
  </section>;
}
