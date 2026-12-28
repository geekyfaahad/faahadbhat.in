import { ImageResponse } from "next/og";
import { articles } from "../../../../lib/content";

export const dynamic = "force-dynamic";
export async function GET(_req:Request, {params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const post=(await articles()).find(p=>p.slug===id);
  if (!post) return new Response(null,{status:404});
  // The bundled social image font lacks the rupee glyph.
  const title=(post.seoTitle || post.title).replaceAll("₹","Rs. ");
  return new ImageResponse(<div style={{
    width:"100%", height:"100%",display:"flex",flexDirection:"column",justifyContent:"space-between",
    padding:68,background:"#faf9f5",color:"#1a1a18",borderTop:"18px solid #ef4924",
  }}>
    <div style={{display:"flex",fontSize:34,color:"#ad3414"}}>Faahad Bhat / Writing</div>
    <div style={{display:"flex",fontSize:title.length>120?44:title.length>75?58:78,lineHeight:1.1,letterSpacing:-2,wordBreak:"break-word"}}>{title}</div>
    <div style={{display:"flex",fontSize:28}}>{post.date} · {post.readTime}</div>
  </div>,{ width:1200,height:630,headers:{"Cache-Control":"public, max-age=3600"} });
}
