export interface Env { DB: D1Database; ASSETS: Fetcher; WEB_ORIGIN?: string }
type Locale="en"|"fr"|"mg"; type Theme="sweet"|"modern"|"letter";
const json=(data:unknown,status=200,headers:HeadersInit={})=>{const responseHeaders=new Headers(headers);responseHeaders.set("content-type","application/json; charset=utf-8");responseHeaders.set("cache-control","no-store");return new Response(JSON.stringify(data),{status,headers:responseHeaders})};
const cors=(request:Request,env:Env)=>{const origin=request.headers.get("Origin")||"*";const allowed=env.WEB_ORIGIN||"*";return {"access-control-allow-origin":allowed==="*"?"*":(origin===allowed?origin:allowed),"access-control-allow-methods":"GET,POST,PATCH,DELETE,OPTIONS","access-control-allow-headers":"content-type","vary":"Origin"};};
const randomToken=(bytes=24)=>{const data=new Uint8Array(bytes);crypto.getRandomValues(data);return [...data].map(v=>v.toString(16).padStart(2,"0")).join("");};
const digest=async(value:string)=>{const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,"0")).join("");};
const clean=(value:unknown,max=500)=>typeof value==="string"?value.trim().slice(0,max):"";
const allowedLocales:Locale[]=["en","fr","mg"];const allowedThemes:Theme[]=["sweet","modern","letter"];
export default { async fetch(request:Request,env:Env):Promise<Response>{
 const headers=cors(request,env);if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
 const url=new URL(request.url);const path=url.pathname.endsWith("/")?url.pathname.slice(0,-1):url.pathname;
 try{
  if(path==="/api/v1/health"&&request.method==="GET")return json({ok:true,service:"rendezvous-api"},200,headers);
  if(path==="/api/v1/invitations"&&request.method==="POST"){
   const body=await request.json() as Record<string,unknown>;const sender=clean(body.sender_name,80),recipient=clean(body.recipient_name,80),message=clean(body.message,1200);
   if(!sender||!recipient||!message)return json({error:"sender_name, recipient_name and message are required"},400,headers);
   const language=allowedLocales.includes(body.language as Locale)?body.language as Locale:"en";const theme=allowedThemes.includes(body.theme as Theme)?body.theme as Theme:"sweet";
   const id=randomToken(16),managementToken=randomToken(32),tokenHash=await digest(managementToken);const now=new Date().toISOString();
   await env.DB.prepare("INSERT INTO invitations (id, sender_name, recipient_name, message, language, theme, country, city, venue, suggested_date, suggested_time, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)").bind(id,sender,recipient,message,language,theme,clean(body.country,80),clean(body.city,100),clean(body.venue,160),clean(body.date,20),clean(body.time,10),now,now).run();
   await env.DB.prepare("INSERT INTO invitation_secrets (invitation_id, management_token_hash, created_at) VALUES (?, ?, ?)").bind(id,tokenHash,now).run();
   return json({id,management_token:managementToken,public_path:"/i/"+id,management_path:"/manage/"+managementToken},201,headers);
  }
  const invitationPrefix="/api/v1/invitations/";
  if(path.startsWith(invitationPrefix)){
   const suffix=path.slice(invitationPrefix.length);const isResponse=suffix.endsWith("/respond");const id=isResponse?suffix.slice(0,-8):suffix;
   if(!/^[a-f0-9]{32}$/.test(id))return json({error:"Not found"},404,headers);
   if(!isResponse&&request.method==="GET"){
    const item=await env.DB.prepare("SELECT id, sender_name, recipient_name, message, language, theme, country, city, venue, suggested_date, suggested_time, status, created_at FROM invitations WHERE id=? AND status='active'").bind(id).first();
    return item?json(item,200,headers):json({error:"Invitation not found"},404,headers);
   }
   if(isResponse&&request.method==="POST"){
    const body=await request.json() as Record<string,unknown>;const answer=body.answer;
    if(answer!=="yes"&&answer!=="no")return json({error:"answer must be yes or no"},400,headers);
    const exists=await env.DB.prepare("SELECT id FROM invitations WHERE id=? AND status='active'").bind(id).first();if(!exists)return json({error:"Invitation not found"},404,headers);
    const now=new Date().toISOString();await env.DB.prepare("INSERT INTO responses (invitation_id, answer, selected_date, selected_time, selected_location, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(invitation_id) DO UPDATE SET answer=excluded.answer, selected_date=excluded.selected_date, selected_time=excluded.selected_time, selected_location=excluded.selected_location, note=excluded.note, updated_at=excluded.updated_at").bind(id,answer,clean(body.date,20),clean(body.time,10),clean(body.location,200),clean(body.note,500),now,now).run();
    return json({ok:true},200,headers);
   }
  }
  const managePrefix="/api/v1/manage/";
  if(path.startsWith(managePrefix)&&(request.method==="GET"||request.method==="DELETE")){
   const token=path.slice(managePrefix.length);if(!/^[a-f0-9]{64}$/.test(token))return json({error:"Invalid management link"},404,headers);
   const tokenHash=await digest(token);const owner=await env.DB.prepare("SELECT invitation_id FROM invitation_secrets WHERE management_token_hash=?").bind(tokenHash).first<{invitation_id:string}>();if(!owner)return json({error:"Invalid management link"},404,headers);
   if(request.method==="DELETE"){await env.DB.batch([env.DB.prepare("DELETE FROM responses WHERE invitation_id=?").bind(owner.invitation_id),env.DB.prepare("DELETE FROM invitation_secrets WHERE invitation_id=?").bind(owner.invitation_id),env.DB.prepare("DELETE FROM invitations WHERE id=?").bind(owner.invitation_id)]);return json({ok:true},200,headers);}
   const invitation=await env.DB.prepare("SELECT id, sender_name, recipient_name, message, language, theme, country, city, venue, suggested_date, suggested_time, status, created_at FROM invitations WHERE id=?").bind(owner.invitation_id).first();const response=await env.DB.prepare("SELECT answer, selected_date, selected_time, selected_location, note, created_at, updated_at FROM responses WHERE invitation_id=?").bind(owner.invitation_id).first();return json({invitation,response},200,headers);
  }
  if(!path.startsWith("/api/"))return env.ASSETS.fetch(request);
  return json({error:"Not found"},404,headers);
 }catch(error){console.error("Rendezvous API error",error);return json({error:"Unexpected server error"},500,headers)}
}};
