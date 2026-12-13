"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import avatar from "./avatar.webp";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";

export function Brand() {
  return <Link className="brand" href="/" aria-label="Faahad Bhat home">
    <Image src={avatar} width={42} height={42} alt="" loading="eager" unoptimized />
    Faahad Bhat
  </Link>;
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  return <header className="mast wrap" onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}>
    <Brand />
    <nav aria-label="Main" id="navigation" className={open ? "expanded" : ""}>
      {Object.entries({"/work":"Work", "/about":"About", "/blog":"Writing", "/tools":"Tools"}).map(([href, label]) =>
        <Link key={href} href={href} onClick={() => setOpen(false)}
          aria-current={path === href || path.startsWith(href + "/") ? "page" : undefined}>{label}</Link>)}
    </nav>
    <Link href="/contact" prefetch={false} className="pill">Let’s talk <ArrowUpRight size={17} /></Link>
    <button className="menu" aria-expanded={open} aria-controls="navigation"
      aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
      {open ? <X/> : <Menu/>}
    </button>
  </header>;
}
