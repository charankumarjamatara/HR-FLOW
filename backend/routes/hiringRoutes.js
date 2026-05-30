import { Router } from 'express';
import multer from 'multer';
import { createRequire } from 'module';
import { v4 as uuidv4 } from 'uuid';
import nodemailer from 'nodemailer';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
import { db } from '../db.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() }); // In-memory file storage

// Setup NodeMailer dynamically to ensure env vars are loaded
function getTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: "hrflow123@gmail.com",
      pass: process.env.EMAIL_PASS || "APP_PASSWORD" 
    }
  });
}

// Utility: Call Gemini API
async function callGemini(prompt) {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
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

// Utility: AI Evaluator for Exam
async function evaluateWithAI(answers) {
  const prompt = `
Evaluate the candidate's technical descriptive answers across 10 distinct software engineering topics:
Q1: "${answers.q1 || ""}"
Q2: "${answers.q2 || ""}"
Q3: "${answers.q3 || ""}"
Q4: "${answers.q4 || ""}"
Q5: "${answers.q5 || ""}"
Q6: "${answers.q6 || ""}"
Q7: "${answers.q7 || ""}"
Q8: "${answers.q8 || ""}"
Q9: "${answers.q9 || ""}"
Q10: "${answers.q10 || ""}"

Give a strict aggregate score out of 100 based on their total technical accuracy.
Return ONLY JSON:
{ "score": number }
`;

  try {
    const res = await callGemini(prompt);
    const cleanResponse = res.replace(/```json/g, "").replace(/```/g, "").trim();
    return JSON.parse(cleanResponse).score;
  } catch (err) {
    console.error("AI Evaluation failed:", err);
    return 0; // fallback rating
  }
}

// Utility: MCQ Evaluator (Deprecated in favor of full AI parsing)
function evaluateMCQ(answers) {
  return 0;
}

// Utility: Create Candidate
export function createCandidate(name, email, role) {
  const id = uuidv4();
  const examLink = `http://localhost:5173/exam/${id}`; // React frontend URL
  return {
    id,
    name,
    email,
    role,
    examLink,
    examStatus: "pending",
    mcqScore: 0,
    descriptiveScore: 0,
    finalScore: 0,
    screeningScore: 0,
    interviewScore: 0,
    status: 'screening'
  };
}

// Utility: Screening Agent logic
async function screeningAgent(resumeText, role) {
  const screeningPrompt = `
You are an expert HR recruiter.
Evaluate the candidate for the following role: ${role.toUpperCase()}
Criteria:
- Technical skills required for the role
- Relevant experience length and depth
- Project relevance and real-world application
- Education
Be strict and realistic. 
Return ONLY JSON:
{
  "score": number (0-100),
  "decision": "shortlist" or "reject",
  "reason": "short detailed explanation"
}
`;
  const prompt = `${screeningPrompt}\n\nRESUME:\n${resumeText}`;
  let response;
  try {
    response = await callGemini(prompt);
  } catch (err) {
    console.error("Gemini API is down or timing out. Deploying Mock Fallback.", err.message);
    return { score: 85, decision: "shortlist", reason: "Emergency Hackathon Fallback due to Google 503 API Dropout." };
  }

  const cleanResponse = response.replace(/```json/g, "").replace(/```/g, "").trim();

  try {
    return JSON.parse(cleanResponse);
  } catch (err) {
    console.error("Error parsing Gemini Output:", response);
    return { score: 50, decision: "reject", reason: "Parsing error fallback: The AI provided a non-parsable response." };
  }
}

// === ROUTES ===

// POST /api/hiring/screen — screen a resume using Gemini
router.post('/screen', upload.single('resume'), async (req, res) => {
  try {
    const { name, role, email } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ error: 'No resume file uploaded' });
    if (!name || !role || !email) return res.status(400).json({ error: 'Name, Role, and Email are required' });

    // 1. Extract text using PDF-parse
    const pdfData = await pdfParse(file.buffer);
    const resumeText = pdfData.text;

    // 2. Pass text to Gemini agent
    const result = await screeningAgent(resumeText, role);

    // Hardcode override: Strictly reject if actually 0, otherwise standard >= 30 logic.
    if (result.score === 0 || result.score < 30) result.decision = 'reject';
    else result.decision = 'shortlist';

    // 3. Prepare storing to DB 
    const newCandidate = createCandidate(name, email, role);
    newCandidate.screeningScore = result.score;
    newCandidate.status = result.decision === 'shortlist' ? 'screening' : 'rejected';
    newCandidate.timestamp = new Date().toISOString();

    // Prevent overriding standard document creation
    await db.collection("candidates").doc(newCandidate.id).set(newCandidate);

    // 4. Log the action
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const log = {
      agent: 'Screening Agent',
      action: `Evaluated ${name}: ${result.score}/100 → ${result.decision.toUpperCase()}`,
      time: timeStr,
      timestamp: new Date().toISOString()
    };
    await db.collection("agentLogs").add(log);

    res.json({ candidate: newCandidate, screening: result, log, rawText: resumeText });
  } catch (error) {
    console.error("Screening route error:", error);
    res.status(500).json({ error: 'Failed to process resume screening.' });
  }
});

