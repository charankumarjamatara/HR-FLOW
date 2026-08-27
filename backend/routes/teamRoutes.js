import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

// Utility: Call Gemini API
async function callGemini(prompt) {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
      console.warn("⚠️ No GEMINI_API_KEY found, returning fallback explanation.");
      return "Fallback Explanation: AI functionality is disabled because GEMINI_API_KEY is not set.";
  }

  try {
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
  } catch (err) {
      console.error("Gemini API call failed:", err);
      return "Fallback Explanation: AI is currently unavailable due to an API error.";
  }
}

// GET /api/teams - Group employees by project
router.get('/', async (req, res) => {
  try {
    let projects = [];
    let employees = [];

    // Fetch projects
    try {
      const pSnap = await db.collection("projects").get();
      if (pSnap && pSnap.docs) {
        projects = pSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }
    } catch (e) {
       console.warn("Error fetching projects", e);
    }

    // Fetch employees
    try {
      const eSnap = await db.collection("employees").get();
      if (eSnap && eSnap.docs) {
        employees = eSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }
    } catch (e) {
       console.warn("Error fetching employees", e);
    }

    // Grouping
    const unassigned = {
      id: "unassigned",
      name: "Unassigned",
      members: [],
      skillCoverage: 0,
      requiredSkills: {}
    };

    const teams = projects.map(p => ({
       ...p,
       members: [],
       skillCoverage: 0
    }));

    employees.forEach(emp => {
       if (!emp.projectId) {
           unassigned.members.push(emp);
       } else {
           const team = teams.find(t => t.id === emp.projectId);
           if (team) {
               team.members.push(emp);
           } else {
               unassigned.members.push(emp); // Project not found
           }
       }
    });

    // Calculate skill coverage for each team based on required skills
    teams.forEach(team => {
        let totalRequired = 0;
        let totalCovered = 0;
        
        const requiredSkills = team.requiredSkills || {};
        const teamSkills = {};

        // Aggregate team skills
        team.members.forEach(member => {
            (member.skills || []).forEach(skill => {
                 teamSkills[skill] = (teamSkills[skill] || 0) + 1;
            });
        });

        // Calculate coverage
        Object.entries(requiredSkills).forEach(([skill, count]) => {
            totalRequired += count;
            // Cap the contribution of a skill to its required count
            const covered = Math.min(teamSkills[skill] || 0, count);
            totalCovered += covered;
        });

        team.skillCoverage = totalRequired > 0 ? Math.round((totalCovered / totalRequired) * 100) : 100;
        team.teamSkills = teamSkills;
    });

    const result = [...teams, unassigned];
    res.json({ teams: result });

  } catch (err) {
    console.error("Teams fetch error:", err);
    res.status(500).json({ error: "Failed to fetch teams" });
  }
});

