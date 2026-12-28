"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArticleSeo } from "./ArticleSeo";
import { scheduled } from "../../lib/blogSeo";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import type { Article, Message, SitePage } from "../../lib/content";

async function request(url:string, method = "GET", body?:FormData | object) {
  const multipart = body instanceof FormData;
  const res = await fetch(url, {
    method, cache:"no-store",
    headers:body && !multipart ? {"Content-Type":"application/json"} : undefined,
    body:multipart ? body : JSON.stringify(body),
  });
  if (res.status === 401) {
    window.location.reload();
    throw new Error("Please sign in again.");
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Please try again.");
  return data;
}

function useRecords<T>(url:string, key:string) {
  const [records,setRecords] = useState<T[]>([]);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(true);
  const refresh = useCallback(async (mutate?:()=>Promise<void>)=>{
    setError("");
    setBusy(true);
    try {
      if (mutate) await mutate();
      setRecords((await request(url))[key]);
    } catch(e) { setError(e instanceof Error ? e.message : "Unable to load records."); }
    finally { setBusy(false); }
  },[url,key]);
  useEffect(()=>{ void refresh(); },[refresh]);
  const status = error ? <p role="alert" className="alert">{error} <button className="underline" onClick={()=>refresh()}>Refresh</button></p>
    : busy ? <p role="status">Working…</p> : null;
  return { records, refresh, status, busy };
}

function releaseTime(post:Partial<Article>) {
  return new Date(post.publishAt!).toLocaleString("en-IN",{
    timeZone:"Asia/Kolkata",day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"
  }) + " IST";
}

function Editor({post, posts, onDone, cancel}:{posts:Article[];post:Partial<Article>;onDone:()=>void;cancel:()=>void}) {
  const [draft,setDraft]=useState(post);
  function insert(link:Article) {
    const el=area.current!;
    const title=link.title.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
    el.setRangeText('<a href="/blog/'+link.slug+'">'+title+'</a>',el.selectionStart,el.selectionEnd,"end");
    setDraft(prev=>({...prev,content:el.value}));
    setPreview(null);
    el.focus();
  }
  const area = useRef<HTMLTextAreaElement>(null);
  const [preview,setPreview] = useState<string | null>(null);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  function wrap(tag:string) {
    const el = area.current!;
    const start = el.selectionStart;
    const text = el.value.slice(start,el.selectionEnd) || "Text";
    el.setRangeText("<"+tag+">"+text+"</"+tag+">",start,el.selectionEnd);
    setDraft(prev=>({...prev,content:el.value}));
    el.focus();
    el.setSelectionRange(start+tag.length+2,start+tag.length+2+text.length);
  }
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    if (!action) return;
    setBusy(true);
    setError("");
    try {
      if (action==="preview") {
        setPreview((await request("/api/blog/preview","POST",{content:data.get("content")})).html);
      } else {
        await request("/api/blog"+(post.id?"/"+post.id:""),post.id?"PATCH":"POST",{
          ...Object.fromEntries(data),
          tags:String(data.get("tags")).split(",").map(s=>s.trim()).filter(Boolean),
          published:action==="publish",
        });
        onDone();
      }
    } catch(err) { setError(err instanceof Error?err.message:"Could not save."); }
    finally { setBusy(false); }
  }
  return <form className="stack fields panel" onSubmit={submit} onInput={event=>{
    const {name,value}=event.target as HTMLInputElement;
    setDraft(prev=>({...prev,[name]:name==="tags"?value.split(","):value}));
  }}>
    <div className="between"><h2>{post.id?"Edit post":"New post"}</h2>
      <button type="button" onClick={cancel} disabled={busy}>Cancel</button>
    </div>
    {scheduled(post) && <p>Release time · {releaseTime(post)}. Drafts stay private until you resume publication.</p>}
    <label>Title<input name="title" defaultValue={post.title} required maxLength={220}/></label>
    <label>Excerpt<textarea name="excerpt" defaultValue={post.excerpt} rows={2} maxLength={600}/></label>
    <label>Tags, separated by commas<input name="tags" defaultValue={post.tags?.join(", ")}/></label>
    <div className="actions toolbar">
      {preview===null ? <>
        {Object.entries({h2:"Heading",strong:"Bold",em:"Italic",blockquote:"Quote",pre:"Code"}).map(([tag,label])=>
          <button type="button" key={tag} onClick={()=>wrap(tag)}>{label}</button>)}
        <button type="submit" value="preview" disabled={busy} formNoValidate>Preview</button></>
        : <button type="button" onClick={()=>setPreview(null)}>Back to editor</button>}
    </div>
    <label hidden={preview!==null} style={preview!==null?{display:"none"}:undefined}>Post (text or HTML)
      <textarea ref={area} rows={14} name="content" defaultValue={post.content} required maxLength={400000}/>
    </label>
    {preview!==null && <div className="prose-body" dangerouslySetInnerHTML={{__html:preview}}/>}
    <ArticleSeo draft={draft} posts={posts} insert={insert}/>
    {error && <p role="alert">{error}</p>}
    <div className="actions">
      <button className="pill" value="publish" disabled={busy}>{scheduled(post)?"Save and schedule":post.published?"Save changes":"Publish"}</button>
      <button className="pill outline-pill" value="draft" disabled={busy}>{post.published?"Move to drafts":"Save draft"}</button>
    </div>
  </form>;
}

