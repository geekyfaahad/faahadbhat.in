import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { Article } from "../../lib/content";

export function articleDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
}

export function ArticleList({posts, heading:Heading="h3"}: {heading?:"h2"|"h3"; posts: Pick<Article, "id"|"slug"|"title"|"date"|"readTime">[]}) {
  return <div className="writing-list">
    {posts.map(p => <Link href={"/blog/" + p.slug} key={p.id}>
      <time dateTime={p.date}>{articleDate(p.date)}</time>
      <Heading id={"article-"+p.slug}>{p.title}</Heading><span>{p.readTime}</span><ArrowUpRight size={20}/>
    </Link>)}
  </div>;
}
