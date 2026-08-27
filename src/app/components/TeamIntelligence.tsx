import { useState, useEffect } from "react";
import { Card } from "./ui/card";
import { API_BASE_URL } from "../config";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { Button } from "./ui/button";
import { Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Input } from "./ui/input";

export default function TeamIntelligence() {
  const [teams, setTeams] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [loading, setLoading] = useState(false);

  // Analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<string>("");
  const [proposedRole, setProposedRole] = useState<string>("");
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [teamsRes, candRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/teams`),
        fetch(`${API_BASE_URL}/api/hiring/candidates`)
      ]);
      if (teamsRes.ok) {
        const json = await teamsRes.json();
        setTeams(json.teams || []);
        if (json.teams && json.teams.length > 0 && !selectedProjectId) {
           // Default select the first non-unassigned project if available
           const firstProject = json.teams.find((t: any) => t.id !== "unassigned") || json.teams[0];
           if (firstProject) setSelectedProjectId(firstProject.id);
        }
      }
      if (candRes.ok) {
        const json = await candRes.json();
        setCandidates(json.candidates || []);
      }
    } catch (err) {
      console.error("Failed to fetch team data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAnalyze = async () => {
     if (!selectedCandidate || !selectedProjectId) {
        alert("Please select a candidate and a project.");
        return;
     }
     
     setAnalyzing(true);
     try {
       const res = await fetch(`${API_BASE_URL}/api/teams/analyze`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
             candidateId: selectedCandidate,
             projectId: selectedProjectId,
             proposedRole: proposedRole || "Proposed Role"
          })
       });
       
       if (res.ok) {
          const data = await res.json();
          setAnalysisResult(data);
       } else {
          alert("Analysis failed.");
       }
     } catch (e) {
       console.error("Error analyzing:", e);
     } finally {
       setAnalyzing(false);
     }
  };

  const selectedTeam = teams.find(t => t.id === selectedProjectId);

  if (loading && teams.length === 0) {
     return <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-6 mt-6">
      {/* Team Selector & Overview */}
      <Card className="p-4 sm:p-6 shadow-sm border-purple-100 bg-gradient-to-r from-purple-50/30 to-blue-50/30">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
           <div className="flex-1 w-full max-w-sm">
             <label className="text-sm font-medium mb-2 block text-muted-foreground">Select Project Team</label>
             <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                <SelectTrigger>
                   <SelectValue placeholder="Select a project..." />
                </SelectTrigger>
                <SelectContent>
                   {teams.map(t => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                   ))}
                </SelectContent>
             </Select>
           </div>
           
           {selectedTeam && (
             <div className="flex gap-8 items-center bg-white/60 p-4 rounded-lg shadow-sm border border-black/5">
                <div>
                   <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Team Size</p>
                   <p className="text-2xl font-bold">{selectedTeam.members?.length || 0}</p>
                </div>
                {selectedTeam.id !== "unassigned" && (
                  <div>
                     <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Skill Coverage</p>
                     <div className="flex items-center gap-2">
                        <span className="text-2xl font-bold">{selectedTeam.skillCoverage}%</span>
                     </div>
                  </div>
                )}
             </div>
           )}
        </div>
      </Card>

      {selectedTeam && (
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Team Members List */}
            <div className="col-span-1 lg:col-span-2 space-y-4">
               <h3 className="text-lg font-semibold flex items-center justify-between">
                  Team Members
                  <Dialog>
                    <DialogTrigger asChild>
                       <Button size="sm" variant="default" className="bg-purple-600 hover:bg-purple-700">Analyze Candidate Compatibility</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px]" aria-describedby={undefined}>
                       <DialogHeader>
                          <DialogTitle>Analyze Candidate Compatibility</DialogTitle>
                       </DialogHeader>
                       <div className="space-y-4 py-4">
                          <div className="space-y-2">
                             <label className="text-sm font-medium">Candidate</label>
                             <Select value={selectedCandidate} onValueChange={(val) => {
                                 setSelectedCandidate(val);
                                 const c = candidates.find(cand => cand.id === val);
                                 if (c) setProposedRole(c.role || "");
                             }}>
                                <SelectTrigger>
                                   <SelectValue placeholder="Select candidate..." />
                                </SelectTrigger>
                                <SelectContent>
                                   {candidates.filter(c => c.status !== "rejected").map(c => (
                                      <SelectItem key={c.id} value={c.id}>{c.name} ({c.role})</SelectItem>
                                   ))}
                                </SelectContent>
                             </Select>
                          </div>
                          <div className="space-y-2">
                             <label className="text-sm font-medium">Proposed Role for Team</label>
                             <Input 
                               value={proposedRole} 
                               onChange={e => setProposedRole(e.target.value)} 
                               placeholder="e.g. Senior Frontend Developer" 
                             />
                          </div>
                          
                          {!analysisResult ? (
                            <Button onClick={handleAnalyze} disabled={analyzing || !selectedCandidate} className="w-full mt-4">
                               {analyzing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                               Run AI Compatibility Analysis
                            </Button>
                          ) : (
                            <div className="mt-6 space-y-6">
                               <div className="p-4 bg-muted/50 rounded-lg border text-center">
                                  <p className="text-sm text-muted-foreground uppercase tracking-wider mb-1">Compatibility Score</p>
                                  <div className="flex items-center justify-center gap-3">
                                     <span className="text-4xl font-bold">{analysisResult.score}%</span>
                                     <Badge variant={analysisResult.score >= 80 ? "default" : analysisResult.score >= 65 ? "secondary" : "destructive"}>
                                        {analysisResult.classification}
                                     </Badge>
                                  </div>
                               </div>

                               <div className="space-y-3">
                                  <h4 className="text-sm font-semibold border-b pb-2">Analysis Breakdown</h4>
                                  
                                  <div>
                                     <div className="flex justify-between text-xs mb-1">
                                        <span>Skill Complementarity (35%)</span>
                                        <span>{analysisResult.breakdown.skillComplementarity}%</span>
                                     </div>
                                     <Progress value={analysisResult.breakdown.skillComplementarity} className="h-2" />
                                  </div>
                                  <div>
                                     <div className="flex justify-between text-xs mb-1">
                                        <span>Project Relevance (25%)</span>
                                        <span>{analysisResult.breakdown.projectRelevance}%</span>
                                     </div>
                                     <Progress value={analysisResult.breakdown.projectRelevance} className="h-2" />
                                  </div>
                                  <div>
                                     <div className="flex justify-between text-xs mb-1">
                                        <span>Experience Compatibility (15%)</span>
                                        <span>{analysisResult.breakdown.experienceCompatibility}%</span>
                                     </div>
                                     <Progress value={analysisResult.breakdown.experienceCompatibility} className="h-2" />
                                  </div>
                                  <div>
                                     <div className="flex justify-between text-xs mb-1">
                                        <span>Team Skill Coverage Impact (15%)</span>
                                        <span>{analysisResult.breakdown.teamSkillCoverage}%</span>
                                     </div>
                                     <Progress value={analysisResult.breakdown.teamSkillCoverage} className="h-2" />
                                  </div>
                                  <div>
                                     <div className="flex justify-between text-xs mb-1">
                                        <span>Collaboration Fit (10%)</span>
                                        <span>{analysisResult.breakdown.collaborationFit}%</span>
                                     </div>
                                     <Progress value={analysisResult.breakdown.collaborationFit} className="h-2" />
                                  </div>
                               </div>

                               <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-lg">
                                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                                     <span className="bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">AI Insight</span>
                                     Gemini Recommendation
                                  </h4>
                                  <p className="text-sm text-muted-foreground leading-relaxed">
                                     {analysisResult.aiExplanation}
                                  </p>
                               </div>

                               <Button variant="outline" onClick={() => setAnalysisResult(null)} className="w-full">
                                  Analyze Another Candidate
                               </Button>
                            </div>
                          )}
                       </div>
                    </DialogContent>
                  </Dialog>
               </h3>
               
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedTeam.members.length === 0 ? (
                     <div className="col-span-full p-8 text-center border border-dashed rounded-lg text-muted-foreground bg-muted/20">
                        No members assigned to this team.
                     </div>
                  ) : (
                     selectedTeam.members.map((emp: any) => (
                        <Card key={emp.id} className="p-4 hover:shadow-md transition-shadow">
                           <div className="font-semibold">{emp.name}</div>
                           <div className="text-sm text-muted-foreground mb-3">{emp.role}</div>
                           <div className="flex flex-wrap gap-1">
                              {(emp.skills || []).map((s: string) => (
                                 <Badge key={s} variant="secondary" className="text-[10px] px-1 py-0">{s}</Badge>
                              ))}
                           </div>
                        </Card>
                     ))
                  )}
               </div>
            </div>

            {/* Skill Coverage Chart */}
            {selectedTeam.id !== "unassigned" && (
               <Card className="p-5 col-span-1 shadow-sm border">
                  <h3 className="font-semibold mb-4 border-b pb-2">Required Skills Coverage</h3>
                  <div className="space-y-4">
                     {Object.entries(selectedTeam.requiredSkills || {}).map(([skill, count]) => {
                         const have = selectedTeam.teamSkills?.[skill] || 0;
                         const needed = count as number;
                         const pct = Math.min(100, Math.round((have / needed) * 100));
                         return (
                           <div key={skill}>
                              <div className="flex justify-between text-sm mb-1.5">
                                 <span className="font-medium">{skill}</span>
                                 <span className="text-muted-foreground text-xs">{have} / {needed}</span>
                              </div>
                              <Progress value={pct} className={`h-2 ${pct < 50 ? '[&>div]:bg-red-500' : pct < 100 ? '[&>div]:bg-amber-500' : '[&>div]:bg-emerald-500'}`} />
                           </div>
                         )
                     })}
                     
                     {Object.keys(selectedTeam.requiredSkills || {}).length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">No skills required for this project.</p>
                     )}
                  </div>
               </Card>
            )}
         </div>
      )}
    </div>
  );
}
