import { Router } from 'express';

const router = Router();

// In-memory leave data
let leaveRequests = [
  {
    id: '1',
    employeeName: 'Sarah Johnson',
    role: 'Product Designer',
    days: 5,
    startDate: 'Apr 10, 2026',
    endDate: 'Apr 14, 2026',
    reason: 'Family vacation planned for spring break',
    leaveBalance: 15,
    teamWorkload: 'Medium',
    status: 'pending',
    aiProcessed: false,
    aiDecision: null,
    aiReason: null,
    aiConfidence: null,
  },
  {
    id: '2',
    employeeName: 'Michael Chen',
    role: 'Full Stack Engineer',
    days: 3,
    startDate: 'Apr 8, 2026',
    endDate: 'Apr 10, 2026',
    reason: 'Medical appointment and recovery',
    leaveBalance: 2,
    teamWorkload: 'High',
    status: 'pending',
    aiProcessed: false,
    aiDecision: null,
    aiReason: null,
    aiConfidence: null,
  },
  {
    id: '3',
    employeeName: 'Emily Rodriguez',
    role: 'Marketing Manager',
    days: 7,
    startDate: 'Apr 15, 2026',
    endDate: 'Apr 21, 2026',
    reason: 'Annual leave for travel',
    leaveBalance: 20,
    teamWorkload: 'Low',
    status: 'approved',
    aiProcessed: true,
    aiDecision: 'approved',
    aiReason: 'Balance sufficient and team workload is low during this period.',
    aiConfidence: 98,
  },
  {
    id: '4',
    employeeName: 'David Kim',
    role: 'Data Scientist',
    days: 2,
    startDate: 'Apr 5, 2026',
    endDate: 'Apr 6, 2026',
    reason: 'Personal matters',
    leaveBalance: 1,
    teamWorkload: 'High',
    status: 'rejected',
    aiProcessed: true,
    aiDecision: 'rejected',
    aiReason: 'Insufficient leave balance for requested days and critical project deadline approaching.',
    aiConfidence: 85,
  },
];

let agentLogs = [
  {
    id: 'log4',
    timestamp: '09:15 AM',
    message: 'Leave Agent → Rejected (Insufficient leave balance and high workload)',
  },
  {
    id: 'log3',
    timestamp: '09:15 AM',
    message: 'Leave Agent → Evaluated request for David Kim',
  },
  {
    id: 'log2',
    timestamp: '09:00 AM',
    message: 'Leave Agent → Approved (Balance sufficient and team workload is low)',
  },
  {
    id: 'log1',
    timestamp: '09:00 AM',
    message: 'Leave Agent → Evaluated request for Emily Rodriguez',
  },
];

// GET /api/leaves — get all leave requests + logs
router.get('/', (req, res) => {
  res.json({
    requests: leaveRequests,
    logs: agentLogs,
    summary: {
      pending: leaveRequests.filter(r => r.status === 'pending').length,
      approved: leaveRequests.filter(r => r.status === 'approved').length,
      totalDaysOff: leaveRequests.reduce((acc, r) => acc + (r.status === 'approved' ? r.days : 0), 0),
    },
  });
});

// POST /api/leaves/apply — submit a new leave request
router.post('/apply', (req, res) => {
  const { employeeName, role, days, startDate, endDate, reason, leaveBalance, teamWorkload } = req.body;

  if (!employeeName || !days || !startDate || !endDate) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const newRequest = {
    id: String(Date.now()),
    employeeName,
    role: role || 'Employee',
    days,
    startDate,
    endDate,
    reason: reason || '',
    leaveBalance: leaveBalance || 10,
    teamWorkload: teamWorkload || 'Medium',
    status: 'pending',
    aiProcessed: false,
    aiDecision: null,
    aiReason: null,
    aiConfidence: null,
  };

  leaveRequests.push(newRequest);
  res.status(201).json(newRequest);
});

// POST /api/leaves/:id/process — process leave request with AI agent
router.post('/:id/process', (req, res) => {
  const request = leaveRequests.find(r => r.id === req.params.id);

  if (!request) {
    return res.status(404).json({ error: 'Leave request not found' });
  }

  if (request.aiProcessed) {
    return res.status(400).json({ error: 'Request already processed' });
  }

  // AI agent logic
  const isApproved = request.leaveBalance >= request.days && request.teamWorkload !== 'High';
  const decision = isApproved ? 'approved' : 'rejected';
  const reason = isApproved
    ? 'Leave balance is sufficient and current team workload permits time off.'
    : request.leaveBalance < request.days
      ? 'Insufficient leave balance for requested duration.'
      : 'High team workload requires all hands on deck.';
  const confidence = Math.floor(Math.random() * 10) + 90;

  request.status = decision;
  request.aiProcessed = true;
  request.aiDecision = decision;
  request.aiReason = reason;
  request.aiConfidence = confidence;

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const newLogs = [
    {
      id: `${Date.now()}-2`,
      timestamp: timeStr,
      message: `Leave Agent → ${decision === 'approved' ? 'Approved' : 'Rejected'} (${reason})`,
    },
    {
      id: `${Date.now()}-1`,
      timestamp: timeStr,
      message: `Leave Agent → Evaluated request for ${request.employeeName}`,
    },
  ];

  agentLogs.unshift(...newLogs);

  res.json({ request, logs: newLogs });
});

// PUT /api/leaves/:id/override — human override of AI decision
router.put('/:id/override', (req, res) => {
  const { status } = req.body;
  const request = leaveRequests.find(r => r.id === req.params.id);

  if (!request) {
    return res.status(404).json({ error: 'Leave request not found' });
  }

  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be approved or rejected' });
  }

  request.status = status;

  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const log = {
    id: String(Date.now()),
    timestamp: timeStr,
    message: `Human Override → Changed status for ${request.employeeName} to ${status}`,
  };

  agentLogs.unshift(log);

  res.json({ request, log });
});

export default router;
