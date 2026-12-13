import React, {useEffect, useState, type FormEvent} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';

type User = {email:string; role:string};
type EventItem = {id:string; code:string; name:string; venue:string; category:string; startsAt:string; seatsAvailable:number; ticketPrice:string};
type Booking = {id:string; name:string; venue:string; startsAt:string; tickets:number; totalPrice:string; status:string; canCancel:boolean};
type Data = Record<string, string | number>;
async function api(path:string, method='GET', data?:Data) {
  const response = await fetch('/api/'+path, {method, headers:method==='GET'?{}:{'Content-Type':'application/json','X-CSRF-Protection':'1'},body:method==='GET'?undefined:JSON.stringify(data??{})});
  if(response.status===204) return;
  const body=await response.json();
  if(!response.ok) throw new Error(body.error?.message || 'Request failed.');
  return body;
}
const formData=(form:HTMLFormElement)=>Object.fromEntries(new FormData(form)) as Record<string,string>;
const date=(value:string)=>new Date(value).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
function Field({name,label,type='text',value,required=false,min,step}:{name:string;label:string;type?:string;value?:string|number;required?:boolean;min?:number;step?:string}) {
  return <label>{label}<input {...{name,type,required,min,step}} defaultValue={value}/></label>;
}
function App(){
  const [user,setUser]=useState<User|null>(null),[register,setRegister]=useState(false);
  const [view,setView]=useState('Discover'),[events,setEvents]=useState<EventItem[]>([]),[bookings,setBookings]=useState<Booking[]>([]);
  const [busy,setBusy]=useState(true),[message,setMessage]=useState(''),[query,setQuery]=useState(''),[edit,setEdit]=useState<EventItem|null>(null);
  const [,tick]=useState(0);
  useEffect(()=>{const timer=setInterval(()=>tick(n=>n+1),1000);return ()=>clearInterval(timer)},[]);
  async function load(page:string, filters=query){
    if(page==='My bookings') setBookings((await api('bookings/me')).bookings);
    else setEvents((await api('events/search?'+(page==='Manage'?'':filters))).events);
  }
  async function run(action:()=>Promise<void>){setBusy(true);setMessage('');try{await action()}catch(e){setMessage(e instanceof Error?e.message:'Request failed.')}finally{setBusy(false)}}
  useEffect(()=>{void run(async()=>{const r=await fetch('/api/auth/me');if(r.status===401)return;if(!r.ok)throw Error('Could not restore session.');setUser(await r.json());await load('Discover','')})},[]);
  function submit(action:(values:Record<string,string>)=>Promise<void>){return (e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const values=formData(e.currentTarget);void run(()=>action(values))}}
  const localTime=(s:string)=>new Date(Date.parse(s)-new Date(s).getTimezoneOffset()*60000).toISOString().slice(0,23);
  return <><header><strong>◧ BOX OFFICE</strong>{user&&<nav>{['Discover','My bookings',...(user.role==='ADMIN'?['Manage']:[])].map(p=><button key={p} aria-current={p===view?'page':undefined} disabled={busy} onClick={()=>void run(async()=>{setView(p);setEdit(null);await load(p)})}>{p}</button>)}<button disabled={busy} onClick={()=>void run(async()=>{await api('auth/logout','POST');setUser(null);setEvents([]);setBookings([]);setQuery('');setView('Discover')})}>Sign out</button></nav>}</header>
  <main><h1>{user?view==='Discover'?'Upcoming events':view:register?'Create an account':'Sign in'}</h1>
  {message&&<p role="status">{message}</p>}{busy&&<p aria-live="polite">Loading…</p>}
  <fieldset disabled={busy}>{!user?<form className="panel auth" onSubmit={submit(async v=>{if(register)await api('auth/register','POST',v);setUser(await api('auth/login','POST',v));setRegister(false);await load('Discover','')})}>
  <Field name="email" label="Email address" type="email" required/><Field name="password" label="Password" type="password" required/>
  <button className="primary">{register?'Create account':'Sign in'}</button><button type="button" onClick={()=>{setRegister(!register);setMessage('')}}>{register?'Already registered? Sign in':'Create an account'}</button></form>:<>
  {view==='Discover'&&<form className="panel filters" onSubmit={submit(async v=>{const params=new URLSearchParams();for(const [k,val] of Object.entries(v))if(val)params.set(k,k.startsWith('date')?new Date(val).toISOString():val);setQuery(params.toString());await load(view,params.toString())})}>
  {['name','venue','category','dateFrom','dateTo','minPrice','maxPrice'].map((k,i)=><Field key={k} name={k} label={['Event name','Venue','Category','From','Until','Min ₹','Max ₹'][i]} type={i<3?'text':i<5?'datetime-local':'number'} min={i>4?0:undefined} step={i>4?'0.01':undefined}/>)}<button className="primary">Search</button></form>}
  {view==='Manage'&&<form key={edit?.id??'new'} className="panel filters" onSubmit={submit(async v=>{const data:Data={...v,startsAt:new Date(v.startsAt).toISOString()};if(!edit)data.seatsAvailable=Number(v.seatsAvailable);await api('events'+(edit?'/'+edit.id:''),edit?'PUT':'POST',data);setEdit(null);await load(view);setMessage('Event saved.')})}>
  {(['code','name','venue','category','startsAt','ticketPrice',...(edit?[]:['seatsAvailable'])] as (keyof EventItem)[]).map((k,i)=><Field key={k} name={k} label={['Event code','Event name','Venue','Category','Start time','Ticket price ₹','Available seats'][i]} type={i===4?'datetime-local':i>=5?'number':'text'} step={i===4?'0.001':i===5?'0.01':undefined} min={i>=5?0:undefined} value={edit?(k==='startsAt'?localTime(edit.startsAt):edit[k]):undefined} required/>)}<button className="primary">{edit?'Save changes':'Create event'}</button>{edit&&<button type="button" onClick={()=>setEdit(null)}>Cancel edit</button>}</form>}
  {view==='My bookings'?<section>{!busy&&!bookings.length&&<p>No bookings yet.</p>}{bookings.map(b=><article key={b.id}><small>{b.status}</small><h2>{b.name}</h2><p>{date(b.startsAt)} · {b.venue}</p><p>{b.tickets} tickets · ₹{b.totalPrice}</p>{b.canCancel&&Date.parse(b.startsAt)>Date.now()&&<button onClick={()=>void run(async()=>{await api('bookings/'+b.id+'/cancel','POST');await load(view);setMessage('Booking cancelled.')})}>Cancel booking</button>}</article>)}</section>:
  <section>{!busy&&!events.length&&<p>No upcoming events match this selection.</p>}{events.map(e=><article key={e.id}><small>{e.category}</small><h2>{e.name}</h2><p>{date(e.startsAt)} · {e.venue}</p><p>₹{e.ticketPrice} · {e.seatsAvailable} seats available</p>
  {view==='Manage'?<><button onClick={()=>{setEdit(e);window.scrollTo(0,0)}}>Edit</button> <button onClick={()=>void run(async()=>{if(window.confirm('Delete '+e.name+'?')){await api('events/'+e.id,'DELETE');await load(view)}})}>Delete</button><form onSubmit={submit(async v=>{await api('events/'+e.id+'/add-seats','POST',{seats:Number(v.seats)});await load(view)})}><Field type="number" name="seats" label="Additional seats" min={1} required/><button>Add seats</button></form></>:
  <form onSubmit={submit(async v=>{await api('events/'+e.id+'/book','POST',{tickets:Number(v.tickets)});await load(view);setMessage('Tickets booked. View them in My bookings.')})}><Field name="tickets" label="Tickets" type="number" value={1} min={1} required/><button className="primary" disabled={!e.seatsAvailable||Date.parse(e.startsAt)<=Date.now()}>{e.seatsAvailable?'Book tickets':'Sold out'}</button></form>}</article>)}</section>}</>}</fieldset></main></>
}
createRoot(document.getElementById('root')!).render(<App/>);
