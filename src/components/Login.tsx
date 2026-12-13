"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, ArrowRight, LogOut } from "lucide-react";
import Image from "next/image";
import { Brand } from "./SiteHeader";

const url = "/api/tools-admin/session";

export function Login({destination}:{destination:string}) {
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function signIn(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch(url, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      });
      if (res.ok) { window.location.replace(destination); return; }
      setError((await res.json()).error || "Unable to sign in.");
    } catch { setError("Unable to reach the server. Try again."); }
    setBusy(false);
  }
  return <main className="login-page wrap">
    <div><Brand/>
      <form onSubmit={signIn} className="stack fields">
        <div><span className="eyebrow">Site admin</span><h1>Sign in<em>.</em></h1></div>
        <label>Username<input name="username" autoComplete="username" autoCapitalize="none" required/></label>
        <div className="pass-field">
          <label>Password<input type={show?"text":"password"} name="password" autoComplete="current-password" required/></label>
          <button type="button" aria-label={show?"Hide password":"Show password"} onClick={()=>setShow(!show)}>
            {show?<EyeOff size={20}/>:<Eye size={20}/>}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="pill" disabled={busy}>{busy?"Signing in…":"Sign in"} <ArrowRight size={17}/></button>
      </form>
    </div>
    <Image unoptimized priority src="/kashmir.webp" width={1536} height={1024} alt=""/>
  </main>;
}

export function SignOut() {
  const [error,setError] = useState(false);
  async function logout() {
    try {
      const res = await fetch(url,{method:"DELETE"});
      if (res.ok) { window.location.replace("/login"); return; }
    } catch { /* Keep the retry control available while offline. */ }
    setError(true);
  }
  return <button className="text-link" onClick={logout}>{error ? "Retry sign out":"Sign out"} <LogOut size={17}/></button>;
}
