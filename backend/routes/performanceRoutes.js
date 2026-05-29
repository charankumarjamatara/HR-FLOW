import { Router } from 'express';

const router = Router();

// In-memory performance data
const performanceData = [
  {
    id: '1',
    name: 'Sarah Johnson',
    role: 'Product Designer',
    score: 92,
    feedback: 'Exceptional design work with strong attention to detail. Consistently delivers high-quality results.',
    strengths: ['Creative thinking', 'User-centered design', 'Team collaboration'],
    improvements: ['Time management', 'Documentation'],
    trend: 'up',
  },
  {
    id: '2',
    name: 'Michael Chen',
    role: 'Full Stack Engineer',
    score: 88,
    feedback: 'Strong technical skills and problem-solving abilities. Great team player.',
    strengths: ['Technical expertise', 'Code quality', 'Mentoring'],
    improvements: ['Communication', 'Project planning'],
    trend: 'stable',
  },
  {
    id: '3',
    name: 'David Kim',
    role: 'Data Scientist',
    score: 95,
    feedback: 'Outstanding analytical skills and innovative approach to complex problems.',
    strengths: ['Data analysis', 'Machine learning', 'Research'],
    improvements: ['Presentation skills'],
    trend: 'up',
  },
];

const chartData = [
  { name: 'Sarah J.', score: 92 },
  { name: 'Michael C.', score: 88 },
  { name: 'Emily R.', score: 85 },
  { name: 'David K.', score: 95 },
  { name: 'Lisa A.', score: 82 },
  { name: 'James W.', score: 90 },
];

// GET /api/performance — get all performance data
router.get('/', (req, res) => {
  const avgScore = Math.round(
    chartData.reduce((sum, d) => sum + d.score, 0) / chartData.length
  );

  res.json({
    reviews: performanceData,
    chartData,
    summary: {
      averageScore: avgScore,
      totalReviews: performanceData.length,
      improving: performanceData.filter(p => p.trend === 'up').length,
      needsAttention: performanceData.filter(p => p.trend === 'down').length,
    },
  });
});

// GET /api/performance/:id — get single employee performance
router.get('/:id', (req, res) => {
  const employee = performanceData.find(p => p.id === req.params.id);
  if (!employee) {
    return res.status(404).json({ error: 'Performance data not found' });
  }
  res.json(employee);
});

export default router;
