'use client';

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Subject = { id: string; name_en: string; name_hi: string; slug: string };
type Topic = { id: string; subject_id: string; name_en: string; name_hi: string; slug: string };

export default function AdminPage() {
  const [phone, setPhone] = useState("+91");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [subjectEn, setSubjectEn] = useState("");
  const [subjectHi, setSubjectHi] = useState("");
  const [subjectSlug, setSubjectSlug] = useState("");
  const [topicEn, setTopicEn] = useState("");
  const [topicHi, setTopicHi] = useState("");
  const [topicSlug, setTopicSlug] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) void checkRole(data.session.user.id);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) void checkRole(session.user.id);
      else { setUserId(null); setIsAdmin(false); }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function checkRole(id: string) {
    setUserId(id);
    const { data, error } = await supabase.from("profiles").select("role").eq("id", id).single();
    if (error) { setMessage(error.message); return; }
    setIsAdmin(data?.role === "admin");
    if (data?.role === "admin") await loadData();
  }

  async function sendOtp() {
    setMessage("");
    const { error } = await supabase.auth.signInWithOtp({ phone });
    if (error) setMessage(error.message);
    else { setOtpSent(true); setMessage("OTP भेज दिया गया है।"); }
  }

  async function verifyOtp() {
    setMessage("");
    const { data, error } = await supabase.auth.verifyOtp({ phone, token: otp, type: "sms" });
    if (error) setMessage(error.message);
    else if (data.user) await checkRole(data.user.id);
  }

  async function loadData() {
    const [s, t] = await Promise.all([
      supabase.from("subjects").select("id,name_en,name_hi,slug").order("sort_order"),
      supabase.from("topics").select("id,subject_id,name_en,name_hi,slug").order("name_en")
    ]);
    if (s.error) setMessage(s.error.message); else setSubjects(s.data ?? []);
    if (t.error) setMessage(t.error.message); else setTopics(t.data ?? []);
  }

  async function addSubject() {
    const { error } = await supabase.from("subjects").insert({name_en:subjectEn,name_hi:subjectHi,slug:subjectSlug});
    if (error) setMessage(error.message);
    else { setMessage("Subject जोड़ दिया गया।"); setSubjectEn(""); setSubjectHi(""); setSubjectSlug(""); await loadData(); }
  }

  async function addTopic() {
    const { error } = await supabase.from("topics").insert({subject_id:selectedSubject,name_en:topicEn,name_hi:topicHi,slug:topicSlug});
    if (error) setMessage(error.message);
    else { setMessage("Topic जोड़ दिया गया।"); setTopicEn(""); setTopicHi(""); setTopicSlug(""); await loadData(); }
  }

  async function signOut() { await supabase.auth.signOut(); }

  return <main className="shell">
    <header className="topbar"><div><a href="/" className="brand">ZERO MCQ TEST</a><div className="muted">Responsive Admin Panel</div></div>{userId && <button className="btn secondary" onClick={signOut}>Sign out</button>}</header>
    {!userId ? <section className="card" style={{maxWidth:460,margin:"32px auto"}}>
      <h1>Admin Login</h1><p className="muted">अपने रजिस्टर्ड मोबाइल नंबर पर OTP प्राप्त करें।</p>
      <label>Mobile number</label><input className="field" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+91XXXXXXXXXX"/>
      {otpSent && <><label>OTP</label><input className="field" value={otp} onChange={e=>setOtp(e.target.value)} inputMode="numeric" placeholder="6-digit OTP"/></>}
      {!otpSent ? <button className="btn" onClick={sendOtp}>Send OTP</button> : <button className="btn" onClick={verifyOtp}>Verify OTP</button>}
      {message && <p className="muted">{message}</p>}
    </section> : !isAdmin ? <section className="card" style={{marginTop:28}}><h2>Admin access नहीं है</h2><p className="muted">इस मोबाइल अकाउंट को प्रोजेक्ट ओनर द्वारा admin role देना होगा।</p>{message && <p className="error">{message}</p>}</section> : <>
      <h1 style={{marginTop:28}}>Admin Dashboard</h1><p className="muted">Subjects और topics मैनेज करें।</p>
      {message && <p className="success">{message}</p>}
      <section className="grid">
        <div className="card"><div className="muted">Subjects</div><div className="stat">{subjects.length}</div></div>
        <div className="card"><div className="muted">Topics</div><div className="stat">{topics.length}</div></div>
        <div className="card"><div className="muted">Admin Role</div><div className="stat">Active</div></div>
      </section>
      <section className="grid">
        <div className="card">
          <h2>Add Subject</h2>
          <label>Subject name (English)</label><input className="field" value={subjectEn} onChange={e=>setSubjectEn(e.target.value)} placeholder="Indian Polity"/>
          <label>विषय का नाम (Hindi)</label><input className="field" value={subjectHi} onChange={e=>setSubjectHi(e.target.value)} placeholder="भारतीय राजव्यवस्था"/>
          <label>Slug (English, hyphen-separated)</label><input className="field" value={subjectSlug} onChange={e=>setSubjectSlug(e.target.value)} placeholder="indian-polity"/>
          <button className="btn" disabled={!subjectEn.trim()||!subjectHi.trim()||!subjectSlug.trim()} onClick={addSubject}>Save Subject</button>
        </div>
        <div className="card">
          <h2>Add Topic</h2>
          <label>Subject</label><select className="field" value={selectedSubject} onChange={e=>setSelectedSubject(e.target.value)}><option value="">Select subject</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.name_en} / {s.name_hi}</option>)}</select>
          <label>Topic name (English)</label><input className="field" value={topicEn} onChange={e=>setTopicEn(e.target.value)} placeholder="Indian Constitution"/>
          <label>टॉपिक का नाम (Hindi)</label><input className="field" value={topicHi} onChange={e=>setTopicHi(e.target.value)} placeholder="भारतीय संविधान"/>
          <label>Slug</label><input className="field" value={topicSlug} onChange={e=>setTopicSlug(e.target.value)} placeholder="indian-constitution"/>
          <button className="btn" disabled={!selectedSubject||!topicEn.trim()||!topicHi.trim()||!topicSlug.trim()} onClick={addTopic}>Save Topic</button>
        </div>
      </section>
      <section className="grid">
        <div className="card"><h2>Subject List</h2>{subjects.map(s=><div className="list" key={s.id}><span>{s.name_en}<br/><small className="muted">{s.name_hi}</small></span><span className="muted">{topics.filter(t=>t.subject_id===s.id).length} topics</span></div>)}</div>
        <div className="card"><h2>Recent Topics</h2>{topics.slice(0,12).map(t=><div className="list" key={t.id}><span>{t.name_en}<br/><small className="muted">{t.name_hi}</small></span></div>)}</div>
      </section>
    </>}
  </main>;
}
