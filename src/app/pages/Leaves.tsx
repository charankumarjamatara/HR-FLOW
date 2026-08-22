import { useState } from "react";
import Layout from "../components/Layout";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Check, X, ChevronDown, ChevronUp, Bot, Sparkles, Loader2, Activity } from "lucide-react";

interface LeaveRequest {
  id: string;
  employeeName: string;
  role: string;
  days: number;
  startDate: string;
  endDate: string;
  reason: string;
  leaveBalance: number;
  teamWorkload: "Low" | "Medium" | "High";
  status: "pending" | "approved" | "rejected";
  aiProcessed?: boolean;
  aiDecision?: "approved" | "rejected";
  aiReason?: string;
  aiConfidence?: number;
}

interface AgentLog {
  id: string;
  timestamp: string;
  message: string;
}

const initialRequests: LeaveRequest[] = [
  {
    id: "1",
    employeeName: "Sarah Johnson",
    role: "Product Designer",
    days: 5,
    startDate: "Apr 10, 2026",
    endDate: "Apr 14, 2026",
    reason: "Family vacation planned for spring break",
    leaveBalance: 15,
    teamWorkload: "Medium",
    status: "pending",
  },
  {
    id: "2",
    employeeName: "Michael Chen",
    role: "Full Stack Engineer",
    days: 3,
    startDate: "Apr 8, 2026",
    endDate: "Apr 10, 2026",
    reason: "Medical appointment and recovery",
    leaveBalance: 2,
    teamWorkload: "High",
    status: "pending",
  },
  {
    id: "3",
    employeeName: "Emily Rodriguez",
    role: "Marketing Manager",
    days: 7,
    startDate: "Apr 15, 2026",
    endDate: "Apr 21, 2026",
    reason: "Annual leave for travel",
    leaveBalance: 20,
    teamWorkload: "Low",
    status: "approved",
    aiProcessed: true,
    aiDecision: "approved",
    aiReason: "Balance sufficient and team workload is low during this period.",
    aiConfidence: 98,
  },
  {
    id: "4",
    employeeName: "David Kim",
    role: "Data Scientist",
    days: 2,
    startDate: "Apr 5, 2026",
    endDate: "Apr 6, 2026",
    reason: "Personal matters",
    leaveBalance: 1,
    teamWorkload: "High",
    status: "rejected",
    aiProcessed: true,
    aiDecision: "rejected",
    aiReason: "Insufficient leave balance for requested days and critical project deadline approaching.",
    aiConfidence: 85,
  },
];

const initialLogs: AgentLog[] = [
  {
    id: "log4",
    timestamp: "09:15 AM",
    message: "Leave Agent → Rejected (Insufficient leave balance and high workload)",
  },
  {
    id: "log3",
    timestamp: "09:15 AM",
    message: "Leave Agent → Evaluated request for David Kim",
  },
  {
    id: "log2",
    timestamp: "09:00 AM",
    message: "Leave Agent → Approved (Balance sufficient and team workload is low)",
  },
  {
    id: "log1",
    timestamp: "09:00 AM",
    message: "Leave Agent → Evaluated request for Emily Rodriguez",
  },
];

