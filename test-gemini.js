import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function testGemini() {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
    console.log("No GEMINI_API_KEY found.");
    return;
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
          contents: [{ parts: [{ text: "Hello" }] }],
        }),
      }
    );
    
    const data = await res.json();
    if (res.ok) {
        console.log("SUCCESS");
    } else {
        console.log("FAILED:", res.status, JSON.stringify(data));
    }
  } catch(e) {
    console.log("ERROR:", e.message);
  }
}

testGemini();
