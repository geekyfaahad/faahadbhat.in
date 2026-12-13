"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, CheckCircle } from "lucide-react";

export function ContactForm() {
  const [status,setStatus] = useState("idle");
  const [error,setError] = useState("");
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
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
  </div> : <form className="panel stack fields" onSubmit={submit}>
    <label>Your name<input name="name" required maxLength={100} autoComplete="name"/></label>
    <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
    <label>Message<textarea name="message" required maxLength={4000} rows={6} placeholder="What are you working on?"/></label>
    {error && <p role="alert">{error}</p>}
    <button className="pill" disabled={status==="sending"}>{status==="sending"?"Sending…":"Send message"} <ArrowUpRight size={17}/></button>
  </form>;
}
