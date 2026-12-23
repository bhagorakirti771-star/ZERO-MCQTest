'use client';

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Topic = { id: string; name_en: string; name_hi: string; slug: string };
type Question = {
  id: string;
  question_hi: string;
  question_en: string;
  option_a_hi: string;
  option_b_hi: string;
  option_c_hi: string;
  option_d_hi: string;
  option_a_en: string;
  option_b_en: string;
  option_c_en: string;
  option_d_en: string;
  correct_answer: string;
  explanation_hi: string;
  explanation_en: string;
};

export default function TopicTestPage() {
  const params = useParams();
  const slug = typeof params?.slug === "string" ? params.slug : "";

  const [topic, setTopic] = useState<Topic | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lang, setLang] = useState<"hi" | "en">("hi");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadQuiz() {
      if (!slug) return;
      const { data: tData } = await supabase
        .from("topics")
        .select("id,name_en,name_hi,slug")
        .eq("slug", slug)
        .single();

      if (tData) {
        setTopic(tData);
        const { data: qData } = await supabase
          .from("questions")
          .select("*")
          .eq("topic_id", tData.id)
          .eq("is_active", true);
        if (qData) setQuestions(qData);
      }
      setLoading(false);
    }
    void loadQuiz();
  }, [slug]);

  const totalAnswered = Object.keys(answers).length;
  const correctCount = questions.filter(
    (q) => answers[q.id]?.toUpperCase() === q.correct_answer?.toUpperCase()
  ).length;

  function selectOption(qId: string, opt: string) {
    if (answers[qId]) return;
    setAnswers((prev) => ({ ...prev, [qId]: opt }));
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <Link href="/" className="brand">← ZERO MCQ TEST</Link>
          <div className="muted">Practice & Live Test</div>
        </div>
        <button
          className="btn secondary"
          onClick={() => setLang(lang === "hi" ? "en" : "hi")}
        >
          {lang === "hi" ? "Switch to English" : "हिंदी में देखें"}
        </button>
      </header>

      {loading ? (
        <section className="card" style={{ marginTop: 24 }}><p className="muted">प्रश्न लोड हो रहे हैं...</p></section>
      ) : !topic ? (
        <section className="card" style={{ marginTop: 24 }}>
          <h2>टॉपिक नहीं मिला</h2>
          <Link href="/" className="btn" style={{ marginTop: 12, display: "inline-block" }}>होमपेज पर जाएं</Link>
        </section>
      ) : (
        <>
          <section className="card" style={{ marginTop: 20, background: "#f0f6ff" }}>
            <h1 style={{ margin: 0 }}>{lang === "hi" ? topic.name_hi : topic.name_en}</h1>
            <p className="muted" style={{ margin: "6px 0 0" }}>
              {lang === "hi" ? topic.name_en : topic.name_hi} • कुल प्रश्न: {questions.length}
            </p>
            <div style={{ marginTop: 12, fontWeight: 600 }}>
              हल किए गए: {totalAnswered}/{questions.length} | सही उत्तर: <span style={{ color: "#15803d" }}>{correctCount}</span>
            </div>
          </section>

          {questions.length === 0 ? (
            <section className="card" style={{ marginTop: 20 }}>
              <p className="muted">इस टॉपिक में अभी कोई प्रश्न उपलब्ध नहीं है।</p>
            </section>
          ) : (
            questions.map((q, idx) => {
              const chosen = answers[q.id];
              const correct = q.correct_answer?.toUpperCase();
              const opts = [
                { key: "A", text: lang === "hi" ? q.option_a_hi : q.option_a_en },
                { key: "B", text: lang === "hi" ? q.option_b_hi : q.option_b_en },
                { key: "C", text: lang === "hi" ? q.option_c_hi : q.option_c_en },
                { key: "D", text: lang === "hi" ? q.option_d_hi : q.option_d_en },
              ];

              return (
                <section className="card" key={q.id} style={{ marginTop: 16 }}>
                  <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 17 }}>
                    Q{idx + 1}. {lang === "hi" ? q.question_hi : q.question_en}
                  </div>

                  <div style={{ display: "grid", gap: 10 }}>
                    {opts.map((o) => {
                      let bg = "#ffffff";
                      let border = "1px solid #cbd5e1";
                      if (chosen) {
                        if (o.key === correct) {
                          bg = "#dcfce7";
                          border = "2px solid #16a34a";
                        } else if (o.key === chosen) {
                          bg = "#fee2e2";
                          border = "2px solid #dc2626";
                        }
                      }

                      return (
                        <button
                          key={o.key}
                          onClick={() => selectOption(q.id, o.key)}
                          style={{
                            textAlign: "left",
                            padding: "12px 14px",
                            borderRadius: 10,
                            background: bg,
                            border,
                            cursor: chosen ? "default" : "pointer",
                            fontSize: 15,
                          }}
                        >
                          <strong>{o.key}.</strong> {o.text}
                        </button>
                      );
                    })}
                  </div>

                  {chosen && (
                    <div style={{ marginTop: 14, padding: 12, borderRadius: 8, background: "#f8fafc", borderLeft: "4px solid #1768b7", fontSize: 14 }}>
                      <strong>{chosen === correct ? "✅ सही उत्तर!" : `❌ गलत उत्तर (सही विकल्प: ${correct})`}</strong>
                      <p style={{ margin: "6px 0 0" }}>
                        {lang === "hi" ? q.explanation_hi : q.explanation_en}
                      </p>
                    </div>
                  )}
                </section>
              );
            })
          )}
        </>
      )}
    </main>
  );
}
