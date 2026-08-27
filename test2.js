import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
const key = process.env.GEMINI_API_KEY;
fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${key}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ contents: [{ parts: [{ text: 'Reply OK' }] }] })
}).then(r => r.json()).then(console.log).catch(console.error);
