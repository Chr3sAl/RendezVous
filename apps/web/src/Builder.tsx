import { apiFetch } from "./lib/api";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Heart, MapPin, Sparkles, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getVenueSuggestions } from "./data/venues";

type Locale = "en" | "fr" | "mg";
type Draft = {from:string;to:string;message:string;country:string;city:string;venue:string;date:string;time:string;theme:string;language:Locale};
type CreatedInvitation={id:string;public_path:string;management_path:string};
const empty:Draft={from:"",to:"",message:"",country:"Madagascar",city:"Antananarivo",venue:"",date:"",time:"",theme:"sweet",language:"en"};
const words={
en:{title:"Let's make it personal",sub:"A few little details make the moment yours.",steps:["The two of you","Your message","Their plan","Your style"],from:"Your name",to:"Their name",message:"Your invitation message",placeholder:"I’d really love to spend an evening with you…",country:"Country",city:"City",venue:"Restaurant or place",venueHint:"Choose a place or type your own idea",date:"Suggested date",time:"Time",theme:"Choose your feeling",themes:["Sweet Romance","Modern Love","Love Letter"],back:"Back",next:"Continue",review:"Review invitation",preview:"Live preview",question:"Would you go on a date with me?",yes:"Yes, I'd love to!",no:"Maybe another time",finish:"Looks lovely",success:"Your invitation is taking shape",successText:"Your invitation is ready. Keep your private management link safe.",close:"Back to Rendezvous",required:"Add both names to continue",optional:"They will choose the restaurant, date and time after accepting."},
fr:{title:"Créons quelque chose de personnel",sub:"Quelques détails pour rendre ce moment unique.",steps:["Vous deux","Ton message","Son choix","Ton style"],from:"Ton prénom",to:"Son prénom",message:"Ton message d’invitation",placeholder:"J’aimerais beaucoup passer une soirée avec toi…",country:"Pays",city:"Ville",venue:"Restaurant ou lieu",venueHint:"Choisis un lieu ou écris ton idée",date:"Date proposée",time:"Heure",theme:"Choisis ton ambiance",themes:["Romance douce","Amour moderne","Lettre d’amour"],back:"Retour",next:"Continuer",review:"Vérifier l’invitation",preview:"Aperçu en direct",question:"Tu voudrais sortir avec moi ?",yes:"Oui, avec plaisir !",no:"Une autre fois peut-être",finish:"C’est parfait",success:"Ton invitation prend forme",successText:"Ton invitation est prête. Conserve précieusement ton lien privé de gestion.",close:"Retour à Rendezvous",required:"Ajoute vos deux prénoms pour continuer",optional:"Cette personne choisira le restaurant, la date et l’heure après avoir accepté."},
mg:{title:"Andao hamorona zavatra manokana",sub:"Antsipiriany vitsivitsy no hahatonga ity fotoana ity ho miavaka.",steps:["Ianareo roa","Ny hafatra","Safidiny","Ny endrika"],from:"Ny anaranao",to:"Ny anarany",message:"Hafatra fanasana",placeholder:"Tena tiako raha afaka miara-mandany takariva aminao aho…",country:"Firenena",city:"Tanàna",venue:"Toeram-pisakafoana na toerana",venueHint:"Misafidiana toerana na soraty ny hevitrao",date:"Daty atolotra",time:"Ora",theme:"Fidio ny endrika tianao",themes:["Fitiavana mamy","Fitiavana maoderina","Taratasy fitiavana"],back:"Hiverina",next:"Tohizo",review:"Jereo ny fanasana",preview:"Topimaso mivantana",question:"Te hiaraka amiko hisakafo ve ianao?",yes:"Eny, tiako izany!",no:"Angamba amin’ny manaraka",finish:"Tsara izany",success:"Efa miforona ny fanasanao",successText:"Efa vonona ny fanasanao. Tehirizo tsara ny rohy manokana hitantanana azy.",close:"Hiverina any Rendezvous",required:"Ampidiro ny anaranareo roa aloha",optional:"Izy no hisafidy ny toerana, daty ary ora rehefa manaiky."}
};

