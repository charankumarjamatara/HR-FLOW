import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { Card } from "../components/ui/card";
import { Users, UserCheck, CalendarDays, TrendingUp } from "lucide-react";
import { API_BASE_URL } from "../config";

// Map string icon names from API to Lucide components
const iconMap: Record<string, any> = {
  Users,
  UserCheck, 
  CalendarDays,
  TrendingUp
};

export default function Dashboard() {
  const [dashboardData, setDashboardData] = useState({
    stats: [
      { label: "Total Employees", value: "...", icon: "Users", change: "...", changeType: "neutral" },
      { label: "Active Candidates", value: "...", icon: "UserCheck", change: "...", changeType: "neutral" },
      { label: "Pending Leaves", value: "...", icon: "CalendarDays", change: "...", changeType: "neutral" },
      { label: "Avg Performance", value: "...", icon: "TrendingUp", change: "...", changeType: "neutral" }
    ],
    recentActivity: [],
    aiAgentStatus: []
  });

  const fetchDashboardData = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/dashboard`);
      if (res.ok) {
        const data = await res.json();
        setDashboardData(data);
      }
    } catch (err) {
      console.error("Failed to fetch dashboard metrics natively:", err);
    }
  };

  useEffect(() => {
    // Initial fetch on mount
    fetchDashboardData();

    // Setup aggressive 3-second polling for live presentation
    const intv = setInterval(fetchDashboardData, 3000);
    return () => clearInterval(intv);
  }, []);

  return (
    <Layout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
        {/* Header */}
        <div>
          <h1>Dashboard</h1>
          <p className="text-muted-foreground mt-1 flex items-center gap-2">
            Overview of your AI-powered HR system 
            <span className="relative flex h-3 w-3 inline-block">
               <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
               <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
            <span className="text-xs text-green-500 font-medium">Live Linked</span>
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {dashboardData.stats.map((stat: any) => {
            const Icon = iconMap[stat.icon] || Users;
            return (
              <Card key={stat.label} className="p-4 sm:p-6 transition-all duration-300">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl sm:text-3xl font-bold">{stat.value}</p>
                  <p className={`text-sm ${
                    stat.changeType === "positive" ? "text-accent" : "text-muted-foreground"
                  }`}>
                    {stat.change}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Recent Activity */}
          <Card className="p-4 sm:p-6 h-[400px] overflow-y-auto">
            <h3 className="mb-4">Live Agent Activity Logs</h3>
            <div className="space-y-4">
              {dashboardData.recentActivity.length > 0 ? dashboardData.recentActivity.map((activity: any, index: number) => (
                <div
                  key={index}
                  className="pb-4 border-b border-border last:border-0 last:pb-0 animate-in fade-in slide-in-from-left-4 duration-500"
                >
                  <div className="flex justify-between items-start mb-1 gap-2">
                    <p className="text-sm font-medium">{activity.action}</p>
                    <span className="text-xs font-semibold text-accent whitespace-nowrap">{activity.time}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{activity.detail}</p>
                </div>
              )) : <div className="text-sm text-muted-foreground">No recent agent activity. Trigger a resume screening!</div>}
            </div>
          </Card>

          {/* Quick Actions */}
          <Card className="p-4 sm:p-6">
            <h3 className="mb-4">AI Agent Workloads</h3>
            <div className="space-y-4">
              {dashboardData.aiAgentStatus.map((agent: any, index: number) => (
                <div
                  key={index}
                  className="pb-4 border-b border-border last:border-0 last:pb-0"
                >
                  <div className="flex justify-between items-start mb-1 gap-2">
                    <p className="text-sm font-medium">{agent.name}</p>
                    <span className="text-xs px-2 py-1 bg-accent/10 text-accent rounded-full whitespace-nowrap animate-pulse">
                      {agent.status}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{agent.processed}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
