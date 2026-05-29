import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    contents: [{ parts: [{ text: "Hello!" }] }],
  })
}).then(res => res.json().then(data => console.log(res.status, data)));