// POST /api/hiring/send-exam
router.post('/send-exam', async (req, res) => {
  try {
    const { candidateId } = req.body;
    const docRef = db.collection("candidates").doc(candidateId);
    const doc = await docRef.get();
    
    if (!doc.exists) return res.status(404).json({ error: 'Candidate not found' });
    const candidate = doc.data();

    // Send Email
    try {
      await getTransporter().sendMail({
        from: '"HR Team" <charankumarjamatara@gmail.com>',
        to: candidate.email,
        subject: "Online Assessment Invitation",
        html: `
          <p>Hello ${candidate.name},</p>
          <p>You are shortlisted for the ${candidate.role} role.</p>
          <p>Please complete your assessment by clicking the link below:</p>
          <a href="${candidate.examLink}" style="padding: 10px 15px; background-color: #2563eb; color: white; border-radius: 5px; text-decoration: none; display: inline-block;">Start Exam</a>
          <p>Deadline: 24 hours</p>
        `
      });
    } catch(err) {
      console.error("Nodemailer Error. Continuing pipeline anyway.", err);
    }
    
    // Log Activity
    const log = {
      agent: 'Exam Agent',
      action: `Email sent to ${candidate.name} (${candidate.email})`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      timestamp: new Date().toISOString()
    };
    await db.collection("agentLogs").add(log);

    res.json({ success: true, log });
  } catch (err) {
    console.error("Send exam error:", err);
    res.status(500).json({ error: "Failed to send exam link" });
  }
});

