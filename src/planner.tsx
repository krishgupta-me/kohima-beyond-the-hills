import {useState,type FormEvent} from 'react';
import {Link,useLocation,useNavigate,useSearchParams} from 'react-router-dom';
import {journeyTrip} from './journeys';
import {ArrowDown,ArrowUp,Download,Link2,Plus,Printer,Trash2} from 'lucide-react';
import {categories,destinations,places,placeUrl,sitePath} from './data';
import {Action,Label,PageHead} from './ui';
import {useTrip} from './storage';
import {decodeTrip,encodeTrip,suggest,tripText,type Preferences,type Trip} from './trip-model';

const defaults:Preferences={count:3,interests:[],level:'Moderate',pace:'Balanced',chosen:[]};

export function Planner() {
  const {trip,saved,updateTrip,announce}=useTrip();
  const [preferences,setPreferences]=useState(defaults);
  const [params,setParams]=useSearchParams();
  const preset=journeyTrip(params.get('journey'));
  const {hash,pathname,search}=useLocation();
  const navigate=useNavigate();
  const shareCode=new URLSearchParams(hash.slice(1)).get('trip');
  const shared=shareCode?decodeTrip(shareCode):null;
  const [shareUrl,setShareUrl]=useState('');
  const [leftOut,setLeftOut]=useState<string[]>([]);
  const [confirmReplace,setConfirmReplace]=useState(false);
  const [pendingCount,setPendingCount]=useState<number|null>(null);
  const name=trip.name.trim()||'My Kohima journey';

  function updateDay(dayIndex:number,fn:(items:string[])=>string[]) {
    updateTrip(current=>({...current,days:current.days.map((day,index)=>index===dayIndex?fn(day):day)}));
  }
  function changeDays(count:number) {
    updateTrip(current=>{
      const days=Array.from({length:count},(_,i)=>current.days[i]??[]);
      if(count<current.days.length) days[count-1]=[...new Set([...days[count-1],...current.days.slice(count).flat()])];
      return {...current,days};
    });
    setPendingCount(null);
    announce(`Itinerary set to ${count} ${count===1?'day':'days'}.`);
  }
  function generate() {
    const days=suggest(preferences);
    setLeftOut(preferences.chosen.filter(slug=>!days.flat().includes(slug)));
    updateTrip(current=>({...current,days}));
    setConfirmReplace(false);
    announce('Your suggested itinerary is ready.');
    document.getElementById('trip-editor')?.focus();
  }
  function startGeneration(e:FormEvent) {
    e.preventDefault();
    if(trip.days.some(day=>day.length)){setConfirmReplace(true);return;}
    generate();
  }
  function shift(day:number,index:number,direction:number) {
    updateDay(day,items=>{
      const next=[...items];
      [next[index],next[index+direction]]=[items[index+direction],items[index]];
      return next;
    });
    announce(`Stop moved ${direction < 0?'up':'down'} on day ${day+1}.`);
  }
  function move(slug:string,from:number,to:number) {
    if(trip.days[to].includes(slug)){announce(`${places[slug].name} is already on day ${to+1}.`);return;}
    updateTrip(current=>({...current,days:current.days.map((day,index)=>index===from?day.filter(id=>id!==slug):index===to?[...day,slug]:day)}));
    announce(`${places[slug].name} moved to day ${to+1}.`);
  }
  function download() {
    const blob=new Blob([tripText({...trip,name})],{type:'text/plain;charset=utf-8'});
    const href=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=href;a.download='kohima-itinerary.txt';a.click();
    setTimeout(()=>URL.revokeObjectURL(href),1000);
  }
  async function share() {
    const url=new URL(sitePath('planner/'),window.location.origin);
    url.hash=new URLSearchParams({trip:encodeTrip({...trip,name})}).toString();
    setShareUrl(url.href);
    if(navigator.share) {
      try {await navigator.share({title:name,url:url.href});announce('Itinerary shared.');return;} catch (error) {if(error instanceof DOMException&&error.name==='AbortError')return;}
    }
    try {await navigator.clipboard.writeText(url.href);announce('Share link copied.');} catch {announce('The share link is ready to copy.');}
  }
  function importTrip(value:Trip) {
    updateTrip(()=>value);
    void navigate({pathname,search,hash:''},{replace:true});
    announce('Shared itinerary saved in this browser.');
  }
  function usePreset(value:Trip) {
    updateTrip(()=>value);
    const next=new URLSearchParams(params);
    next.delete('journey');
    setParams(next,{replace:true});
    announce(`${value.name} is ready to edit.`);
    requestAnimationFrame(()=>document.getElementById('trip-editor')?.focus());
  }
  return <>
    <PageHead label="Your journey" title="Make the journey yours." description="Build one to seven days, with room for the places and pace that suit you."/>
    {preset&&<section className="shell shared-card" aria-labelledby="preset-title">
      <Label>Curated itinerary</Label><h2 id="preset-title">{preset.name}</h2>
      <ol>{preset.days.map((day,i)=><li key={i}>Day {i+1} · {day.map(id=>places[id].name).join(', ')}</li>)}</ol>
      <p>Use this starting plan to replace the itinerary stored on this device.</p>
      <div className="button-row">
        <button type="button" className="btn btn-primary" onClick={()=>usePreset(preset)}>Use this itinerary</button>
        <Action to="/experiences#journeys" kind="outline">Browse all journeys</Action>
      </div>
    </section>}
    {shared&&<section className="shell shared-card"><Label>Shared itinerary</Label><h2>{shared.name}</h2><ol>{shared.days.map((day,i)=><li key={i}>Day {i+1} · {day.map(id=>places[id].name).join(', ')||'Open day'}</li>)}</ol><button type="button" className="btn btn-primary" onClick={()=>importTrip(shared)}>Use shared itinerary</button><p>This will replace the itinerary on this device.</p></section>}
    <div className="shell planner-layout">
      <form className="planner-form" onSubmit={startGeneration}>
        <Label>Itinerary suggestions</Label><h2>Build a starting plan.</h2>
        <label>Number of travel days <select value={preferences.count} onChange={e=>setPreferences({...preferences,count:Number(e.target.value)})}>{Array.from({length:7},(_,i)=><option value={i+1} key={i}>{i+1}</option>)}</select></label>
        <fieldset><legend>Travel interests</legend><div className="choices">{categories.filter(item=>item!=='Visitor services').map(item=><label key={item}><input type="checkbox" checked={preferences.interests.includes(item)} onChange={e=>setPreferences({...preferences,interests:e.target.checked?[...preferences.interests,item]:preferences.interests.filter(value=>value!==item)})}/>{item}</label>)}</div></fieldset>
        <label>Preferred activity level <select value={preferences.level} onChange={e=>setPreferences({...preferences,level:e.target.value})}>{['Easy','Moderate','Strenuous'].map(item=><option key={item}>{item}</option>)}</select></label>
        <label>Travel pace <select value={preferences.pace} onChange={e=>setPreferences({...preferences,pace:e.target.value})}><option value="Slow">Slow · up to 2 stops a day</option><option value="Balanced">Balanced · up to 3 stops a day</option><option value="Full">Full · up to 4 stops a day</option></select></label>
        <fieldset><legend>Destinations you want to visit</legend><div className="choices choose-places">{destinations.map(place=><label key={place.slug}><input type="checkbox" checked={preferences.chosen.includes(place.slug)} onChange={e=>setPreferences({...preferences,chosen:e.target.checked?[...preferences.chosen,place.slug]:preferences.chosen.filter(id=>id!==place.slug)})}/>{place.name}{saved.includes(place.slug)&&<small>Saved</small>}</label>)}</div></fieldset>
        <button className="btn btn-primary" type="submit">Suggest itinerary</button>
        {confirmReplace&&<div className="form-alert" role="status"><p>Replace the stops in your current itinerary with a new suggestion?</p><div className="button-row"><button className="btn btn-primary" type="button" onClick={generate}>Replace stops</button><button className="btn btn-outline" type="button" onClick={()=>setConfirmReplace(false)}>Cancel</button></div></div>}
      </form>
      <section id="trip-editor" className="trip-editor" tabIndex={-1} aria-labelledby="trip-heading">
        <Label>Your itinerary</Label><h2 id="trip-heading">{name}</h2>
        <div className="edit-details">
          <label>Itinerary name <input type="text" maxLength={80} value={trip.name} onChange={e=>updateTrip(current=>({...current,name:e.target.value}))}/></label>
          <label>Days in itinerary <select value={pendingCount??trip.days.length} onChange={e=>{const count=Number(e.target.value);if(count<trip.days.length&&trip.days.slice(count).some(day=>day.length))setPendingCount(count);else changeDays(count);}}>{Array.from({length:7},(_,i)=><option key={i}>{i+1}</option>)}</select></label>
        </div>
        {pendingCount!==null&&<div className="form-alert"><p>Move stops from the removed days to day {pendingCount}?</p><div className="button-row"><button className="btn btn-primary" type="button" onClick={()=>changeDays(pendingCount)}>Move stops and shorten</button><button className="btn btn-outline" type="button" onClick={()=>setPendingCount(null)}>Cancel</button></div></div>}
        <p className="muted trip-note">Stops are grouped by area. Strenuous treks and airport transfers get their own day in suggestions. Confirm travel times and route conditions locally.</p>
        {leftOut.length>0&&<p className="form-alert">These selected stops did not fit the suggested plan. You can add them below: {leftOut.map(id=>places[id].name).join(', ')}.</p>}
        {trip.days.map((day,dayIndex)=><section className="trip-day" key={dayIndex} aria-label={`Day ${dayIndex+1}`}>
          <h3>Day {dayIndex+1}</h3>
          {day.length===0&&<p className="muted">Open day. Add a place below.</p>}
          <ol>{day.map((slug,index)=><li className="trip-stop" key={slug}>
            <div><Link to={placeUrl(slug)}>{places[slug].name}</Link><small>{places[slug].area}</small></div>
            <div className="stop-actions">
              <button className="icon-btn" type="button" disabled={index===0} aria-label={`Move ${places[slug].name} earlier`} onClick={()=>shift(dayIndex,index,-1)}><ArrowUp size={16}/></button>
              <button className="icon-btn" type="button" disabled={index===day.length-1} aria-label={`Move ${places[slug].name} later`} onClick={()=>shift(dayIndex,index,1)}><ArrowDown size={16}/></button>
              <button className="icon-btn" type="button" aria-label={`Remove ${places[slug].name}`} onClick={()=>{updateDay(dayIndex,items=>items.filter(id=>id!==slug));announce('Stop removed.');}}><Trash2 size={16}/></button>
              {trip.days.length>1&&<label className="move-select"><span className="sr-only">Move {places[slug].name} to another day</span><select value={dayIndex} onChange={e=>move(slug,dayIndex,Number(e.target.value))}>{trip.days.map((_,i)=><option value={i} key={i}>{i===dayIndex?'Move day…':`Day ${i+1}`}</option>)}</select></label>}
              <label className="move-select"><span className="sr-only">Replace {places[slug].name}</span><select value="" onChange={e=>{const next=e.target.value;if(next){updateDay(dayIndex,items=>items.map(id=>id===slug?next:id));announce('Stop replaced.');}}}><option value="">Replace…</option>{destinations.filter(place=>!day.includes(place.slug)).map(place=><option key={place.slug} value={place.slug}>{place.name}</option>)}</select></label>
            </div>
          </li>)}</ol>
          <label className="add-stop"><Plus size={17}/><span className="sr-only">Add a stop to day {dayIndex+1}</span>
            <select value="" onChange={e=>{const slug=e.target.value;if(slug){updateDay(dayIndex,items=>[...items,slug]);announce(`Added to day ${dayIndex+1}.`);}}}>
              <option value="">Add a destination…</option>
              {saved.some(slug=>!day.includes(slug))&&<optgroup label="Saved places">{saved.filter(slug=>!day.includes(slug)).map(slug=><option value={slug} key={slug}>{places[slug].name}</option>)}</optgroup>}
              <optgroup label="Destinations">{destinations.filter(place=>!day.includes(place.slug)&&!saved.includes(place.slug)).map(place=><option value={place.slug} key={place.slug}>{place.name}</option>)}</optgroup>
            </select></label>
        </section>)}
        <div className="trip-tools"><p>Changes save automatically in this browser.</p><div className="button-row">
          <button className="btn btn-outline" type="button" onClick={download}><Download size={17}/> Export text</button>
          <button className="btn btn-outline" type="button" onClick={()=>window.print()}><Printer size={17}/> Print</button>
          <button className="btn btn-outline" type="button" onClick={share}><Link2 size={17}/> Share</button>
          <Action to="/saved" kind="outline">Saved places</Action>
        </div>{shareUrl&&<label className="share-field">Itinerary link <input value={shareUrl} readOnly onFocus={e=>e.currentTarget.select()}/></label>}</div>
      </section>
    </div>
  </>;
}
