import pathways from '@/lib/learning/course-pathways.json';
export default function CoursePathway({slug,completed=false}:{slug:string;completed?:boolean}){
 const pathway=pathways[slug as keyof typeof pathways];
 if(!pathway)return null;
 return <section className="learn-course-intro learn-pathway" aria-labelledby="course-pathway-heading">
  <div>
   <p className="learn-eyebrow">{completed?'COURSE COMPLETE · YOUR NEXT CHAPTER':'AFTER THIS COURSE · PLAN YOUR NEXT CHAPTER'}</p>
   <h2 id="course-pathway-heading">{pathway.route}</h2>
   <p><strong>What this course prepares you to explore:</strong> {pathway.focus}</p>
   <p><strong>Pathway type:</strong> {pathway.credentialType}</p>
   <h3>How to take the next step</h3>
   <ol>{pathway.steps.map(step=><li key={step}>{step}</li>)}</ol>
   <h3>Further education</h3><p>{pathway.education}</p>
   <div className="learn-boundary"><strong>Your TCF certificate records course completion.</strong><p>{pathway.boundary}</p></div>
   <h3>One action to start</h3><p>{pathway.firstAction}</p>
   <h3>Official providers and requirements</h3>
   <ul>{pathway.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</a></li>)}</ul>
   <p className="learn-save-note">Reviewed November 30, 2026. Requirements, fees, exam versions, and availability can change. Confirm current costs, admission, individual eligibility, background-disclosure rules, financial aid, and licensing with the provider or authority before paying. Georgia examples apply to Georgia; use your own jurisdiction’s authority elsewhere. TCF does not award external credentials, degrees, or transfer credit.</p>
  </div>
 </section>;
}
