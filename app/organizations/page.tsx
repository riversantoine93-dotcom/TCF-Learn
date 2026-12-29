"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { ORGANIZATION_PLANS, ORGANIZATION_PLAN_KEYS, type OrganizationPlanKey } from "@/lib/organization-plans";
import "./organizations.css";

const SALES_EMAIL = "theconvictionfictionpodcast@gmail.com";

export default function OrganizationsPage(){
  const [organizationName,setOrganizationName]=useState("");
  const [selected,setSelected]=useState<OrganizationPlanKey>("org-10");
  const [message,setMessage]=useState("");
  const selectedPlan = ORGANIZATION_PLANS[selected];

  function contactForPricing(){
    const subject = encodeURIComponent("TCF Learn " + selectedPlan.seats + "-Seat Organization Pricing");
    const body = encodeURIComponent(
      "Hello TCF Learn,\n\nI would like pricing information for the " + selectedPlan.seats + "-seat organization package.\nOrganization: " + (organizationName.trim() || "Not provided") + "\n\nThank you."
    );
    window.location.href = "mailto:" + SALES_EMAIL + "?subject=" + subject + "&body=" + body;
  }

  function submit(e:FormEvent){
    e.preventDefault();
    if(!organizationName.trim()){setMessage("Enter your organization or institution name first.");return;}

    setMessage("");
    contactForPricing();
  }

  return <main><Header/><section className="organization-page">
    <div className="organization-shell">
      <span className="eyebrow">YOUR BRAND. OUR CURRICULUM. THEIR FUTURE.</span>
      <h1>Equip a full cohort with all 40 TCF Learn courses.</h1>
      <p className="organization-lead">Every learner seat includes the complete course catalog across <strong>Reentry &amp; Growth</strong>, Trade Skills, Technology, and Teen &amp; Young Adult learning. A separate primary organization administrator can manage learner progress from one console. Contact us for cohort pricing or to discuss white-label licensing.</p>

      <div className="organization-plan-grid">
        {ORGANIZATION_PLAN_KEYS.map(key=>{const plan=ORGANIZATION_PLANS[key];return <button key={key} type="button" className={"organization-plan-card "+(selected===key?"selected":"")} aria-pressed={selected===key} onClick={()=>setSelected(key)}>
          <small>{plan.badge}</small>
          <h2 className="contact-price">Contact for pricing</h2>
          <strong>{plan.label}</strong>
          <p>{plan.description}</p>
          <div className="plan-detail"><b>{plan.seats} learner logins + {plan.adminLicenses} primary admin login</b><span>Admin login does not consume a learner seat.</span></div>
          <div className="plan-detail"><b>All 40 courses included</b><span>Custom organization pricing</span></div>
          {plan.coAdminLimit>0&&<div className="plan-detail"><b>Co-admin access</b><span>Up to {plan.coAdminLimit} co-admins</span></div>}
        </button>})}
      </div>

      <form className="auth-card organization-enroll-card" onSubmit={submit}>
        <h2>Contact for pricing</h2>
        <label>Organization / institution name<input required value={organizationName} onChange={e=>setOrganizationName(e.target.value)} placeholder="Example: Common Good Atlanta"/></label>
        <div className="notice"><strong>{selectedPlan.seats} learner logins + {selectedPlan.adminLicenses} primary admin login · Contact for pricing</strong><br/>Includes all 40 TCF Learn courses for every learner. The primary admin login is separate and does not consume one of the learner licenses.</div>
        {message&&<div className="notice" role="status">{message}</div>}
        <button className="button full" type="submit">Contact for {selectedPlan.seats}-seat pricing</button>
        <small>The pricing button opens an email draft. Prefer an online form or interested in white-label licensing? <a href="https://theconvictionfictionpodcast.com/#speaker-inquiry">Submit an organizational inquiry</a>.</small>
        <small>Already part of an organization? <Link href="/login?mode=user">User Login</Link> or <Link href="/login?mode=admin">Admin Login</Link>.</small>
      </form>
    </div>
  </section></main>;
}
