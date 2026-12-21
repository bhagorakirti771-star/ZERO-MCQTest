import Link from "next/link";

export default function Home() {
  return <main className="shell">
    <header className="topbar"><div><div className="brand">ZERO MCQ TEST</div><div className="muted">Learn • Practice • Test • Succeed</div></div><Link className="btn" href="/admin">Admin Login</Link></header>
    <section className="card" style={{marginTop:24,background:"linear-gradient(120deg,#103d75,#1768b7)",color:"white"}}>
      <h1>आपकी तैयारी, आपकी सफलता।</h1>
      <p>Topic-wise MCQ, mock tests और परीक्षा की तैयारी — एक ही प्लेटफॉर्म पर।</p>
      <p style={{opacity:.85}}>Phase 1 preview · Student app and test engine will be added in upcoming phases.</p>
    </section>
    <section className="grid">
      {["Rajasthan GK","General Knowledge","Current Affairs","Geography","Science","History","Maths","Reasoning","English Grammar","Computer","Other Competitive Exams"].map((s)=><div className="card" key={s}><strong>{s}</strong><p className="muted">जल्द उपलब्ध होगा</p></div>)}
    </section>
  </main>;
}