export default function Leaves() {
  const [requests, setRequests] = useState<LeaveRequest[]>(initialRequests);
  const [logs, setLogs] = useState<AgentLog[]>(initialLogs);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const processedCount = requests.filter(r => r.aiProcessed).length;

  const processWithAI = (request: LeaveRequest) => {
    setProcessingId(request.id);
    
    setTimeout(() => {
      const isApproved = request.leaveBalance >= request.days && request.teamWorkload !== "High";
      const decision = isApproved ? "approved" : "rejected";
      const reason = isApproved 
        ? "Leave balance is sufficient and current team workload permits time off." 
        : (request.leaveBalance < request.days 
            ? "Insufficient leave balance for requested duration." 
            : "High team workload requires all hands on deck.");
      const confidence = Math.floor(Math.random() * 10) + 90;
      
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const newLog1: AgentLog = {
        id: Date.now().toString() + "-1",
        timestamp: timeStr,
        message: `Leave Agent → Evaluated request for ${request.employeeName}`,
      };
      const newLog2: AgentLog = {
        id: Date.now().toString() + "-2",
        timestamp: timeStr,
        message: `Leave Agent → ${decision === "approved" ? "Approved" : "Rejected"} (${reason})`,
      };

      setLogs(prev => [newLog2, newLog1, ...prev]);

      setRequests(prev => prev.map(req => 
        req.id === request.id 
          ? {
              ...req,
              status: decision,
              aiProcessed: true,
              aiDecision: decision,
              aiReason: reason,
              aiConfidence: confidence
            }
          : req
      ));
      
      setProcessingId(null);
    }, 1500);
  };

  const overrideDecision = (id: string, newStatus: "approved" | "rejected") => {
    const request = requests.find(r => r.id === id);
    if (!request) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const log: AgentLog = {
      id: Date.now().toString(),
      timestamp: timeStr,
      message: `Human Override → Changed status for ${request.employeeName} to ${newStatus}`,
    };

    setLogs(prev => [log, ...prev]);
    setRequests(prev => prev.map(req => 
      req.id === id ? { ...req, status: newStatus } : req
    ));
  };

  const getStatusBadge = (status: LeaveRequest["status"], aiProcessed?: boolean) => {
    const config = {
      pending: { variant: "secondary" as const, label: "Pending", className: "" },
      approved: { variant: "default" as const, label: "Approved", className: "bg-green-600 hover:bg-green-700" },
      rejected: { variant: "destructive" as const, label: "Rejected", className: "" },
    };

    const { variant, label, className } = config[status];
    return (
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <Badge variant={variant} className={className}>
          {label}
        </Badge>
        {aiProcessed && (
          <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20 gap-1 font-medium">
            🤖 AI Processed
          </Badge>
        )}
      </div>
    );
  };

  return (
    <Layout>
      <div className="p-4 md:p-8 max-w-7xl mx-auto">
        {/* Header & Agent Status */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div>
            <h1>Leave Management</h1>
            <p className="text-muted-foreground mt-1">
              Review and manage employee leave requests
            </p>
          </div>
          <div className="flex items-center gap-4 bg-card border border-border rounded-xl p-3 pr-5 shadow-sm">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <p className="text-sm font-medium truncate">Leave Management Agent</p>
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-[10px] h-5 px-1.5 uppercase font-bold tracking-wider shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1 animate-pulse" />
                  Active
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {processedCount} requests processed today
              </p>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <Card className="p-4 sm:p-6 border-border/50 shadow-sm">
            <p className="text-sm text-muted-foreground mb-2">Pending Requests</p>
            <p className="text-2xl sm:text-3xl font-semibold">{requests.filter(r => r.status === "pending").length}</p>
          </Card>
          <Card className="p-4 sm:p-6 border-border/50 shadow-sm">
            <p className="text-sm text-muted-foreground mb-2">Approved This Month</p>
            <p className="text-2xl sm:text-3xl font-semibold">{requests.filter(r => r.status === "approved").length}</p>
          </Card>
          <Card className="p-4 sm:p-6 border-border/50 shadow-sm">
            <p className="text-sm text-muted-foreground mb-2">Total Days Off</p>
            <p className="text-2xl sm:text-3xl font-semibold">{requests.reduce((acc, r) => acc + (r.status === 'approved' ? r.days : 0), 0)}</p>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Left: Leave Requests */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-semibold text-lg mb-4">Recent Requests</h3>
            {requests.map((request) => (
              <Card key={request.id} className="p-4 sm:p-6 border-border/50 shadow-sm">
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-2">
                        <h4 className="text-base sm:text-lg font-semibold">{request.employeeName}</h4>
                        {getStatusBadge(request.status, request.aiProcessed)}
                      </div>
                      <p className="text-sm text-muted-foreground">{request.role}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 sm:gap-6 text-sm bg-muted/20 p-3 rounded-lg border border-border/30">
                    <div>
                      <span className="text-muted-foreground">Duration: </span>
                      <span className="font-medium">{request.days} days</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">From: </span>
                      <span className="font-medium">{request.startDate}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">To: </span>
                      <span className="font-medium">{request.endDate}</span>
                    </div>
                  </div>

                  {/* Basic Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-border/50 text-sm">
                    <div>
                      <span className="text-muted-foreground block mb-1">Leave Balance</span>
                      <span className="font-medium">{request.leaveBalance} days remaining</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block mb-1">Team Workload</span>
                      <Badge variant="secondary" className={
                        request.teamWorkload === 'Low' ? 'bg-green-100 text-green-700 hover:bg-green-100' :
                        request.teamWorkload === 'High' ? 'bg-red-100 text-red-700 hover:bg-red-100' :
                        'bg-yellow-100 text-yellow-700 hover:bg-yellow-100'
                      }>{request.teamWorkload}</Badge>
                    </div>
                  </div>

                  <div className="mt-4">
                    {/* Expandable Reason */}
                    <button
                      onClick={() => setExpandedId(expandedId === request.id ? null : request.id)}
                      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
                    >
                      {expandedId === request.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      View request details
                    </button>
                    {expandedId === request.id && (
                      <div className="text-sm text-muted-foreground pl-4 sm:pl-6 mb-4 border-l-2 border-border ml-2">
                        {request.reason}
                      </div>
                    )}

                    {/* AI Agent Section */}
                    <div className="mt-4 pt-4 border-t border-border/50">
                      {!request.aiProcessed ? (
                        <Button 
                          onClick={() => processWithAI(request)} 
                          disabled={processingId === request.id}
                          className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground gap-2 transition-all"
                        >
                          {processingId === request.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Sparkles className="w-4 h-4" />
                          )}
                          {processingId === request.id ? "Analyzing Request..." : "Process with AI Agent"}
                        </Button>
                      ) : (
                        <div className="bg-muted/30 rounded-lg border border-border/50 overflow-hidden">
                          <div className="bg-muted/50 px-3 sm:px-4 py-2 border-b border-border/50 flex items-center justify-between gap-2">
                            <h5 className="font-medium text-sm flex items-center gap-1.5 text-foreground">
                              <Bot className="w-4 h-4 text-primary shrink-0" />
                              AI Decision
                            </h5>
                            <span className="text-xs text-muted-foreground hidden sm:block">Processed by Leave Management Agent</span>
                          </div>
                          <div className="p-3 sm:p-4 space-y-3 text-sm">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-muted-foreground min-w-[80px]">Decision:</span>
                              <Badge className={
                                request.aiDecision === 'approved' 
                                  ? 'bg-green-100 text-green-800 hover:bg-green-100' 
                                  : 'bg-red-100 text-red-800 hover:bg-red-100'
                              }>
                                {request.aiDecision === 'approved' ? 'Approved' : 'Rejected'}
                              </Badge>
                              <span className="text-xs text-muted-foreground sm:ml-auto">
                                Confidence: {request.aiConfidence}%
                              </span>
                            </div>
                            <div className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-2">
                              <span className="text-muted-foreground min-w-[80px]">Reason:</span>
                              <span className="text-foreground flex-1">{request.aiReason}</span>
                            </div>
                            
                            <div className="mt-4 pt-3 border-t border-border/50 flex flex-wrap items-center gap-2">
                              <span className="text-xs text-muted-foreground mr-1">Override Decision:</span>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => overrideDecision(request.id, 'approved')} 
                                className="h-7 text-xs"
                                disabled={request.status === 'approved'}
                              >
                                <Check className="w-3 h-3 mr-1" /> Approve
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => overrideDecision(request.id, 'rejected')} 
                                className="h-7 text-xs"
                                disabled={request.status === 'rejected'}
                              >
                                <X className="w-3 h-3 mr-1" /> Reject
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Right: Agent Logs Sidebar */}
          <div className="space-y-6">
            <Card className="flex flex-col h-[400px] lg:h-[600px] border-border/50 shadow-sm overflow-hidden lg:sticky lg:top-8">
              <div className="bg-muted/30 px-4 py-3 border-b border-border/50 flex items-center justify-between">
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  Agent Activity
                </h3>
                <Badge variant="secondary" className="text-xs font-normal">Live</Badge>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-xs">
                {logs.map((log) => (
                  <div key={log.id} className="flex gap-3 text-muted-foreground animate-in fade-in slide-in-from-top-2">
                    <span className="shrink-0 text-muted-foreground/50">{log.timestamp}</span>
                    <span className={log.message.includes("Approved") ? "text-green-600" : log.message.includes("Rejected") ? "text-red-600" : log.message.includes("Override") ? "text-orange-600" : "text-foreground"}>
                      {log.message}
                    </span>
                  </div>
                ))}
                {logs.length === 0 && (
                  <div className="text-center text-muted-foreground mt-10">
                    No activity yet today
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
