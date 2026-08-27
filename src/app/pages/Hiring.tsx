import { useState, useEffect, useRef } from "react";
import Layout from "../components/Layout";
import { Card } from "../components/ui/card";
import { API_BASE_URL } from "../config";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Upload, Bot, Loader2, Send, CheckCircle2, XCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";

interface Candidate {
  id: string;
  name: string;
  email: string;
  role: string;
  screeningScore: number;
  interviewScore?: number;
  skillMatchScore?: number;
  examScore?: number;
  mcqScore?: number;
  descriptiveScore?: number;
  finalScore?: number;
  examStatus: string;
  status: "screening" | "interview" | "selected" | "rejected";
  aiReasoning?: string;
  timestamp?: string;
}

interface AgentLog {
  agent: string;
  action: string;
  time: string;
  timestamp?: string;
}

function TeamFitAnalyzer({ candidate, teams }: { candidate: Candidate, teams: any[] }) {
    const [selectedProjectId, setSelectedProjectId] = useState<string>("");
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<any>(null);

    const projectTeams = teams.filter(t => t.id !== "unassigned");

    const handleAnalyze = async () => {
        if (!selectedProjectId) return alert("Select a project");
        setAnalyzing(true);
        try {
            const res = await fetch(`${API_BASE_URL}/api/teams/analyze`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                 candidateId: candidate.id,
                 projectId: selectedProjectId,
                 proposedRole: candidate.role
              })
           });
           if (res.ok) {
              const data = await res.json();
              setResult(data);
           } else {
              alert("Analysis failed.");
           }
        } catch (e) {
           console.error("Error analyzing:", e);
        } finally {
           setAnalyzing(false);
        }
    }

    return (
        <div className="mt-4 border-t pt-4 border-slate-100">
           <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Project Team Compatibility</h5>
           {!result ? (
               <div className="flex gap-2 items-center max-w-md">
                   <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                      <SelectTrigger className="h-9 text-sm bg-white">
                         <SelectValue placeholder="Select team to analyze..." />
                      </SelectTrigger>
                      <SelectContent>
                         {projectTeams.map(t => (
                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                         ))}
                      </SelectContent>
                   </Select>
                   <Button size="sm" onClick={handleAnalyze} disabled={analyzing || !selectedProjectId} className="h-9 text-sm whitespace-nowrap">
                      {analyzing ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : null}
                      Analyze Fit
                   </Button>
               </div>
           ) : (
               <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 space-y-4">
                   <div className="flex items-center justify-between">
                       <span className="text-sm font-semibold text-slate-700">Fit Score: {result.score}%</span>
                       <Badge variant={result.score >= 80 ? "default" : result.score >= 65 ? "secondary" : "destructive"}>
                           {result.classification}
                       </Badge>
                   </div>
                   <div className="text-sm text-slate-600">
                       <p className="font-medium text-xs uppercase tracking-wider text-slate-500 mb-1">AI Reasoning:</p>
                       <p className="leading-relaxed">{result.aiExplanation}</p>
                   </div>
                   <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => setResult(null)}>
                       Analyze Different Team
                   </Button>
               </div>
           )}
        </div>
    )
}

