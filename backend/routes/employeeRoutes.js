import { Router } from 'express';

const router = Router();

import { db } from '../db.js';

// GET /api/employees — list all employees
router.get('/', async (req, res) => {
  try {
    const { search, status } = req.query;
    
    // Fetch from persistent DB with error-safe fallback
    let result = [];
    try {
      const snapshot = await db.collection("employees").get();
      if (snapshot && snapshot.docs) {
        result = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }
    } catch (dbErr) {
      console.warn("⚠️ Firestore 'employees' collection error, returning empty list:", dbErr.message);
    }

    if (search) {
      const q = String(search).toLowerCase();
      result = result.filter(
        e => e.name && e.name.toLowerCase().includes(q) || e.role && e.role.toLowerCase().includes(q)
      );
    }

    if (status && status !== 'all') {
      result = result.filter(e => e.status === status);
    }

    res.json({
      employees: result,
      total: result.length,
    });
  } catch(e) {
    res.status(500).json({ error: 'Failed' });
  }
});

// GET /api/employees/:id — get single employee
router.get('/:id', async (req, res) => {
  try {
     const doc = await db.collection("employees").doc(req.params.id).get();
     if (!doc.exists) return res.status(404).json({ error: 'Employee not found' });
     res.json({ id: doc.id, ...doc.data() });
  } catch(e) {
     res.status(500).json({ error: 'Failed' });
  }
});

// POST /api/employees — add new employee
router.post('/', async (req, res) => {
  try {
    const { name, role, status = 'active' } = req.body;

    if (!name || !role) {
      return res.status(400).json({ error: 'Name and role are required' });
    }

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const joinDate = `${months[now.getMonth()]} ${now.getFullYear()}`;

    const newEmployee = {
      name,
      role,
      performance: 0,
      status,
      joinDate,
    };

    const docRef = await db.collection("employees").add(newEmployee);
    res.status(201).json({ id: docRef.id, ...newEmployee });
  } catch(e) {
    res.status(500).json({ error: 'Failed' });
  }
});

// PUT /api/employees/:id — update employee
router.put('/:id', async (req, res) => {
  try {
    const docRef = db.collection("employees").doc(req.params.id);
    const doc = await docRef.get();
    if (!doc.exists) return res.status(404).json({ error: 'Employee not found' });

    await docRef.update(req.body);
    const updated = await docRef.get();
    res.json({ id: updated.id, ...updated.data() });
  } catch(e) {
    res.status(500).json({ error: 'Failed' });
  }
});

// DELETE /api/employees/:id — remove employee
router.delete('/:id', async (req, res) => {
  try {
     const docRef = db.collection("employees").doc(req.params.id);
     await docRef.delete();
     res.json({ message: 'Employee removed' });
  } catch(e) {
     res.status(500).json({ error: 'Failed' });
  }
});

export default router;
