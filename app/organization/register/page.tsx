"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import { SECURITY_QUESTIONS } from "@/lib/security-questions";

export default function OrganizationRegister(){
  const router=useRouter();
  const [sessionId,setSessionId]=useState("");
  const [fullName,setFullName]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [q1,setQ1]=useState(""); const [a1,setA1]=useState("");
  const [q2,setQ2]=useState(""); const [a2,setA2]=useState("");
  const [q3,setQ3]=useState(""); const [a3,setA3]=useState("");
  const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  useEffect(()=>setSessionId(new URLSearchParams(window.location.search).get("session_id")||""),[]);
  const options=(selected:string)=><><option value="">Select a security question</option>{SECURITY_QUESTIONS.map(q=><option key={q.id} value={q.id} disabled={[q1,q2,q3].includes(q.id)&&selected!==q.id}>{q.label}</option>)}</>;

  async function submit(e:FormEvent){
    e.preventDefault(); setBusy(true); setMessage("");
    try{
      const res=await fetch("/api/organization/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sessionId,fullName,email,password,securityAnswers:[{question:q1,answer:a1},{question:q2,answer:a2},{question:q3,answer:a3}]})});
      const data=await res.json().catch(()=>({}));
      if(!res.ok){setMessage(data.error||"Unable to create organization administrator account.");return;}
      setMessage("Organization administrator account created. Sign in to manage your learner seats.");
      setTimeout(()=>router.push("/login?next=/organization/admin"),900);
    }catch{setMessage("Unable to reach account services. Please try again.");}
    finally{setBusy(false);}
  }

  if(!sessionId) return <main><Header/><section className="auth-shell"><div className="auth-card"><h1>Organization access required</h1><p>Contact us for organization pricing and setup. If you already have an administrator account, sign in below. Existing paid checkout sessions can still use their registration link.</p><Link className="button full" href="/organizations">Request organization pricing</Link><small><Link href="/login?mode=admin">Admin Login</Link></small></div></section></main>;
  return <main><Header/><section className="auth-shell"><form className="auth-card" onSubmit={submit}>
    <span className="eyebrow">ORGANIZATION ADMIN</span><h1>Create the purchaser account</h1><p>The purchaser becomes the primary administrator. This admin account does not use one of the learner seats.</p>
    {message&&<div className="notice" role="status">{message}</div>}
    <label>Full name<input required value={fullName} onChange={e=>setFullName(e.target.value)}/></label>
    <label>Purchase email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>Password<input type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></label>
    <div className="notice"><strong>Account recovery questions</strong><br/>Choose three different questions.</div>
    <label>Security question 1<select required value={q1} onChange={e=>setQ1(e.target.value)}>{options(q1)}</select></label><label>Answer 1<input type="password" minLength={2} required value={a1} onChange={e=>setA1(e.target.value)}/></label>
    <label>Security question 2<select required value={q2} onChange={e=>setQ2(e.target.value)}>{options(q2)}</select></label><label>Answer 2<input type="password" minLength={2} required value={a2} onChange={e=>setA2(e.target.value)}/></label>
    <label>Security question 3<select required value={q3} onChange={e=>setQ3(e.target.value)}>{options(q3)}</select></label><label>Answer 3<input type="password" minLength={2} required value={a3} onChange={e=>setA3(e.target.value)}/></label>
    <button className="button full" disabled={busy}>{busy?"Creating administrator…":"Create organization administrator"}</button>
  </form></section></main>;
}
