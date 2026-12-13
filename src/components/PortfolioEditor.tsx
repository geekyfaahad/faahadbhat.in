"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import type { Portfolio } from "../../lib/portfolio";

export function PortfolioEditor() {
  const [data,setData] = useState<Portfolio>();
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [busy,setBusy] = useState(false);
  useEffect(()=>{
    const controller = new AbortController();
    fetch("/api/portfolio",{signal:controller.signal,cache:"no-store"}).then(async res=>{
      if (!res.ok) throw new Error();
      setData(await res.json());
    }).catch(()=>{ if (!controller.signal.aborted) setError("Reload to open the portfolio editor."); });
    return ()=>controller.abort();
  },[]);
  if (!data) return <p role="status">{error || "Loading portfolio…"}</p>;
  function update(patch:Partial<Portfolio>) {
    setData(prev=>prev?{...prev,...patch}:prev);
    setNotice("");
  }
  function move(i:number,delta:number) {
    if (!data) return;
    const projects = data.projects.slice();
    const item = projects.splice(i,1)[0];
    projects.splice(i+delta,0,item);
    setExpanded(i+delta);
    update({projects});
  }
  async function submit(e:FormEvent) {
    e.preventDefault();
    setError("");setNotice("");setBusy(true);
    try {
      const res = await fetch("/api/portfolio",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setData(result);
      setNotice("Your portfolio is live on this site.");
    } catch(err) { setError(err instanceof Error ? err.message : "Could not save."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit}>
    <fieldset disabled={busy} className="stack fields">
      <section className="panel stack">
        <h2>Profile</h2>
        <label>Location<input required value={data.location} maxLength={60} onChange={e=>update({location:e.target.value})}/></label>
        <label>Role<input required value={data.role} maxLength={85} onChange={e=>update({role:e.target.value})}/></label>
        <label>Introduction<textarea required value={data.intro} maxLength={220} onChange={e=>update({intro:e.target.value})}/></label>
        <label>Homepage summary<textarea required value={data.summary} maxLength={450} onChange={e=>update({summary:e.target.value})}/></label>
        <label>About page<textarea required rows={4} value={data.bio} maxLength={1400} onChange={e=>update({bio:e.target.value})}/></label>
      </section>
      <h2>Work</h2>
      <p>The first two projects appear on your homepage. Open any project to edit it.</p>
      {data.projects.map((p,i)=>{
        const change = (key:string,value:string)=>update({projects:data.projects.map((item,j)=>i===j?{...item,[key]:value}:item)});
        return <details key={i} className="panel" open={expanded===i} onInvalidCapture={()=>setExpanded(i)}>
          <summary className="cursor-pointer font-bold" onClick={e=>{e.preventDefault();setExpanded(expanded===i?null:i);}}>{i+1}. {p.name || "New project"}</summary>
          <div className="stack mt-6">
            <div className="actions">
              {i>0 && <button type="button" className="text-link" onClick={()=>move(i,-1)}><ArrowUp size={16}/>Move up</button>}
              {i<data.projects.length-1 && <button type="button" className="text-link" onClick={()=>move(i,1)}><ArrowDown size={16}/>Move down</button>}
              <button type="button" className="alert" onClick={()=>{
                if(confirm("Remove this project from the portfolio?")) update({projects:data.projects.filter((_,j)=>j!==i)});
              }}>Remove</button>
            </div>
            {Object.entries({name:"Project name",slug:"URL slug",category:"Category",href:"HTTPS link",stack:"Tech stack",description:"Short description"}).map(([key,label])=>
              <label key={key}>{label}<input required type={key==="href"?"url":"text"} value={p[key as keyof typeof p] || ""} onChange={e=>change(key,e.target.value)}/></label>)}
            <label>Project details<textarea required rows={5} value={p.details} onChange={e=>change("details",e.target.value)}/></label>
          </div>
        </details>;
      })}
      <button type="button" className="text-link" onClick={()=>{setExpanded(data.projects.length);update({projects:[...data.projects,{
        name:"",slug:"",category:"",href:"",stack:"",description:"",details:"",
      }]});}}><Plus size={17}/>Add project</button>
      <div className="save-bar between">
        <button className="pill" disabled={busy}>{busy?"Saving…":"Save portfolio"}</button>
        {error ? <p role="alert">{error}</p>:<p role="status">{notice}</p>}
      </div>
    </fieldset>
  </form>;
}
