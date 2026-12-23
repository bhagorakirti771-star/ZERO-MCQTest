'use client';

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Subject = { id: string; name_en: string; name_hi: string; slug: string };
type Topic = { id: string; subject_id: string; name_en: string; name_hi: string; slug: string };

export default function Home() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const [sRes, tRes] = await Promise.all([
        supabase.from("subjects").select("id,name_en,name_hi,slug").order("sort_order"),
        supabase.from("topics").select("id,subject_id,name_en,name_hi,slug").order("name_en"),
      ]);
      if (sRes.data) setSubjects(sRes.data);
      if (tRes.data) setTopics(tRes.data);
      setLoading(false);
    }
    void fetchData();
  }, []);

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <div className="brand">ZERO MCQ TEST</div>
          <div className="muted">Learn • Practice • Test • Succeed</div>
        </div>
        <Link className="btn" href="/admin">Admin Login</Link>
      </header>

      <section className="card" style={{ marginTop: 24, background: "linear-gradient(120deg,#103d75,#1768b7)", color: "white" }}>
        <h1>आपकी तैयारी, आपकी सफलता।</h1>
        <p>Topic-wise MCQ, mock tests और परीक्षा की तैयारी — एक ही प्लेटफॉर्म पर।</p>
        <p style={{ opacity: 0.9 }}>नीचे किसी भी विषय (Subject) के टॉपिक पर टच करें और तुरंत लाइव टेस्ट दें!</p>
      </section>

      {loading ? (
        <section className="card" style={{ marginTop: 24 }}><p className="muted">विषय और टॉपिक लोड हो रहे हैं...</p></section>
      ) : (
        <section className="grid">
          {subjects.map((sub) => {
            const subTopics = topics.filter((t) => t.subject_id === sub.id);
            return (
              <div className="card" key={sub.id}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{sub.name_en}</strong>
                  <span className="muted" style={{ fontSize: 13 }}>{subTopics.length} topics</span>
                </div>
                <div className="muted" style={{ marginBottom: 12 }}>{sub.name_hi}</div>

                {subTopics.length === 0 ? (
                  <p className="muted" style={{ fontSize: 14 }}>जल्द उपलब्ध होगा</p>
                ) : (
                  <div>
                    {subTopics.map((topic) => (
                      <Link
                        key={topic.id}
                        href={`/test/${topic.slug}`}
                        className="list"
                        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", textDecoration: "none", color: "inherit", padding: "10px 4px" }}
                      >
                        <span>
                          <strong>{topic.name_hi}</strong>
                          <br />
                          <small className="muted">{topic.name_en}</small>
                        </span>
                        <span className="btn" style={{ padding: "6px 12px", fontSize: 13 }}>Test दें →</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </main>
  );
}
