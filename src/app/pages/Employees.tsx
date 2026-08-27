import { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { Card } from "../components/ui/card";
import { API_BASE_URL } from "../config";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import { Progress } from "../components/ui/progress";
import { Button } from "../components/ui/button";
import { Search, Loader2 } from "lucide-react";
import { Input } from "../components/ui/input";

interface Employee {
  id: string;
  name: string;
  role: string;
  skills?: string[];
  performance: number;
  status: "active" | "on-leave" | "remote";
  joinDate: string;
}

const getStatusBadge = (status: string) => {
  const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string; className?: string }> = {
    active: { variant: "default", label: "Active", className: "bg-accent" },
    "on-leave": { variant: "secondary", label: "On Leave" },
    remote: { variant: "default", label: "Remote", className: "bg-primary" },
  };

  const badge = config[status] || { variant: "default", label: status };
  return (
    <Badge variant={badge.variant} className={badge.className}>
      {badge.label}
    </Badge>
  );
};

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newSkills, setNewSkills] = useState("");
  const [adding, setAdding] = useState(false);

  const fetchData = async () => {
    try {
      // Pass the SearchQuery natively back to API for backend searching
      const res = await fetch(`${API_BASE_URL}/api/employees?search=${encodeURIComponent(searchQuery)}`);
      if (res.ok) {
        const json = await res.json();
        setEmployees(json.employees || []);
      }
    } catch (err) {
      console.error("Failed to fetch employees:", err);
    }
  };

  useEffect(() => {
    fetchData();
    // Live data polling specifically requested
    const intv = setInterval(fetchData, 60000);
    return () => clearInterval(intv);
  }, [searchQuery]); // Re-bind effect when search query changes so the interval respects the current filter

  const handleAddEmployee = async () => {
    if (!newName || !newRole) {
      alert("Name and Role are necessary.");
      return;
    }
    setAdding(true);
    try {
      const skillsArray = newSkills.split(",").map(s => s.trim()).filter(s => s !== "");
      const res = await fetch(`${API_BASE_URL}/api/employees`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, role: newRole, skills: skillsArray, status: "active" })
      });
      if (res.ok) {
        setNewName("");
        setNewRole("");
        setNewSkills("");
        setShowAddForm(false);
        fetchData(); // instantly force refresh
      }
    } catch (err) {
      alert("Error adding employee!");
    } finally {
      setAdding(false);
    }
  };

  return (
    <Layout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1>Employees</h1>
            <p className="text-muted-foreground mt-1 flex items-center gap-2">
              Manage your workforce
            </p>
          </div>
          <Button onClick={() => setShowAddForm(!showAddForm)} className="w-full sm:w-auto">
            {showAddForm ? "Cancel Adding" : "Add Employee"}
          </Button>
        </div>

        {/* Add Employee Form Inject */}
        {showAddForm && (
          <Card className="p-4 sm:p-6 shadow-sm border-blue-100 bg-blue-50/20">
             <h3 className="mb-4">Register New Employee Profile</h3>
             <div className="flex flex-col gap-4">
               <div className="flex flex-col sm:flex-row gap-4">
                 <Input placeholder="Full Name (e.g. John Doe)" value={newName} onChange={e => setNewName(e.target.value)} disabled={adding}/>
                 <Input placeholder="Designated Role (e.g. UX Engineer)" value={newRole} onChange={e => setNewRole(e.target.value)} disabled={adding}/>
               </div>
               <div className="flex flex-col sm:flex-row gap-4 items-center">
                 <Input placeholder="Skills (comma-separated, e.g. React, Python)" value={newSkills} onChange={e => setNewSkills(e.target.value)} disabled={adding}/>
                 <Button onClick={handleAddEmployee} disabled={adding} className="whitespace-nowrap">
                    {adding ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Save Profile"}
                 </Button>
               </div>
             </div>
          </Card>
        )}

        {/* Search */}
        <div className="flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search employees dynamically..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="block md:hidden space-y-3">
          {employees.map((employee) => (
            <Card key={employee.id} className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-medium">{employee.name}</p>
                  <p className="text-sm text-muted-foreground">{employee.role}</p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Performance</span>
                  <span>{employee.performance}%</span>
                </div>
                <Progress value={employee.performance} />
                <div className="flex items-center justify-between text-sm pt-1">
                  <span className="text-muted-foreground">Joined</span>
                  <span>{employee.joinDate}</span>
                </div>
              </div>
            </Card>
          ))}
          {employees.length === 0 && <p className="text-sm text-muted-foreground">No employees found.</p>}
        </div>

        {/* Desktop Table View */}
        <Card className="hidden md:block overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role & Skills</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Join Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.length === 0 ? (
                 <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No matching employees.</TableCell>
                 </TableRow>
              ) : (
                employees.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell>{employee.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      <div className="flex flex-col gap-1">
                        <span>{employee.role}</span>
                        {employee.skills && employee.skills.length > 0 && (
                           <div className="flex flex-wrap gap-1 mt-1">
                             {employee.skills.map(s => (
                               <Badge key={s} variant="outline" className="text-xs bg-muted/50">{s}</Badge>
                             ))}
                           </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3 min-w-[180px]">
                        <Progress value={employee.performance} className="flex-1" />
                        <span className="text-sm">{employee.performance}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {employee.joinDate}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </Layout>
  );
}
