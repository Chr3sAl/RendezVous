import { apiFetch } from "./lib/api";
import { useEffect,useState } from "react";
import { useParams } from "react-router-dom";
import { Check, Heart, Trash2 } from "lucide-react";
type Details={invitation:{id:string;sender_name:string;recipient_name:string;message:string;status:string;venue:string;city:string;country:string};response:null|{answer:string;selected_date:string;selected_time:string;selected_location:string;note:string}};
export default function Management(){const {token=""}=useParams();const [data,setData]=useState<Details|null>(null);const [error,setError]=useState("");const [deleted,setDeleted]=useState(false);
 useEffect(()=>{apiFetch("/manage/"+encodeURIComponent(token)).then(r=>{if(!r.ok)throw new Error("This private management link is invalid or expired.");return r.json()}).then(setData).catch(e=>setError(e.message||"Could not load invitation."))},[token]);
 const remove=async()=>{if(!confirm("Delete this invitation? This cannot be undone."))return;const r=await apiFetch("/manage/"+encodeURIComponent(token),{method:"DELETE"});if(r.ok)setDeleted(true);else setError("Could not delete invitation.")};
 if(deleted)return <main className="recipient-page"><section className="recipient-panel"><Check/><h1>Invitation deleted</h1></section></main>;
 if(error)return <main className="recipient-page"><section className="recipient-panel"><Heart/><h1>Rendezvous</h1><p>{error}</p></section></main>;
 if(!data)return <main className="recipient-page"><p>Loading your invitation…</p></main>;
 return <main className="recipient-page"><section className="recipient-panel management-panel"><div className="recipient-brand"><Heart fill="currentColor"/> RENDEZVOUS</div><small>PRIVATE INVITATION DASHBOARD</small><h1>{data.invitation.recipient_name}</h1><p>{data.invitation.message}</p><div className="management-status">{data.response?<><b>Response: {data.response.answer==="yes"?"Accepted":"Declined"}</b><p>{[data.response.selected_location,data.response.selected_date,data.response.selected_time].filter(Boolean).join(" · ")}</p>{data.response.note&&<p>{data.response.note}</p>}</>:<span>Waiting for a response…</span>}</div><button className="recipient-no" onClick={remove}><Trash2 size={15}/> Delete invitation</button></section></main>
}
