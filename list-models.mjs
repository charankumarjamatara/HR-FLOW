import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function listModels() {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`);
    const data = await res.json();
    console.log(data.models.map(m => m.name));
  } catch(e) {
    console.log(e);
  }
}
listModels();
