import { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { API_BASE_URL } from "../config";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { Loader2, BrainCircuit } from "lucide-react";

interface SkillData {
  skill: string;
  currentSupply: number;
  futureDemand: number;
  projectedSupply: number;
  deficit: number;
  riskPercentage: number;
  riskLevel: string;
}

interface ForecastSummary {
  totalAnalyzed: number;
  atRisk: number;
  critical: number;
  highestDeficit: string;
}

export default function SkillForecast() {
  const [months, setMonths] = useState("12");
  const [summary, setSummary] = useState<ForecastSummary | null>(null);
  const [skills, setSkills] = useState<SkillData[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedSkill, setSelectedSkill] = useState<SkillData | null>(null);
  const [aiRecommendation, setAiRecommendation] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    fetchForecast();
  }, [months]);

  const fetchForecast = async () => {
    setLoading(true);
    setSelectedSkill(null);
    setAiRecommendation("");
    try {
      const res = await fetch(`${API_BASE_URL}/api/forecast?months=${months}`);
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
        setSkills(data.skills);
        if (data.skills && data.skills.length > 0) {
            setSelectedSkill(data.skills[0]);
        }
      }
    } catch (err) {
      console.error("Failed to fetch forecast:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateStrategy = async () => {
    if (!selectedSkill) return;
    setAiLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/forecast/recommendation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skill: selectedSkill.skill,
          deficit: selectedSkill.deficit,
          timeframe: `${months} months`,
          currentSupply: selectedSkill.currentSupply,
          futureDemand: selectedSkill.futureDemand
        })
      });
      if (res.ok) {
        const data = await res.json();
        setAiRecommendation(data.recommendation);
      }
    } catch (err) {
      console.error("Failed to fetch recommendation:", err);
    } finally {
      setAiLoading(false);
    }
  };

  const getRiskBadge = (level: string) => {
    const config: Record<string, string> = {
      Low: "bg-green-500/10 text-green-600",
      Medium: "bg-yellow-500/10 text-yellow-600",
      High: "bg-orange-500/10 text-orange-600",
      Critical: "bg-red-500/10 text-red-600"
    };
    return <span className={`px-2 py-1 rounded text-xs font-medium ${config[level] || ""}`}>{level} Risk</span>;
  };

  return (
    <Layout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Skill Deficit Forecasting</h1>
            <p className="text-muted-foreground mt-1">
              Identify future workforce skill gaps before they become business risks.
            </p>
          </div>
          <div className="w-full sm:w-48">
            <Select value={months} onValueChange={setMonths}>
              <SelectTrigger>
                <SelectValue placeholder="Timeframe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3 Months Forecast</SelectItem>
                <SelectItem value="6">6 Months Forecast</SelectItem>
                <SelectItem value="12">12 Months Forecast</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
           <div className="h-64 flex items-center justify-center">
             <Loader2 className="w-8 h-8 animate-spin text-primary" />
           </div>
        ) : (
          <>
            {/* Summary Cards */}
            {summary && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-4 sm:p-6">
                  <p className="text-sm text-muted-foreground">Total Skills Analyzed</p>
                  <p className="text-2xl font-bold mt-1">{summary.totalAnalyzed}</p>
                </Card>
                <Card className="p-4 sm:p-6">
                  <p className="text-sm text-muted-foreground">Skills At Risk</p>
                  <p className="text-2xl font-bold mt-1 text-orange-500">{summary.atRisk}</p>
                </Card>
                <Card className="p-4 sm:p-6">
                  <p className="text-sm text-muted-foreground">Critical Skill Gaps</p>
                  <p className="text-2xl font-bold mt-1 text-red-500">{summary.critical}</p>
                </Card>
                <Card className="p-4 sm:p-6">
                  <p className="text-sm text-muted-foreground">Highest Deficit</p>
                  <p className="text-2xl font-bold mt-1 truncate">{summary.highestDeficit}</p>
                </Card>
              </div>
            )}

            {/* Split View: Chart & Details */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: Chart & List */}
              <div className="lg:col-span-2 space-y-6">
                <Card className="p-4 sm:p-6 h-[400px]">
                  <h3 className="font-semibold mb-4 text-lg">Forecasted Deficit by Skill ({months} Months)</h3>
                  <ResponsiveContainer width="100%" height="85%">
                    <BarChart data={skills}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                      <XAxis dataKey="skill" tick={{fontSize: 12}} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="projectedSupply" name="Projected Supply" stackId="a" fill="#4F7C82" />
                      <Bar dataKey="deficit" name="Deficit Gap" stackId="a" fill="#E76F51" />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>

                <Card className="p-4 sm:p-6">
                   <h3 className="font-semibold mb-4 text-lg">Skill Overview</h3>
                   <div className="space-y-2">
                      {skills.map(skill => (
                          <div 
                             key={skill.skill} 
                             onClick={() => { setSelectedSkill(skill); setAiRecommendation(""); }}
                             className={`p-3 rounded-lg border cursor-pointer transition-colors ${selectedSkill?.skill === skill.skill ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}`}
                          >
                              <div className="flex justify-between items-center">
                                  <span className="font-medium">{skill.skill}</span>
                                  {getRiskBadge(skill.riskLevel)}
                              </div>
                              <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                                  <span>Supply: {skill.projectedSupply}</span>
                                  <span>Demand: {skill.futureDemand}</span>
                                  <span className="font-semibold text-foreground">Deficit: {skill.deficit}</span>
                              </div>
                          </div>
                      ))}
                   </div>
                </Card>
              </div>

              {/* Right Column: Skill Detail & AI */}
              <div className="lg:col-span-1">
                <Card className="p-4 sm:p-6 sticky top-6">
                   {selectedSkill ? (
                     <div className="space-y-6">
                        <div>
                           <div className="flex justify-between items-start mb-2">
                             <h3 className="text-xl font-bold">{selectedSkill.skill}</h3>
                             {getRiskBadge(selectedSkill.riskLevel)}
                           </div>
                           <p className="text-sm text-muted-foreground">Detailed forecasting breakdown for the next {months} months.</p>
                        </div>
                        
                        <div className="space-y-3 p-4 bg-muted/20 rounded-lg">
                           <div className="flex justify-between">
                              <span className="text-muted-foreground">Current Workforce:</span>
                              <span className="font-medium">{selectedSkill.currentSupply}</span>
                           </div>
                           <div className="flex justify-between">
                              <span className="text-muted-foreground">Future Demand:</span>
                              <span className="font-medium">{selectedSkill.futureDemand}</span>
                           </div>
                           <div className="flex justify-between">
                              <span className="text-muted-foreground">Projected Supply:</span>
                              <span className="font-medium">{selectedSkill.projectedSupply}</span>
                           </div>
                           <div className="pt-3 border-t flex justify-between font-bold">
                              <span>Forecasted Deficit:</span>
                              <span className={selectedSkill.deficit > 0 ? "text-red-500" : "text-green-500"}>
                                 {selectedSkill.deficit}
                              </span>
                           </div>
                        </div>

                        {selectedSkill.deficit > 0 ? (
                           <div className="space-y-4 pt-4 border-t">
                              <div className="flex items-center gap-2">
                                 <BrainCircuit className="w-5 h-5 text-primary" />
                                 <h4 className="font-semibold">AI Workforce Strategy</h4>
                              </div>
                              
                              {!aiRecommendation && !aiLoading && (
                                 <Button onClick={handleGenerateStrategy} className="w-full">
                                    Generate AI Strategy
                                 </Button>
                              )}

                              {aiLoading && (
                                 <div className="flex justify-center p-4">
                                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                                 </div>
                              )}

                              {aiRecommendation && (
                                 <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg text-sm leading-relaxed whitespace-pre-wrap">
                                    {aiRecommendation}
                                 </div>
                              )}
                           </div>
                        ) : (
                           <div className="pt-4 border-t text-sm text-green-600 bg-green-500/10 p-4 rounded-lg">
                              Supply meets or exceeds demand. No deficit forecasted.
                           </div>
                        )}
                     </div>
                   ) : (
                     <div className="text-center text-muted-foreground py-10">
                        Select a skill to view details
                     </div>
                   )}
                </Card>
              </div>

            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