export default function Builder({locale,onClose}:{locale:Locale;onClose:()=>void}) {
 const [step,setStep]=useState(0);
 const [draft,setDraft]=useState<Draft>(()=>{try{return {...empty,...JSON.parse(localStorage.getItem("rendezvous-draft")||"{}"),language:locale}}catch{return {...empty,language:locale}}});
 const [done,setDone]=useState(false);
 const [error,setError]=useState("");
 const [publishing,setPublishing]=useState(false);
 const [publishError,setPublishError]=useState("");
 const [created,setCreated]=useState<CreatedInvitation|null>(null);
 const [copyFeedback,setCopyFeedback]=useState("");
 const navigate=useNavigate();
 const t=words[locale];
 const venueSuggestions = getVenueSuggestions(draft.country,draft.city);
 useEffect(()=>{localStorage.setItem("rendezvous-draft",JSON.stringify(draft))},[draft]);
 const update=<K extends keyof Draft,>(key:K,value:Draft[K])=>setDraft(d=>({...d,[key]:value}));
 const themeClass=draft.theme==="modern"?"modern":draft.theme==="letter"?"letter":"sweet";
 const progress=useMemo(()=>((step+1)/4)*100,[step]);
 const next=()=>{if(step===0&&(!draft.from.trim()||!draft.to.trim())){setError(t.required);return}setError("");setStep(s=>Math.min(3,s+1))};
 const copyLink=async(value:string,label:string)=>{try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(value)}else{const field=document.createElement("textarea");field.value=value;field.setAttribute("readonly","");field.style.position="fixed";field.style.opacity="0";document.body.appendChild(field);field.select();const copied=document.execCommand("copy");document.body.removeChild(field);if(!copied)throw new Error("Copy unavailable")}setCopyFeedback(label+" copied")}catch{setCopyFeedback("Copy blocked by your browser. Press and hold the link to copy it.")}};
 const publish=async()=>{setPublishing(true);setPublishError("");try{const response=await apiFetch("/invitations",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({sender_name:draft.from,recipient_name:draft.to,message:draft.message||t.placeholder,language:locale,theme:draft.theme,country:draft.country,city:draft.city,venue:"",date:"",time:""})});if(!response.ok)throw new Error("The invitation service is not available yet. Please try again shortly.");const result=await response.json() as CreatedInvitation;setCreated(result);setDone(true);localStorage.removeItem("rendezvous-draft")}catch(e){setPublishError(e instanceof Error?e.message:"Could not publish your invitation.")}finally{setPublishing(false)}};
 return <div className="builder-backdrop">
  <motion.div className="builder" initial={{opacity:0,y:20,scale:.98}} animate={{opacity:1,y:0,scale:1}} transition={{duration:.25}}>
   <header className="builder-header"><a className="brand"><span className="brand-icon"><Heart size={15} fill="currentColor"/></span>rendezvous<span className="brand-period">.</span></a><div className="builder-progress"><span>{t.steps[step]}</span><div><i style={{width:progress+"%"}}/></div></div><button className="builder-close" onClick={onClose} aria-label="Close"><X/></button></header>
   {!done?<div className="builder-content">
    <div className="builder-main"><div className="builder-step-label">STEP 0{step+1} / 04</div><h1>{step===0?t.title:step===1?t.steps[1]:step===2?t.steps[2]:t.review}</h1><p className="builder-sub">{t.sub}</p>
     <AnimatePresence mode="wait">
      <motion.div key={step} className="builder-fields" initial={{opacity:0,x:12}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-12}}>
       {step===0&&<><label>{t.from}<input value={draft.from} onChange={e=>update("from",e.target.value)} placeholder="Alex"/></label><label>{t.to}<input value={draft.to} onChange={e=>update("to",e.target.value)} placeholder="Sarah"/></label></>}
       {step===1&&<><label>{t.message}<textarea rows={5} value={draft.message} onChange={e=>update("message",e.target.value)} placeholder={t.placeholder}/></label><p className="builder-hint">A personal note makes the invitation feel more like you.</p></>}
       {step===2&&<div className="builder-plan-note"><Sparkles size={20}/><h3>Leave the date to them</h3><p>{t.optional}</p></div>}
       {step===3&&<><label>{t.theme}</label><div className="builder-theme-options">{["sweet","modern","letter"].map((theme,i)=><button key={theme} className={draft.theme===theme?"selected":""} onClick={()=>update("theme",theme as Draft["theme"])}><span className={"builder-theme-art "+theme}>{["♡","✳","✉"][i]}</span><b>{t.themes[i]}</b>{draft.theme===theme&&<Check size={15}/>}</button>)}</div><div className="builder-review"><span>{draft.from||"You"} → {draft.to||"Your person"}</span><p>{draft.message||t.placeholder}</p><small>{t.optional}</small></div></>}
      </motion.div>
     </AnimatePresence>
     {error&&<p className="builder-error">{error}</p>}{publishError&&<p className="builder-error">{publishError}</p>}
     <div className="builder-actions">{step>0&&<button className="builder-back" onClick={()=>{setError("");setStep(s=>s-1)}}><ArrowLeft size={15}/>{t.back}</button>}<button className="primary-cta" onClick={()=>step===3?publish():next()} disabled={publishing}>{publishing?"Creating…":step===3?t.finish:t.next}<ArrowRight size={16}/></button></div>
    </div>
    <aside className="builder-preview"><div className="builder-preview-top"><span>{t.preview}</span><span>LIVE ✦</span></div><div className={"builder-card "+themeClass}><div className="builder-card-stamp">♡</div><small>RENDEZVOUS</small><div className="builder-card-flower">✿</div><p>{t.question}</p><h2>{draft.to||"your person"}</h2><div className="builder-card-message">{draft.message||t.placeholder}</div><div className="builder-card-yes">{t.yes}</div><div className="builder-card-no">{t.no}</div><small className="builder-card-from">FROM {draft.from||"SOMEONE WHO CARES"}</small><footer>MADE WITH A LITTLE COURAGE</footer></div><p className="builder-preview-note"><Sparkles size={13}/> Your invitation updates as you create it.</p></aside>
   </div>:<div className="builder-success"><div className="builder-success-icon"><Heart fill="currentColor"/></div><span className="builder-step-label">RENDEZVOUS</span><h1>{t.success}</h1><p>{t.successText}</p><div className="builder-success-preview"><b>{draft.from}</b><span>♡</span><b>{draft.to}</b></div>{created&&<div className="share-links"><label>PUBLIC INVITATION LINK<a href={created.public_path} target="_blank" rel="noreferrer">{window.location.origin+created.public_path}</a><button onClick={()=>void copyLink(window.location.origin+created.public_path,"Invitation link")}>Copy invitation link</button></label><label>PRIVATE MANAGEMENT LINK<a href={created.management_path} target="_blank" rel="noreferrer">{window.location.origin+created.management_path}</a><button onClick={()=>void copyLink(window.location.origin+created.management_path,"Private edit link")}>Copy private edit link</button><small>Keep this private link safe. Anyone with it can manage or delete your invitation.</small></label></div>}<button className="primary-cta" onClick={()=>{onClose();if(created)navigate(created.public_path)}}>{created?"Open invitation":t.close}<Check size={16}/></button></div>}
  </motion.div>
 </div>
}
