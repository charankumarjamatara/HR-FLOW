# HR-FLOW: Autonomous HR Operating System

**HR-FLOW** is an AI-powered Autonomous HR Operating System designed to automate core human resource tasks such as candidate screening, technical interviews, leave approvals, and employee lifecycle management. 

By utilizing AI agents driven by Google's Gemini LLM, HR-FLOW brings "Smart Automation" to processes that are traditionally manual, biased, and time-consuming.

---

## 1. Automated Hiring & Recruitment Workflow

The recruitment pipeline is heavily driven by Autonomous Agents capable of parsing documents, generating scores, and making immediate data-backed hiring decisions.

### 📄 Resume Screening Agent
- Candidates upload their resumes in PDF format.
- A **Screening Agent** parses the text from the PDF and feeds it into the Gemini API.
- The AI evaluates technical skills, experience depth, and education to generate a score (0-100).
- The agent makes an autonomous decision (`shortlist` or `reject`) and documents its reasoning. 

### ✉️ Automated Assessment Invitation
- Shortlisted candidates are automatically sent an email (via Nodemailer) containing a secure, unique link to an online examination portal.

### 🧠 AI Exam Evaluation Agent
- The candidate answers technical, descriptive questions via the React-based portal.
- Upon submission, the **Exam Evaluation Agent** feeds the descriptive answers into the Gemini model.
- The AI strictly evaluates the accuracy of the technical responses across multiple software engineering topics and returns an aggregated score.

### ⚖️ Autonomous Decision Engine
- The system calculates a weighted final score based on the Resume Screening Score (40%) and the Technical Evaluation Score (60%).
- If the final score crosses a strict mathematical threshold (e.g., `>= 75`), the candidate is natively marked as `selected`.
- An AI reasoning report is generated to explain the decision, providing full transparency.
- Selected candidates are **automatically injected into the active Employee Database**.

---

## 2. Automated Leave Management

Handling leave requests is streamlined using AI to ensure fairness and efficiency without human bottlenecks.

### 🏖️ Leave Processing Agent
- Employees submit leave requests outlining the required days, reason, and current team workload.
- The **Leave Agent** automatically evaluates the request against:
  - The employee's available leave balance.
  - The team's current workload (e.g., requests are rejected during "High" workload periods).
- The AI generates a `decision` (`approved` or `rejected`), provides an explanatory `reason`, and assigns an AI confidence score.
- **Human Override:** HR personnel can still step in to manually override the AI's decision if nuanced context requires it.

---

## 3. Employee & Performance Management

HR-FLOW continuously tracks and manages the active workforce.

### 👥 Active Employee Roster
- Maintains a real-time list of all active employees, seamlessly populated by the Hiring Decision Engine.
- HR managers can view, update, and manage employee records, including role and status.

### 📈 Performance Tracking
- Stores historical performance data, providing metrics such as an overall `score`, `trend` (up/stable/down), strengths, and areas for improvement.
- Displays this data visually, allowing management to track the health and productivity of the team at a glance.

---

## Technical Stack Overview

- **Frontend:** React 18, Vite, React Router, TailwindCSS, Radix UI (Headless UI components), Recharts (for performance data visualization).
- **Backend:** Node.js, Express.
- **AI Integration:** Google Gemini 2.0 Flash API (for text reasoning and evaluation).
- **Data Parsing:** `pdf-parse` for automated resume extraction.
- **Database/Storage:** Cloud Firestore (Firebase Admin) for persistent candidate, employee, and agent log data.
- **Communications:** Nodemailer for automated email dispatch.

## Conclusion

HR-FLOW represents the future of Smart Automation in Human Resources. By delegating data-heavy evaluations (like resume parsing and exam grading) to AI agents, HR professionals can focus on culture, strategy, and human connection rather than administrative paperwork.