// POST /api/teams/analyze - Analyze candidate compatibility
router.post('/analyze', async (req, res) => {
    try {
        const { candidateId, projectId, proposedRole } = req.body;
        
        if (!candidateId || !projectId) {
            return res.status(400).json({ error: "candidateId and projectId are required."});
        }

        let candidate = null;
        let project = null;
        let teamMembers = [];

        // 1. Fetch Candidate
        try {
            const cDoc = await db.collection("candidates").doc(candidateId).get();
            if (cDoc.exists) candidate = { id: cDoc.id, ...cDoc.data() };
        } catch(e) {}
        
        if (!candidate) return res.status(404).json({ error: "Candidate not found."});

        // 2. Fetch Project
        try {
            const pDoc = await db.collection("projects").doc(projectId).get();
            if (pDoc.exists) project = { id: pDoc.id, ...pDoc.data() };
        } catch(e) {}

        if (!project) return res.status(404).json({ error: "Project not found."});

        // 3. Fetch Team Members
        try {
            const eSnap = await db.collection("employees").get();
            if (eSnap && eSnap.docs) {
                const allEmp = eSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                teamMembers = allEmp.filter(e => e.projectId === projectId);
            }
        } catch(e) {}

        // --- 4. COMPATIBILITY ALGORITHM ---
        
        // Extract Candidate Skills (mocking basic parsing from their applied role if no explicit skills list exists in candidate model, but assume they might have skills from screen)
        // Since db.json candidates don't explicitly have a "skills" array, we'll derive it from their role, or we can use a hardcoded fallback for the demo
        let candidateSkills = candidate.skills || [];
        if (candidateSkills.length === 0) {
           // Hackathon heuristic: Give them skills based on role
           const roleUpper = (candidate.role || "").toUpperCase();
           if (roleUpper.includes("FRONTEND") || roleUpper.includes("FRONT END") || roleUpper.includes("UX")) candidateSkills = ["React", "UI/UX"];
           else if (roleUpper.includes("DATA")) candidateSkills = ["Python", "Data Analysis", "SQL"];
           else if (roleUpper.includes("FULLSTACK") || roleUpper.includes("FULL STACK")) candidateSkills = ["React", "Python", "Cloud"];
           else candidateSkills = ["GenAI"]; // Default
        }

        const requiredSkills = project.requiredSkills || {};
        
        // A. Skill Complementarity (35%)
        // Does the candidate have skills the team is currently missing?
        let teamSkills = {};
        teamMembers.forEach(m => {
            (m.skills || []).forEach(s => { teamSkills[s] = (teamSkills[s] || 0) + 1; });
        });

        let missingRequiredSkills = [];
        Object.entries(requiredSkills).forEach(([skill, count]) => {
            if ((teamSkills[skill] || 0) < count) missingRequiredSkills.push(skill);
        });

        let complementaryMatches = 0;
        candidateSkills.forEach(skill => {
             // Exact match or partial match
             if (missingRequiredSkills.some(req => req.toLowerCase() === skill.toLowerCase())) {
                 complementaryMatches++;
             }
        });
        
        let complementarityScore = missingRequiredSkills.length === 0 ? 100 : Math.min(100, Math.round((complementaryMatches / missingRequiredSkills.length) * 100) + 20); // +20 baseline
        if (complementarityScore > 100) complementarityScore = 100;

        // B. Project / Role Relevance (25%)
        // Does the candidate have the project's required skills?
        let relevanceMatches = 0;
        const requiredSkillNames = Object.keys(requiredSkills);
        candidateSkills.forEach(skill => {
             if (requiredSkillNames.some(req => req.toLowerCase() === skill.toLowerCase())) {
                 relevanceMatches++;
             }
        });
        let relevanceScore = requiredSkillNames.length === 0 ? 100 : Math.min(100, Math.round((relevanceMatches / requiredSkillNames.length) * 100) + 30);
        if (relevanceScore > 100) relevanceScore = 100;

        // C. Experience Compatibility (15%)
        // Since we don't have deep experience data, we use screeningScore as a proxy for experience/quality
        let experienceScore = candidate.screeningScore || 70;
        
        // D. Team Skill Coverage (15%)
        // How much does coverage improve?
        let totalRequired = 0;
        let totalCoveredBefore = 0;
        let totalCoveredAfter = 0;

        Object.entries(requiredSkills).forEach(([skill, count]) => {
            totalRequired += count;
            totalCoveredBefore += Math.min(teamSkills[skill] || 0, count);
            
            let candidateHasSkill = candidateSkills.some(s => s.toLowerCase() === skill.toLowerCase()) ? 1 : 0;
            totalCoveredAfter += Math.min((teamSkills[skill] || 0) + candidateHasSkill, count);
        });

        let coverageScore = 70; // Base
        if (totalRequired > 0) {
            let coverageImprovement = ((totalCoveredAfter - totalCoveredBefore) / totalRequired) * 100;
            coverageScore = Math.min(100, 70 + (coverageImprovement * 2)); // Boost by improvement
        }

        // E. Collaboration Fit (10%)
        // Constant standard fit for hackathon unless we have psychometrics
        let collaborationScore = 85; 

        // Weighted Total
        const totalScore = Math.round(
            (complementarityScore * 0.35) +
            (relevanceScore * 0.25) +
            (experienceScore * 0.15) +
            (coverageScore * 0.15) +
            (collaborationScore * 0.10)
        );

        let classification = "Low Fit";
        if (totalScore >= 80) classification = "Excellent Fit";
        else if (totalScore >= 65) classification = "Good Fit";
        else if (totalScore >= 50) classification = "Moderate Fit";

        // --- 5. AI EXPLANATION ---
        const prompt = `
You are an expert HR Analyst.
We evaluated candidate "${candidate.name}" for the project "${project.name}" (Role: ${proposedRole}).
Their calculated compatibility score is ${totalScore}/100 (${classification}).

Breakdown:
- Skill Complementarity: ${complementarityScore}%
- Project Relevance: ${relevanceScore}%
- Experience Match: ${experienceScore}%
- Impact on Team Skill Coverage: ${coverageScore}%
- Collaboration Fit: ${collaborationScore}%

Project Required Skills: ${JSON.stringify(requiredSkills)}
Candidate Skills: ${JSON.stringify(candidateSkills)}
Current Team Size: ${teamMembers.length}

Provide a concise, 3-4 sentence HR recommendation explaining this score. 
Highlight their primary contribution to the team and note any potential concerns or skill gaps.
End with a clear final recommendation (e.g., "Proceed with hiring and provide X onboarding").
Do NOT mention the numerical weights, just explain the value they bring.
`;
        
        const aiExplanation = await callGemini(prompt);

        res.json({
            score: totalScore,
            classification,
            breakdown: {
                skillComplementarity: complementarityScore,
                projectRelevance: relevanceScore,
                experienceCompatibility: experienceScore,
                teamSkillCoverage: coverageScore,
                collaborationFit: collaborationScore
            },
            aiExplanation
        });

    } catch (err) {
        console.error("Analyze candidate error:", err);
        res.status(500).json({ error: "Failed to analyze candidate" });
    }
});

export default router;