export default function Hiring() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [agentLogs, setAgentLogs] = useState<AgentLog[]>([]);
  const [teams, setTeams] = useState<any[]>([]);

  const [uploading, setUploading] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [uploadEmail, setUploadEmail] = useState("");
  const [uploadRole, setUploadRole] = useState("");
  const [sendingLink, setSendingLink] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = async () => {
    try {
      const [candRes, teamsRes] = await Promise.all([
         fetch(`${API_BASE_URL}/api/hiring/candidates`),
         fetch(`${API_BASE_URL}/api/teams`)
      ]);
      
      if (candRes.ok) {
        const data = await candRes.json();
        const sorted = (data.candidates || []).sort((a: Candidate, b: Candidate) => (b.finalScore || 0) - (a.finalScore || 0));
        setCandidates(sorted);
        setAgentLogs(data.agentLogs || []);
      }
      
      if (teamsRes.ok) {
         const data = await teamsRes.json();
         setTeams(data.teams || []);
      }
    } catch (err) {
      console.error("Failed to fetch data:", err);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleScreen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!uploadName || !uploadRole || !uploadEmail) {
      alert("Please provide Candidates Name, Email, and Target Role.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("resume", file);
    formData.append("name", uploadName);
    formData.append("email", uploadEmail);
    formData.append("role", uploadRole);

    try {
      const res = await fetch(`${API_BASE_URL}/api/hiring/screen`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Failed to screen resume");

      const result = await res.json();
      setCandidates(prev => [result.candidate, ...prev].sort((a, b) => (b.finalScore || 0) - (a.finalScore || 0)));
      setAgentLogs(prev => [result.log, ...prev]);
      
      setUploadName("");
      setUploadEmail("");
      setUploadRole("");
    } catch (err) {
      console.error(err);
      alert("Error uploading or processing resume.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSendExam = async (candidateId: string) => {
    setSendingLink(candidateId);
    try {
        const res = await fetch(`${API_BASE_URL}/api/hiring/send-exam`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ candidateId })
        });
        if (!res.ok) throw new Error("Failed");
        
        const result = await res.json();
        setAgentLogs(prev => [result.log, ...prev]);
        
        const examUrl = `${window.location.origin}${window.location.pathname}#/exam/${candidateId}`;
        prompt("Exam Link Generated! Since Gmail SMTP expects a real 16-digit App Password, you can directly copy/paste this URL to test the Exam Agent:", examUrl);
        fetchData();
    } catch(err) {
        alert("Failed to send exam link. Check logs.");
    } finally {
        setSendingLink(null);
    }
  };

  const getStatusBadge = (status: Candidate["status"]) => {
    const variants: Record<string, { variant: "secondary" | "default" | "destructive"; label: string; className?: string }> = {
      screening: { variant: "secondary", label: "Shortlisted" },
      interview: { variant: "default", label: "Interview" },
      selected: { variant: "default", label: "Selected", className: "bg-green-600 hover:bg-green-700" },
      rejected: { variant: "destructive", label: "Rejected" },
    };
    const config = variants[status];
    return <Badge variant={config.variant} className={config.className}>{config.label}</Badge>;
  };

  return (
    <Layout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1>Hiring Pipeline</h1>
            <p className="text-muted-foreground mt-1">Multi-Agent System Orchestrating Recruitment</p>
          </div>
          <div className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-xl border border-primary/20 shadow-sm text-sm font-medium">
             <Bot className="w-5 h-5" /> Auto-Evaluation Active
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          <div className="lg:col-span-2 space-y-6">
            
            <Card className="p-4 sm:p-6 shadow-sm border-blue-100">
              <h3 className="mb-4 flex items-center gap-2">
                 <Bot className="w-5 h-5 text-primary" /> New Candidate Pipeline
              </h3>
              
              <div className="space-y-4 mb-6">
                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                       <label className="text-sm font-medium">Candidate Name</label>
                       <Input placeholder="John Doe" value={uploadName} onChange={(e) => setUploadName(e.target.value)} disabled={uploading}/>
                    </div>
                    <div className="space-y-1.5">
                       <label className="text-sm font-medium">Email Address</label>
                       <Input placeholder="Email" type="email" value={uploadEmail} onChange={(e) => setUploadEmail(e.target.value)} disabled={uploading}/>
                    </div>
                    <div className="space-y-1.5">
                       <label className="text-sm font-medium">Target Role</label>
                       <Input placeholder="FULLSTACK DEV" value={uploadRole} onChange={(e) => setUploadRole(e.target.value)} disabled={uploading}/>
                    </div>
                 </div>
              </div>

              {uploading ? (
                 <div className="border-2 border-dashed border-primary/30 rounded-lg p-6 sm:p-8 text-center bg-primary/5">
                   <Loader2 className="w-8 h-8 text-primary mx-auto mb-3 animate-spin" />
                   <p className="text-primary font-medium mb-1">Agents are parsing via Gemini APIs...</p>
                 </div>
              ) : (
                <div 
                   onClick={() => fileInputRef.current?.click()}
                   className="border-2 border-dashed border-border rounded-lg p-6 sm:p-8 text-center hover:border-primary hover:bg-muted/30 transition-colors cursor-pointer"
                >
                  <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground mb-2">Drag & drop resume PDF or click to browse</p>
                  <input type="file" accept="application/pdf" className="hidden" ref={fileInputRef} onChange={handleScreen}/>
                  <Button variant="outline" size="sm" className="pointer-events-none">Select PDF</Button>
                </div>
              )}
            </Card>

            <div>
              <h3 className="mb-4 flex items-center justify-between">
                 Evaluated Candidates
                 <span className="text-sm font-normal text-muted-foreground">{candidates.length} candidates tracked</span>
              </h3>
              
              <div className="space-y-4">
                {candidates.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground bg-slate-50 border border-dashed rounded-lg">
                    No candidates in the pipeline yet.
                  </div>
                ) : (
                  candidates.map((candidate) => (
                    <Card key={candidate.id} className="p-4 sm:p-5 shadow-sm space-y-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-l-4 border-l-primary">
                      <div className="space-y-3 flex-1">
                        <div className="flex items-center gap-3">
                           <h4 className="font-semibold text-lg">{candidate.name}</h4>
                           {getStatusBadge(candidate.status)}
                        </div>
                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                           <div>
                              <span className="text-muted-foreground block mb-0.5">Role</span>
                              <span className="font-medium text-slate-800">{candidate.role}</span>
                           </div>
                           <div>
                              <span className="text-muted-foreground block mb-0.5">Email</span>
                              <span className="font-medium text-slate-800">{candidate.email}</span>
                           </div>
                           <div>
                              <span className="text-muted-foreground block mb-0.5">Screening Score</span>
                              <span className="font-medium text-slate-800">{candidate.screeningScore}/100</span>
                           </div>
                           {candidate.finalScore !== undefined && (
                              <div>
                                 <span className="text-muted-foreground block mb-0.5">Final Score</span>
                                 <strong className={candidate.finalScore >= 75 ? "text-green-600" : "text-destructive"}>{candidate.finalScore}/100</strong>
                              </div>
                           )}
                        </div>
                        
                        {candidate.aiReasoning && (
                           <div className="mt-4 bg-primary/5 rounded-lg p-4 border border-primary/20">
                              <h5 className="text-xs font-bold text-primary uppercase tracking-wider mb-2 flex items-center gap-2">
                                 {candidate.status === 'selected' ? <CheckCircle2 className="w-4 h-4 text-green-600"/> : <XCircle className="w-4 h-4 text-red-500" />}
                                 Decision Agent Analysis
                              </h5>
                              <p className="text-sm text-slate-700 leading-relaxed italic border-l-2 border-primary/30 pl-3">
                                 "{candidate.aiReasoning}"
                              </p>
                           </div>
                        )}
                        {candidate.status === "selected" && (
                           <TeamFitAnalyzer candidate={candidate} teams={teams} />
                        )}
                      </div>

                      <div className="sm:text-right shrink-0">
                         {candidate.status === "screening" && (
                           <Button size="sm" onClick={() => handleSendExam(candidate.id)} disabled={sendingLink === candidate.id}>
                             {sendingLink === candidate.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin"/> : <Send className="w-4 h-4 mr-2"/>}
                             Send Interview Exam
                           </Button>
                         )}
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </div>

          <div>
            <Card className="p-4 sm:p-5 sticky top-8">
              <h3 className="mb-4">Agent System Logs</h3>
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {agentLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">No logs generated yet.</p>
                ) : (
                  agentLogs.map((log, index) => (
                    <div key={index} className="pb-4 border-b border-border last:border-0 last:pb-0 animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-start justify-between mb-1 gap-2">
                        <p className="text-sm font-medium text-primary">{log.agent}</p>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{log.time}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{log.action}</p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
