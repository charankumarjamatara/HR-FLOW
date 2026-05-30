import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

// Helper to safely get collection documents from Firestore or InMemory fallback
async function getCollectionSafe(collectionName) {
  try {
    if (db && db._storage) {
      // In-memory mock database mode
      return db._storage[collectionName] || [];
    }
    if (db && typeof db.collection === 'function') {
      const snapshot = await db.collection(collectionName).get();
      if (!snapshot || !snapshot.docs) return [];
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
    return [];
  } catch (error) {
    console.warn(`⚠️ Firestore collection '${collectionName}' empty or not found:`, error.message);
    return [];
  }
}

router.get('/', async (req, res) => {
  try {
    // Safely retrieve all collections
    const employees = await getCollectionSafe("employees");
    const candidates = await getCollectionSafe("candidates");
    const leaves = await getCollectionSafe("leaves");
    const performance = await getCollectionSafe("performance");
    const agentLogs = await getCollectionSafe("agentLogs");

    // 1. Employee Count
    const totalEmployees = employees.length;
    
    // 2. Candidate Count
    const activeCandidates = candidates.length;
    const finalStageCandidates = candidates.filter(c => c.status === 'selected' || c.status === 'interview').length;

    // 3. Leave Count
    const pendingLeaves = leaves.filter(l => l.status === 'pending').length;

    // 4. Avg Performance
    let avgPerformance = 8.4; // fallback baseline
    if (performance.length > 0) {
       const sum = performance.reduce((acc, curr) => acc + (curr.overallScore || curr.score || 0), 0);
       avgPerformance = (sum / performance.length).toFixed(1);
    }

    // 5. Recent Activity
    let recentActivity = [...agentLogs];
    recentActivity.sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    // Format dates for UI 
    const formattedRecentActivity = recentActivity.slice(0, 5).map(log => {
      // Create a relative time safely
      const minutesAgo = Math.floor((new Date() - new Date(log.timestamp)) / 60000);
      let timeStr = `${minutesAgo}m ago`;
      if (minutesAgo <= 0 || isNaN(minutesAgo)) timeStr = "Just now";
      else if (minutesAgo > 60) timeStr = `${Math.floor(minutesAgo / 60)}h ago`;
      else if (minutesAgo > 1440) timeStr = `${Math.floor(minutesAgo / 1440)}d ago`;

      return {
          action: `Agent Action: ${log.agent}`,
          detail: log.action || log.message || '',
          time: timeStr
      };
    });

    // 6. Agents Processed sums
    const aiAgentStatus = [
      { 
         name: "Screening Agent", 
         status: "Active", 
         processed: `${agentLogs.filter(a => a.agent === 'Screening Agent').length} resumes processed` 
      },
      { 
         name: "Exam Agent", 
         status: "Active", 
         processed: `${agentLogs.filter(a => a.agent === 'Exam Agent').length} exams launched` 
      },
      { 
         name: "Decision Agent", 
         status: "Active", 
         processed: `${agentLogs.filter(a => a.agent === 'Decision Agent').length} decisions tracked` 
      },
      { 
         name: "Performance Agent", 
         status: "Active", 
         processed: `${agentLogs.filter(a => a.agent === 'Performance Agent' || a.agent?.includes('Performance')).length} reviews processed` 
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
