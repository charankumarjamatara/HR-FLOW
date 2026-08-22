import dotenv from 'dotenv';
import path from 'path';

// If started from backend/, look one level up. If started from root, look in current dir.
const envPath = process.cwd().endsWith('backend') ? '../.env.local' : '.env.local';
dotenv.config({ path: envPath });
