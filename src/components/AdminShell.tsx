import { privateRobots } from "../../lib/robots";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { verifyToolsAdminRequest } from "../../lib/toolsAdminSession";
import { Brand } from "./SiteHeader";
import { Login, SignOut } from "./Login";

const sections = {
  "Portfolio": "/blog/admin/portfolio",
  "Writing": "/blog/admin",
  "Tools": "/blog/admin/tools",
  "Pages": "/page-generator",
  "Inbox": "/blog/admin/inbox",
};
export const adminMetadata = { title:"Site admin", robots:privateRobots };
export async function AdminShell({section,children}:{section?:keyof typeof sections; children?:React.ReactNode}) {
  const session = verifyToolsAdminRequest(new Request("https://localhost", {headers:await headers()}));
  if (!session) return <Login destination={section ? sections[section] : "/blog/admin"}/>;
  if (!section) redirect("/blog/admin");
  return <div className="wrap admin-area">
    <header className="between"><Brand/><SignOut/></header>
    <nav aria-label="Site admin">{Object.entries(sections).map(([label,url]) =>
      <Link key={url} href={url} prefetch={false} aria-current={section===label?"page":undefined}>{label}</Link>)}</nav>
    <main><h1>{section}<em>.</em></h1>{children}</main>
  </div>;
}
