import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';

let db = null;

try {
  // If FIREBASE_SERVICE_ACCOUNT is provided in .env
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    const app = initializeApp({
      credential: cert(serviceAccount)
    });
    db = getFirestore(app);
    console.log("✅ Successfully connected to Firebase Admin Services.");
  } else if (fs.existsSync('./serviceAccountKey.json')) {
    // Alternatively look for a local JSON file explicitly
    const serviceAccount = JSON.parse(fs.readFileSync('./serviceAccountKey.json', 'utf8'));
    const app = initializeApp({
      credential: cert(serviceAccount)
    });
    db = getFirestore(app);
    console.log("✅ Successfully connected to Firebase using local serviceAccountKey.json.");
  } else {
    // No credentials found, running Mock fallback for local DEV
    console.warn("⚠️ No Firebase service account found. Using an IN-MEMORY mock database. To use actual Firebase, provide serviceAccountKey.json or set FIREBASE_SERVICE_ACCOUNT in .env");
    
    // Persistent Local JSON fallback structured like firestore
    console.warn("⚠️ Using LOCAL PERSISTENT JSON mock database for the hackathon.");
    
    const DB_FILE = path.join(process.cwd(), 'backend', 'db.json');
    let inMemoryStorage = {
      candidates: [],
      agentLogs: [],
      employees: [],
      leaves: [],
      performance: []
    };

    // Load from disk if exists
    if (fs.existsSync(DB_FILE)) {
       try {
         const data = fs.readFileSync(DB_FILE, 'utf8');
         inMemoryStorage = { ...inMemoryStorage, ...JSON.parse(data) };
       } catch (err) {
         console.error("Failed to parse local db.json, starting fresh.");
       }
    }

    // Save to disk helper
    const saveToDisk = () => {
       fs.writeFileSync(DB_FILE, JSON.stringify(inMemoryStorage, null, 2), 'utf8');
    };

    db = {
      collection: (collectionName) => {
        // Initialize collection array if it doesn't exist
        if (!inMemoryStorage[collectionName]) {
            inMemoryStorage[collectionName] = [];
            saveToDisk();
        }

        return {
          add: async (doc) => {
            inMemoryStorage[collectionName].push({ ...doc, id: String(Date.now()) });
            saveToDisk();
            return { id: String(Date.now()) };
          },
          doc: (docId) => ({
            get: async () => {
              const doc = inMemoryStorage[collectionName].find(d => d.id === docId);
              return { exists: !!doc, data: () => doc };
            },
            set: async (data) => {
              const index = inMemoryStorage[collectionName].findIndex(d => d.id === docId);
              if (index !== -1) {
                 inMemoryStorage[collectionName][index] = { ...data, id: docId };
              } else {
                 inMemoryStorage[collectionName].push({ ...data, id: docId });
              }
              saveToDisk();
            },
            update: async (data) => {
              const index = inMemoryStorage[collectionName].findIndex(d => d.id === docId);
              if (index !== -1) {
                 inMemoryStorage[collectionName][index] = { ...inMemoryStorage[collectionName][index], ...data };
                 saveToDisk();
              }
            }
          }),
          get: async () => {
            return {
              docs: inMemoryStorage[collectionName].map(d => ({
                id: d.id,
                data: () => d
              }))
            };
          }
        };
      },
      // For accessing the raw memory directly if needed
      _storage: inMemoryStorage
    };
  }
} catch (error) {
  console.error("❌ Error initializing Firebase Admin: ", error);
}

export { db };
