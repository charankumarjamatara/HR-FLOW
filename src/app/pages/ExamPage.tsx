import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { Card } from "../components/ui/card";
import { API_BASE_URL } from "../config";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Loader2, AlertTriangle, MonitorPlay, CheckCircle } from "lucide-react";

export default function ExamPage() {
  const { candidateId } = useParams();
  const navigate = useNavigate();

  const [answers, setAnswers] = useState({
    q1: "", q2: "", q3: "", q4: "", q5: "", q6: "", q7: "", q8: "", q9: "", q10: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [candidate, setCandidate] = useState<any>(null);
  
  const [timeLeft, setTimeLeft] = useState(3600); // 60 minutes
  const [warnings, setWarnings] = useState(0);

  // Fetch Candidate Details
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/hiring/${candidateId}`)
       .then(res => res.json())
       .then(data => setCandidate(data))
       .catch(err => console.error("Could not fetch candidate", err));
  }, [candidateId]);

  // Tab switch warning mechanism
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && !submitted) {
        setWarnings(prev => prev + 1);
        alert("Warning: Tab switching detected! This is being logged by the Assessment Agent.");
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [submitted]);

  // Timer countdown
  useEffect(() => {
    if (submitted || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, submitted]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const submitExam = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/hiring/exam/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId, answers })
      });
      if (!res.ok) throw new Error("Submission Failed");
      
      setSubmitted(true);
    } catch (err) {
      alert("Error submitting exam. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const isComplete = Object.values(answers).every(val => val.trim().length > 0);

  const questions = [
    { id: "q1", title: "Core Framework", desc: "Define exactly what Node.js is in one sentence regarding the V8 Engine." },
    { id: "q2", title: "Database Architecture", desc: "Explain the fundamental difference between relational (SQL) and non-relational (NoSQL) databases and when you would use each." },
    { id: "q3", title: "System Architecture", desc: "What are the key differences between monolithic and microservices architectures?" },
    { id: "q4", title: "DevOps & Deployment", desc: "Explain how CI/CD pipelines work and why they are important in modern software development." },
    { id: "q5", title: "Performance Engineering", desc: "Describe a time when you had to optimize the performance of a web application. What metrics did you look at?" },
    { id: "q6", title: "Frontend State", desc: "How do you handle state management in a large React application?" },
    { id: "q7", title: "Infrastructure", desc: "Explain the concept of Containerization (e.g., Docker) and how it differs from Virtual Machines." },
    { id: "q8", title: "Security Integration", desc: "What is the difference between Authentication and Authorization? Provide examples of how you would implement each." },
    { id: "q9", title: "API Design Models", desc: "Explain the concept of RESTful APIs. What are the core constraints that make an API 'RESTful'?" },
    { id: "q10", title: "Testing Protocols", desc: "How do you approach writing unit/integration tests for a large feature? What testing frameworks do you prefer?" }
  ];

  if (!candidate && !submitted) return <div className="p-12 text-center text-muted-foreground animate-pulse">Checking assessment validity...</div>;
  if (candidate?.error) return <div className="p-12 text-center text-red-500 font-bold">Error: Invalid or Expired Candidate Exam Link.</div>;

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-12 flex flex-col items-center">
      <div className="w-full max-w-4xl space-y-6">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between bg-white px-6 py-4 rounded-xl shadow-sm border border-slate-200">
           <div className="flex items-center gap-3">
              <MonitorPlay className="w-6 h-6 text-blue-600" />
              <div>
                 <h2 className="text-lg font-bold text-slate-800">HR FLOW Technical Assessment</h2>
                 <p className="text-sm text-slate-500">Candidate: {candidate?.name || "Loading..."}</p>
              </div>
           </div>
           
           {!submitted && (
             <div className="flex gap-4 items-center">
                 {warnings > 0 && (
                   <span className="text-red-500 text-sm font-semibold flex items-center gap-1">
                     <AlertTriangle className="w-4 h-4"/> Violations: {warnings}
                   </span>
                 )}
                 <div className="bg-slate-100 px-4 py-2 rounded-lg font-mono font-bold text-slate-700 tracking-wider">
                    {formatTime(timeLeft)}
                 </div>
             </div>
           )}
        </div>

        {/* Content */}
        {submitted ? (
          <Card className="p-12 text-center flex flex-col items-center justify-center space-y-4">
             <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
                 <CheckCircle className="w-10 h-10 text-green-600" />
             </div>
             <h2 className="text-2xl font-bold text-slate-800">Assessment Submitted!</h2>
             <p className="text-slate-500 max-w-md">
                Your responses have been successfully recorded and sent to the Exam Evaluation Agent. The HR team will contact you shortly.
             </p>
             <Button className="mt-6" onClick={() => navigate("/")}>Return to Home</Button>
          </Card>
        ) : (
          <Card className="p-6 md:p-8 space-y-8">
            <div className="space-y-8">
               {questions.map((q, index) => (
                 <div key={q.id} className={index > 0 ? "pt-6 border-t border-slate-100" : ""}>
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Question {index + 1} ({q.title})</h3>
                    <p className="text-lg font-medium text-slate-800 mb-3">{index + 1}. {q.desc}</p>
                    <Textarea 
                      placeholder="Discuss thoroughly..." 
                      rows={4}
                      value={(answers as any)[q.id]} 
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} 
                      disabled={submitting}
                    />
                 </div>
               ))}
            </div>

            <div className="pt-4 flex justify-end">
               <Button onClick={submitExam} disabled={submitting || !isComplete} className="px-8 shadow-md">
                 {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                 {submitting ? "Evaluating Engine Processing..." : "Final Submit & Finish"}
               </Button>
            </div>
          </Card>
        )}
        
      </div>
    </div>
  );
}