export function PostsAdmin() {
  const {records,refresh,status,busy} = useRecords<Article>("/api/blog","posts");
  const [editing,setEditing] = useState<Partial<Article>|null>(null);
  if (editing) return <Editor posts={records} post={editing} cancel={()=>setEditing(null)} onDone={()=>{setEditing(null);refresh();}}/>;
  return <div className="stack">
    <div className="between">
      <button className="pill" onClick={()=>setEditing({})}><Plus size={17}/>New post</button>
      <a className="text-link" href="/api/blog" download="articles.json">Export articles</a>
    </div>
    {status}
    {records.map(post=><section key={post.id} className="record between">
      <div><span className="eyebrow">{!post.published?"Draft":scheduled(post)?"Scheduled":"Published"} · {scheduled(post)?releaseTime(post):post.date}</span>
        <h2>{post.published && !scheduled(post)?<Link href={"/blog/"+post.slug}>{post.title}</Link>:post.title}</h2>
      </div>
      <div className="actions">
        <button disabled={busy} onClick={()=>setEditing(post)}>Edit</button>
        <button disabled={busy} onClick={()=>refresh(()=>request("/api/blog/"+post.id+"/publish","PATCH",{published:!post.published}))}>
          {scheduled(post)?(post.published?"Pause":"Resume schedule"):(post.published?"Unpublish":"Publish")}
        </button>
        <button disabled={busy} className="alert" onClick={()=>{
          if (confirm("Delete “"+post.title+"” permanently?")) refresh(()=>request("/api/blog/"+post.id,"DELETE"));
        }}>Delete</button>
      </div>
    </section>)}
  </div>;
}

export function PagesAdmin() {
  const {records,refresh,status,busy} = useRecords<SitePage>("/api/pages","pages");
  return <div className="stack">
    <form className="panel stack fields" onSubmit={e=>{
      e.preventDefault();
      const form=e.currentTarget;
      refresh(async()=>{await request("/api/pages","POST",new FormData(form));form.reset();});
    }}>
      <h2>Publish a static site</h2>
      <p>Upload a ZIP with index.html at its root. Use relative asset links. The site opens in a sandboxed frame.</p>
      <label>URL slug<input required name="slug" maxLength={80} pattern="[a-z0-9][a-z0-9_\-]*" placeholder="my-project"/></label>
      <label>ZIP archive · up to 32 MiB<input required type="file" name="file" accept=".zip"/></label>
      <button className="pill" disabled={busy}>Publish page <ArrowUpRight size={17}/></button>
    </form>
    {status}
    {records.map(page=><section className="record between" key={page.id}>
      <Link className="text-link" href={"/"+page.slug}>/{page.slug} <ArrowUpRight size={17}/></Link>
      <button disabled={busy} className="alert" onClick={()=>{
        if (confirm("Delete /"+page.slug+" permanently?")) refresh(()=>request("/api/pages/"+page.id,"DELETE"));
      }}>Delete</button>
    </section>)}
  </div>;
}

export function Inbox() {
  const {records,refresh,status,busy} = useRecords<Message>("/api/contact","messages");
  return <div className="stack">
    <div className="between"><p>Messages from your contact form</p>
      <button className="text-link" disabled={busy} onClick={()=>refresh()}>Refresh</button></div>
    {status || (!records.length && <p>No messages yet.</p>)}
    {records.map(item=><article className="panel stack" key={item.id}>
      <div><small>{new Date(item.createdAt).toLocaleString()}</small><h2>{item.name}</h2>{item.email}</div>
      <p className="whitespace-pre-wrap">{item.message}</p>
      <div className="between">
        <a className="text-link" href={"mailto:"+encodeURIComponent(item.email).replace("%40","@")}>Reply by email <ArrowUpRight size={17}/></a>
        <button className="alert" disabled={busy} onClick={()=>{
          if (confirm("Delete this message permanently?")) refresh(()=>request("/api/contact","DELETE",{id:item.id}));
        }}>Delete</button>
      </div>
    </article>)}
  </div>;
}
