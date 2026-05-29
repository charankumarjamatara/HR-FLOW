import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const memDb = db._storage; // Safe to use for aggregated counts

    // 1. Employee Count
    const totalEmployees = memDb.employees?.length || 0;
    
    // 2. Candidate Count
    const activeCandidates = memDb.candidates?.length || 0;
    const finalStageCandidates = memDb.candidates?.filter(c => c.status === 'selected' || c.status === 'interview').length || 0;

    // 3. Leave Count
    const pendingLeaves = memDb.leaves?.filter(l => l.status === 'pending').length || 0;

    // 4. Avg Performance
    let avgPerformance = 8.4; // fallback baseline
    if (memDb.performance && memDb.performance.length > 0) {
       const sum = memDb.performance.reduce((acc, curr) => acc + (curr.overallScore || 0), 0);
       avgPerformance = (sum / memDb.performance.length).toFixed(1);
    }

    // 5. Recent Activity
    let recentActivity = [...(memDb.agentLogs || [])];
    recentActivity.sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    // Format dates for UI 
    const formattedRecentActivity = recentActivity.slice(0, 5).map(log => {
      // Create a relative time e.g. "5m ago" safely
      const minutesAgo = Math.floor((new Date() - new Date(log.timestamp)) / 60000);
      let timeStr = `${minutesAgo}m ago`;
      if (minutesAgo === 0) timeStr = "Just now";
      if (minutesAgo > 60) timeStr = `${Math.floor(minutesAgo / 60)}h ago`;
      if (minutesAgo > 1440) timeStr = `${Math.floor(minutesAgo / 1440)}d ago`;

      return {
          action: `Agent Action: ${log.agent}`,
          detail: log.action,
          time: timeStr
      };
    });

    // 6. Agents Processed sums
    const aiAgentStatus = [
      { 
         name: "Screening Agent", 
         status: "Active", 
         processed: `${memDb.agentLogs.filter(a => a.agent === 'Screening Agent').length} resumes processed` 
      },
      { 
         name: "Exam Agent", 
         status: "Active", 
         processed: `${memDb.agentLogs.filter(a => a.agent === 'Exam Agent').length} exams launched` 
      },
      { 
         name: "Decision Agent", 
         status: "Active", 
         processed: `${memDb.agentLogs.filter(a => a.agent === 'Decision Agent').length} decisions tracked` 
      },
      { 
         name: "Performance Agent", 
         status: "Active", 
         processed: `${memDb.agentLogs.filter(a => a.agent === 'Performance Agent' || a.agent?.includes('Performance')).length} reviews processed` 
      }
    ];

    res.json({
       stats: [
         { label: "Total Employees", value: String(totalEmployees), icon: "Users", change: `Live Total`, changeType: "neutral" },
         { label: "Active Candidates", value: String(activeCandidates), icon: "UserCheck", change: `${finalStageCandidates} in final stage`, changeType: "positive" },
         { label: "Pending Leaves", value: String(pendingLeaves), icon: "CalendarDays", change: `${pendingLeaves} need approval`, changeType: "neutral" },
         { label: "Avg Performance", value: String(avgPerformance), icon: "TrendingUp", change: "Systemwide Average", changeType: "positive" }
       ],
       recentActivity: formattedRecentActivity,
       aiAgentStatus
    });

  } catch (error) {
    console.error("Dashboard Aggregation Error:", error);
    res.status(500).json({ error: "Failed to generate dashboard metrics" });
  }
});

export default router;
