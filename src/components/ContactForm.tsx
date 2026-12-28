"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, CheckCircle } from "lucide-react";

export function ContactForm() {
  const [status,setStatus] = useState("idle");
  const [error,setError] = useState("");
  const [meeting,setMeeting] = useState(false);
  const [source,setSource] = useState("");
  useEffect(()=>{
    if (window.location.hash !== "#meeting") return;
    setMeeting(true);
    if (!document.referrer) return;
    const ref = new URL(document.referrer);
    if (ref.origin === location.origin && /^\/blog\/[a-z0-9-]{1,100}$/.test(ref.pathname)) {
      setSource(ref.pathname);
    }
  },[]);
  const context = source ? "\n\nMeeting request from " + source : "";
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    if (context && String(body.message).trim()) body.message += context;
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/contact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      if (!res.ok) throw new Error((await res.json()).error);
      setStatus("sent");
    } catch(e) {
      setStatus("idle");
      setError(e instanceof Error && e.message || "Please try again or email me directly.");
    }
  }
  return status==="sent" ? <div role="status" className="panel stack">
    <CheckCircle size={34}/><h2>Message received.</h2><p>Thanks for reaching out. I’ll reply by email.</p>
    <button className="text-link" onClick={()=>setStatus("idle")}>Send another message</button>
  </div> : <form id="meeting" className="panel stack fields" onSubmit={submit}>
    {meeting && <div><h2>Request a project meeting</h2>
      <p>Describe the project and suggest two times with your time zone. Mention if you’d prefer to meet in Srinagar or online. I’ll reply by email to confirm.</p>
    </div>}
    <label>Your name<input name="name" required maxLength={100} autoComplete="name"/></label>
    <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
    <label>Message<textarea name="message" required maxLength={4000-context.length} rows={6} placeholder="What are you working on?"/></label>
    {source && <p style={{overflowWrap:"anywhere"}}>Included with your message · {source}{" "}
      <button type="button" className="underline" onClick={()=>setSource("")}>Remove</button></p>}
    {error && <p role="alert">{error}</p>}
    <button className="pill" disabled={status==="sending"}>{status==="sending"?"Sending…":meeting?"Request meeting":"Send message"} <ArrowUpRight size={17}/></button>
  </form>;
}
