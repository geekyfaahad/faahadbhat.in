import Link from "next/link";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Site, SectionHeading } from "../../../src/components/Site";
import { articleDate, ArticleList } from "../../../src/components/Writing";
import { articles, cleanHtml } from "../../../lib/content";
import { articleKeywords, publisher, cover, coverAlt, matches, origin } from "../../../lib/blogUrls";
import { description, related } from "../../../lib/blogSeo";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{id:string}>; searchParams:Promise<Record<string,string|string[]|undefined>> };
const list = cache(articles);
async function find(props:Props) {
  const {id}=await props.params;
  const posts = await list();
  const post=posts.find(p=>matches(p,id));
  if (!post) notFound();
  if (post.slug!==id) {
    const query = new URLSearchParams();
    for(const [key,value] of Object.entries(await props.searchParams)) {
      if(value!==undefined) for(const v of [value].flat()) query.append(key,v);
    }
    permanentRedirect("/blog/"+post.slug+(query.size?"?"+query:""));
  }
  return post;
}

const {name,url:authorUrl} = publisher;
const author = {name,url:authorUrl};
export async function generateMetadata(props:Props):Promise<Metadata> {
  const post=await find(props);
  const url=origin+"/blog/"+post.slug;
  const title=post.seoTitle || post.title;
  const image={url:cover(post),alt:coverAlt(post)};
  return {
    keywords:articleKeywords(post),
    title:{absolute:title},description:description(post),authors:[author],alternates:{canonical:url},
    openGraph:{type:"article",siteName:name,title,description:description(post),url,
      publishedTime:post.publishAt ?? post.date,modifiedTime:post.updatedAt,authors:[author.url],tags:articleKeywords(post),images:[image]},
    twitter:{card:"summary_large_image",title,description:description(post),images:[image]},
  };
}

export default async function Post(props:Props) {
  const post=await find(props);
  const url=origin+"/blog/"+post.slug;
  const posts = await list();
  const more=related(post,posts);
  const schema = {
    "@context":"https://schema.org","@graph":[
      {"@type":"BlogPosting","@id":url+"#article",url,mainEntityOfPage:url,headline:post.title,
        description:description(post),image:cover(post),datePublished:post.publishAt ?? post.date,dateModified:post.updatedAt,
        author:{"@type":"Person",...author},publisher,inLanguage:"en",keywords:articleKeywords(post)},
      {"@type":"BreadcrumbList",itemListElement:[["Home",origin+"/"],["Writing",origin+"/blog"],[post.title,url]]
        .map(([name,item],i)=>({"@type":"ListItem",position:i+1,name,item}))},
    ]
  };
  const html=cleanHtml(post.content).replace(/href="\/blog\/([\w-]+)"/g,(link,key)=>{
    const dest=posts.find(p=>matches(p,key));
    return dest?'href="/blog/'+dest.slug+'"':link;
  });
  return <Site>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
    <article className="reading">
      <nav aria-label="Breadcrumb" className="back flex-wrap"><Link href="/">Home</Link> / <Link href="/blog">Writing</Link> / <span aria-current="page">{post.title}</span></nav>
      <h1>{post.title}</h1>
      <div className="place flex-wrap mb-8"><Link href="/about" rel="author" className="underline">{name}</Link> ·
        <time dateTime={post.publishAt ?? post.date}>{articleDate(post.date)}</time> · {post.readTime}
        {post.updatedAt.slice(0,10)!==post.date && <span> · Updated <time dateTime={post.updatedAt}>{articleDate(post.updatedAt)}</time></span>}
      </div>
      {post.featuredImage && <div className="mb-8 rounded-xl overflow-hidden">
        {/* External images are owner-selected and loaded directly, never fetched by the server. */}
        <img src={post.featuredImage} alt={post.imageAlt} referrerPolicy="no-referrer" />
      </div>}
      <div className="prose-body" dangerouslySetInnerHTML={{__html:html}}/>
      {post.tags.length > 0 && (
        <form className="actions" role="search" aria-label="Search articles by topic" action="/blog" method="get">
          {post.tags.map(tag => (
            <button className="text-link" key={tag} type="submit" name="q" value={tag}>#{tag}</button>
          ))}
        </form>
      )}
      <Link href="/blog" className="back"><ArrowLeft size={17}/> All writing</Link>
    </article>
    {more.length>0 && <section className="block-section"><SectionHeading>Related articles</SectionHeading><ArticleList posts={more}/></section>}
  </Site>;
}
