import express from 'express';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import cors from 'cors';
import hiringRoutes from './routes/hiringRoutes.js';
import employeeRoutes from './routes/employeeRoutes.js';
import leaveRoutes from './routes/leaveRoutes.js';
import performanceRoutes from './routes/performanceRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/hiring', hiringRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/performance', performanceRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'HR OS Backend is running',
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 HR OS Backend running on http://localhost:${PORT}`);
  console.log(`📋 API endpoints:`);
  console.log(`   GET  /api/health`);
  console.log(`   GET  /api/hiring/candidates`);
  console.log(`   POST /api/hiring/screen`);
  console.log(`   POST /api/hiring/interview`);
  console.log(`   POST /api/hiring/decision`);
  console.log(`   GET  /api/employees`);
  console.log(`   POST /api/employees`);
  console.log(`   GET  /api/leaves`);
  console.log(`   POST /api/leaves/apply`);
  console.log(`   POST /api/leaves/:id/process`);
  console.log(`   PUT  /api/leaves/:id/override`);
  console.log(`   GET  /api/performance`);
  console.log(`   GET  /api/performance/:id`);
});