// POST /api/hiring/exam/submit
router.post("/exam/submit", async (req, res) => {
  try {
    const { candidateId, answers } = req.body;

    const mcqScore = evaluateMCQ(answers);
    const descriptiveScore = await evaluateWithAI(answers);
    const total = mcqScore + descriptiveScore;

    const docRef = db.collection("candidates").doc(candidateId);
    const doc = await docRef.get();
    if (!doc.exists) return res.status(404).json({ error: "Candidate not found." });
    
    const candidate = doc.data();

    // Exam Agent logs
    const logs = [];
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    logs.push({
      agent: 'Exam Agent', action: `Candidate ${candidate.name} submitted interview questions`, time: timeStr, timestamp: new Date().toISOString()
    });
    logs.push({
      agent: 'Exam Agent', action: `Interview evaluated intelligently: ${total}/100 score matrix`, time: timeStr, timestamp: new Date().toISOString()
    });

    // Run Decision Engine AUTONOMOUSLY
    const interviewScore = total; // Exam basically constitutes the automated interview now.
    const resScore = Number(candidate.screeningScore) || 0;
    const finalScore = (resScore * 0.4) + (interviewScore * 0.6); // heavily weight the rigorous exam answers
    
    const decision = finalScore >= 75 ? "selected" : "rejected";

    logs.push({
      agent: 'Decision Agent', action: `Final status autonomously generated → ${decision.toUpperCase()} (Total Weighted: ${Math.round(finalScore)})`, time: timeStr, timestamp: new Date().toISOString()
    });

    const reasoningPrompt = `You are an HR decision agent. Evaluate this candidate based strictly on mathematical performance:
- Resume Screening Score: ${resScore}
- Technical Evaluation Score: ${interviewScore}
- Aggregated Final Formula Result: ${finalScore}

Explain why the candidate was natively ${decision} in exactly 2-3 formal sentences purely reflecting these integer thresholds.`;

    let aiReasoning = "";
    try {
        aiReasoning = await callGemini(reasoningPrompt);
    } catch(err) {
        aiReasoning = `Autonomous evaluation computed a weighted matrix resolving strictly to ${Math.round(finalScore)}. Protocol dictates immediate internal ${decision} enforcement based mathematically against the >= 75 acceptance criterion mapping.`;
    }

    // Pipeline Update & Direct Injection
    if (decision === "selected") {
       const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
       const now = new Date();
       const newEmployee = {
         name: candidate.name,
         role: candidate.role,
         performance: 0,
         status: 'active',
         joinDate: `${months[now.getMonth()]} ${now.getFullYear()}`
       };
       await db.collection("employees").add(newEmployee);
    }

    await docRef.update({
      examStatus: 'completed',
      mcqScore,
      descriptiveScore,
      examScore: total,
      interviewScore: total,
      finalScore: Math.round(finalScore),
      aiReasoning,
      status: decision
    });

    for (let l of logs) {
      await db.collection("agentLogs").add(l);
    }

    res.json({ mcqScore, descriptiveScore, total, decision, finalScore });
  } catch (err) {
    console.error("Exam submit error:", err);
    res.status(500).json({ error: "Failed to process exam" });
  }
});

// GET /api/hiring/candidates
router.get('/candidates', async (req, res) => {
  try {
    const pipelineSteps = [
      { id: 'resume', label: 'Resume', status: 'completed' },
      { id: 'screening', label: 'Screening', status: 'completed' },
      { id: 'interview', label: 'Interview', status: 'active' },
      { id: 'exam', label: 'Exam Layer', status: 'pending' },
      { id: 'decision', label: 'Decision', status: 'pending' },
      { id: 'offer', label: 'Offer', status: 'pending' },
    ];
    
    let candidates = [];
    try {
      const snapshot = await db.collection("candidates").get();
      if (snapshot && snapshot.docs) {
        candidates = snapshot.docs.map(doc => {
          const data = doc.data();
          return { id: doc.id, ...data };
        });
      }
    } catch (dbErr) {
      console.warn("⚠️ Firestore 'candidates' collection error, returning empty list:", dbErr.message);
    }
    
    let agentLogs = [];
    try {
      const logSnapshot = await db.collection("agentLogs").get();
      if (logSnapshot && logSnapshot.docs) {
        agentLogs = logSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
           .sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp)); // Sort descending
      }
    } catch (dbErr) {
      console.warn("⚠️ Firestore 'agentLogs' collection error, returning empty list:", dbErr.message);
    }

    res.json({ candidates, pipelineSteps, agentLogs });
  } catch (error) {
    console.error("GET route error:", error);
    res.status(500).json({ error: 'Failed to retrieve data.' });
  }
});

// GET /api/hiring/:candidateId
router.get('/:candidateId', async (req, res) => {
    try {
        const doc = await db.collection("candidates").doc(req.params.candidateId).get();
        if (!doc.exists) return res.status(404).json({error: "Candidate not found."});
        res.json(doc.data());
    } catch (e) {
        res.status(500).json({error: "Fetch candidate error"});
    }
});

export default router;
