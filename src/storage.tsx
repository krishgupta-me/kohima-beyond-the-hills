import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {places} from './data';
import {checkTrip, emptyTrip, type Trip} from './trip-model';

const KEY='beyond-the-hills:v1';
type State = {saved:string[];trip:Trip};
type TripContext = State & {toggle:(slug:string)=>void;add:(slug:string,day?:number)=>void; updateTrip:(update:(trip:Trip)=>Trip)=>void; clear:()=>void; announce:(message:string)=>void};
const Context=createContext<TripContext|null>(null);
const blank:State={saved:[],trip:emptyTrip};

function read():State {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!value) return blank;
    const saved = Array.isArray(value.saved) ? (value.saved as unknown[]).filter((id:unknown):id is string=>typeof id==='string' && Object.hasOwn(places,id)) : [];
    return {saved:[...new Set(saved)],trip:checkTrip(value.trip) ?? emptyTrip};
  } catch {return blank;}
}

export function TripProvider({children}:{children:ReactNode}) {
  const [state,setState]=useState(read);
  const [notice,setNotice]=useState('');
  const [hasStorage,setHasStorage]=useState(true);
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  function announce(message:string) {
    setNotice(message);
    if(timer.current) clearTimeout(timer.current);
    timer.current=setTimeout(()=>setNotice(''),3300);
  }
  useEffect(()=>{
    try { localStorage.setItem(KEY,JSON.stringify(state)); }
    catch { setHasStorage(false); }
  },[state]);
  useEffect(()=>()=>{if(timer.current) clearTimeout(timer.current);},[]);
  function toggle(slug:string) {
    const wasSaved=state.saved.includes(slug);
    setState(current=>({...current,saved:wasSaved?current.saved.filter(id=>id!==slug):[...current.saved,slug]}));
    announce(wasSaved?'Removed from your saved places.':'Added to your saved places.');
  }
  function add(slug:string,day=0) {
    if(state.trip.days[day]?.includes(slug)) {announce(`Already on day ${day+1}.`);return;}
    updateTrip(trip=>({...trip,days:trip.days.map((items,index)=>index===day?[...items,slug]:items)}));
    announce(`Added to day ${day+1}.`);
  }
  function updateTrip(update:(trip:Trip)=>Trip) {setState(current=>({...current,trip:update(current.trip)}));}
  function clear() {setState(blank);announce('Saved places and itinerary cleared.');}
  return <Context.Provider value={{...state,toggle,add,updateTrip,clear,announce}}>
    {children}
    {!hasStorage && <p className="storage-warning" role="status">Browser storage is unavailable. Changes will last for this session.</p>}
    <div className={notice?'toast shown':'toast'} role="status">{notice}</div>
  </Context.Provider>;
}

export function useTrip() {
  const context=useContext(Context);
  if(!context) throw new Error('TripProvider is required');
  return context;
}
