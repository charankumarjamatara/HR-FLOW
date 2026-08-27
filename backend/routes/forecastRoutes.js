import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

// Utility: Call Gemini API (copied pattern from hiringRoutes.js)
async function callGemini(prompt) {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
      console.warn("GEMINI_API_KEY not found in environment. Using fallback response.");
      throw new Error("Missing API Key");
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  );

  if (!res.ok) {
     throw new Error(`Gemini API error: ${res.statusText}`);
  }

  const data = await res.json();
  if (data.candidates && data.candidates[0].content) {
     return data.candidates[0].content.parts[0].text;
  }
  throw new Error("Invalid format from Gemini");
}

// GET /api/forecast?months=12
router.get('/', async (req, res) => {
  try {
    const months = parseInt(req.query.months) || 12;
    
    // Configurable attrition assumption
    let attritionRate = 0.10;
    if (months <= 3) attritionRate = 0.02;
    else if (months <= 6) attritionRate = 0.05;
    else if (months <= 12) attritionRate = 0.10;
    else attritionRate = 0.15; // default for longer

    // 1. Fetch Current Supply (Employees)
    let employees = [];
    try {
      const empSnapshot = await db.collection("employees").get();
      if (empSnapshot && empSnapshot.docs) {
        employees = empSnapshot.docs.map(doc => doc.data());
      }
    } catch (e) {
      console.warn("Failed to fetch employees:", e.message);
    }

    const currentSupplyMap = {};
    employees.forEach(emp => {
       if (emp.skills && Array.isArray(emp.skills)) {
           emp.skills.forEach(skill => {
               currentSupplyMap[skill] = (currentSupplyMap[skill] || 0) + 1;
           });
       }
    });

    // 2. Fetch Future Demand (Projects)
    let projects = [];
    try {
      const projSnapshot = await db.collection("projects").get();
      if (projSnapshot && projSnapshot.docs) {
        projects = projSnapshot.docs.map(doc => doc.data());
      }
    } catch (e) {
      console.warn("Failed to fetch projects. It might be missing in db.json.", e.message);
    }

    const futureDemandMap = {};
    projects.forEach(proj => {
       if (proj.requiredSkills) {
           Object.entries(proj.requiredSkills).forEach(([skill, demand]) => {
               futureDemandMap[skill] = (futureDemandMap[skill] || 0) + demand;
           });
       }
    });

    // 3. Aggregate all skills
    const allSkills = new Set([...Object.keys(currentSupplyMap), ...Object.keys(futureDemandMap)]);
    
    const skillsForecast = [];
    let atRiskCount = 0;
    let criticalCount = 0;
    let highestDeficitSkill = "None";
    let highestDeficitValue = 0;

    allSkills.forEach(skill => {
       const currentSupply = currentSupplyMap[skill] || 0;
       const futureDemand = futureDemandMap[skill] || 0;
       
       const projectedSupply = Math.round(currentSupply * (1 - attritionRate));
       const deficit = Math.max(0, futureDemand - projectedSupply);
       
       let riskPercentage = 0;
       if (futureDemand > 0) {
           riskPercentage = Math.round((deficit / futureDemand) * 100);
       }
       
       let riskLevel = "Low";
       if (riskPercentage > 75) { riskLevel = "Critical"; criticalCount++; }
       else if (riskPercentage > 50) riskLevel = "High";
       else if (riskPercentage > 20) riskLevel = "Medium";

       if (riskPercentage > 20) atRiskCount++;

       if (deficit > highestDeficitValue) {
           highestDeficitValue = deficit;
           highestDeficitSkill = skill;
       }

       skillsForecast.push({
           skill,
           currentSupply,
           futureDemand,
           projectedSupply,
           deficit,
           riskPercentage,
           riskLevel
       });
    });

    // Sort by risk percentage descending
    skillsForecast.sort((a, b) => b.riskPercentage - a.riskPercentage);

    res.json({
      summary: {
         totalAnalyzed: allSkills.size,
         atRisk: atRiskCount,
         critical: criticalCount,
         highestDeficit: highestDeficitSkill
      },
      skills: skillsForecast
    });

  } catch (err) {
    console.error("Forecast GET error:", err);
    res.status(500).json({ error: "Failed to generate forecast" });
  }
});

// POST /api/forecast/recommendation
router.post('/recommendation', async (req, res) => {
   try {
      const { skill, deficit, timeframe, currentSupply, futureDemand } = req.body;
      
      if (!skill) return res.status(400).json({ error: "Skill is required" });

      const prompt = `
You are an expert HR Workforce Strategist.
We have identified a skill deficit for "${skill}".
Timeframe: ${timeframe}
Current Workforce with this skill: ${currentSupply}
Projected Future Demand: ${futureDemand}
Expected Deficit: ${deficit}

Please provide a concise, highly actionable recommendation strategy to mitigate this risk.
Recommend a mix of upskilling, reskilling, and external hiring.
Keep it strictly under 5 sentences. Use a professional, urgent tone.
      `;

      let recommendation = "";
      try {
         recommendation = await callGemini(prompt);
      } catch (e) {
         console.warn("Gemini AI failed. Using fallback.");
         recommendation = `CRITICAL INTERVENTION: ${skill} demand is expected to significantly exceed projected workforce supply. We recommend immediately upskilling adjacent roles to fill ${Math.ceil(deficit/2)} positions, while opening external requisitions to hire the remaining ${Math.floor(deficit/2)} specialists. Consider partnering with specialized training providers to accelerate internal readiness.`;
      }

      res.json({ recommendation });
   } catch(err) {
      console.error("Forecast Recommendation POST error:", err);
      res.status(500).json({ error: "Failed to generate AI recommendation" });
   }
});

export default router;
