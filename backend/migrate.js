import './env.js';
import fs from 'fs';
import { db } from './db.js';

const rawData = fs.readFileSync('./db.json', 'utf8');
const data = JSON.parse(rawData);

async function migrate() {
    console.log("🚀 Migrating local db.json to Firebase...");
    for (const [collectionName, records] of Object.entries(data)) {
        console.log(`Migrating ${records.length} records to collection '${collectionName}'...`);
        
        // Skip if not an array (some keys might be different)
        if (!Array.isArray(records)) continue;

        for (const record of records) {
             const id = record.id;
             if (!id) {
                 await db.collection(collectionName).add(record);
                 continue;
             }
             await db.collection(collectionName).doc(id).set(record);
        }
        console.log(`✅ Collection '${collectionName}' complete.`);
    }
    console.log("🎉 Migration finished successfully!");
    process.exit(0);
}

migrate().catch(err => {
    console.error("Migration failed:", err);
    process.exit(1);
});
