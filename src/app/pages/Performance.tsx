import Layout from "../components/Layout";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Progress } from "../components/ui/progress";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface PerformanceData {
  id: string;
  name: string;
  role: string;
  score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  trend: "up" | "stable" | "down";
}

const performanceData: PerformanceData[] = [
  {
    id: "1",
    name: "Sarah Johnson",
    role: "Product Designer",
    score: 92,
    feedback: "Exceptional design work with strong attention to detail. Consistently delivers high-quality results.",
    strengths: ["Creative thinking", "User-centered design", "Team collaboration"],
    improvements: ["Time management", "Documentation"],
    trend: "up",
  },
  {
    id: "2",
    name: "Michael Chen",
    role: "Full Stack Engineer",
    score: 88,
    feedback: "Strong technical skills and problem-solving abilities. Great team player.",
    strengths: ["Technical expertise", "Code quality", "Mentoring"],
    improvements: ["Communication", "Project planning"],
    trend: "stable",
  },
  {
    id: "3",
    name: "David Kim",
    role: "Data Scientist",
    score: 95,
    feedback: "Outstanding analytical skills and innovative approach to complex problems.",
    strengths: ["Data analysis", "Machine learning", "Research"],
    improvements: ["Presentation skills"],
    trend: "up",
  },
];

const chartData = [
  { name: "Sarah J.", score: 92 },
  { name: "Michael C.", score: 88 },
  { name: "Emily R.", score: 85 },
  { name: "David K.", score: 95 },
  { name: "Lisa A.", score: 82 },
  { name: "James W.", score: 90 },
];

export default function Performance() {
  const getTrendBadge = (trend: PerformanceData["trend"]) => {
    const config = {
      up: { variant: "default" as const, label: "↑ Improving", className: "bg-accent" },
      stable: { variant: "secondary" as const, label: "→ Stable" },
      down: { variant: "destructive" as const, label: "↓ Needs attention" },
    };

    const { variant, label, className } = config[trend];
    return (
      <Badge variant={variant} className={className}>
        {label}
      </Badge>
    );
  };

  return (
    <Layout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
        {/* Header */}
        <div>
          <h1>Performance Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            AI-generated performance insights and reviews
          </p>
        </div>

        {/* Chart */}
        <Card className="p-4 sm:p-6">
          <h3 className="mb-4 sm:mb-6">Team Performance Overview</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis 
                dataKey="name" 
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                interval={0}
                angle={-30}
                textAnchor="end"
                height={60}
              />
              <YAxis 
                tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                domain={[0, 100]}
                width={35}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.5rem',
                }}
              />
              <Bar dataKey="score" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Performance Cards */}
        <div className="space-y-4">
          <h3>Individual Reviews</h3>
          {performanceData.map((employee) => (
            <Card key={employee.id} className="p-4 sm:p-6">
              <div className="space-y-4 sm:space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-1">
                      <h4>{employee.name}</h4>
                      {getTrendBadge(employee.trend)}
                    </div>
                    <p className="text-sm text-muted-foreground">{employee.role}</p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-2xl sm:text-3xl mb-1">{employee.score}</p>
                    <p className="text-sm text-muted-foreground">Performance Score</p>
                  </div>
                </div>

                {/* Progress Bar */}
                <Progress value={employee.score} className="h-2" />

                {/* Feedback */}
                <div>
                  <p className="text-sm mb-2 text-muted-foreground">AI-Generated Feedback:</p>
                  <p className="text-sm">{employee.feedback}</p>
                </div>

                {/* Strengths and Improvements */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <p className="text-sm mb-3 text-muted-foreground">Strengths:</p>
                    <div className="space-y-2">
                      {employee.strengths.map((strength, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
                          <span className="text-sm">{strength}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm mb-3 text-muted-foreground">Areas for Improvement:</p>
                    <div className="space-y-2">
                      {employee.improvements.map((improvement, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0" />
                          <span className="text-sm">{improvement}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
}
