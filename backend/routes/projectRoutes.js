import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

// GET /api/projects — list all projects
router.get('/', async (req, res) => {
  try {
    let result = [];
    try {
      const snapshot = await db.collection("projects").get();
      if (snapshot && snapshot.docs) {
        result = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }
    } catch (dbErr) {
      console.warn("⚠️ Firestore 'projects' collection error, returning empty list:", dbErr.message);
    }
    res.json({ projects: result, total: result.length });
  } catch(e) {
    res.status(500).json({ error: 'Failed' });
  }
});

// POST /api/projects — add new project
router.post('/', async (req, res) => {
  try {
    const { name, durationMonths, requiredSkills } = req.body;

    if (!name || !durationMonths) {
      return res.status(400).json({ error: 'Name and duration are required' });
    }

    const newProject = {
      name,
      durationMonths,
      requiredSkills: requiredSkills || {},
      startDate: new Date().toISOString()
    };

    const docRef = await db.collection("projects").add(newProject);
    res.status(201).json({ id: docRef.id, ...newProject });
  } catch(e) {
    res.status(500).json({ error: 'Failed' });
  }
});

// DELETE /api/projects/:id — remove project
router.delete('/:id', async (req, res) => {
  try {
     const docRef = db.collection("projects").doc(req.params.id);
     await docRef.delete();
     res.json({ message: 'Project removed' });
  } catch(e) {
     res.status(500).json({ error: 'Failed' });
  }
});

export default router;
