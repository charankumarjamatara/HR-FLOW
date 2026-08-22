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
import { Button } from "../components/ui/button";
import { Loader2, Trash2 } from "lucide-react";
import { Input } from "../components/ui/input";

interface Project {
  id: string;
  name: string;
  durationMonths: number;
  requiredSkills: Record<string, number>;
  startDate: string;
}

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDuration, setNewDuration] = useState("");
  const [newSkills, setNewSkills] = useState("");
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchProjects = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/projects`);
      if (res.ok) {
        const json = await res.json();
        setProjects(json.projects || []);
      }
    } catch (err) {
      console.error("Failed to fetch projects:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleAddProject = async () => {
    if (!newName || !newDuration) {
      alert("Name and duration are required.");
      return;
    }

    // Parse skills format: "React:3, Python:2"
    const skillObj: Record<string, number> = {};
    if (newSkills) {
       const pairs = newSkills.split(",");
       pairs.forEach(pair => {
          const [skill, count] = pair.split(":");
          if (skill && count) {
             skillObj[skill.trim()] = parseInt(count.trim()) || 1;
          } else if (skill) {
             skillObj[skill.trim()] = 1;
          }
       });
    }

    setAdding(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
           name: newName, 
           durationMonths: parseInt(newDuration) || 1, 
           requiredSkills: skillObj 
        })
      });
      if (res.ok) {
        setNewName("");
        setNewDuration("");
        setNewSkills("");
        setShowAddForm(false);
        fetchProjects();
      }
    } catch (err) {
      alert("Error adding project!");
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/projects/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        fetchProjects();
      }
    } catch(e) {
       console.error("Delete failed", e);
    }
  }

  return (
    <Layout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1>Project Management</h1>
            <p className="text-muted-foreground mt-1 flex items-center gap-2">
              Track upcoming projects and skill requirements
            </p>
          </div>
          <Button onClick={() => setShowAddForm(!showAddForm)} className="w-full sm:w-auto">
            {showAddForm ? "Cancel Adding" : "Add Project"}
          </Button>
        </div>

        {/* Add Project Form */}
        {showAddForm && (
          <Card className="p-4 sm:p-6 shadow-sm border-blue-100 bg-blue-50/20">
             <h3 className="mb-4">Create New Project</h3>
             <div className="flex flex-col gap-4">
               <div className="flex flex-col sm:flex-row gap-4">
                 <Input placeholder="Project Name (e.g. AI Integration)" value={newName} onChange={e => setNewName(e.target.value)} disabled={adding}/>
                 <Input type="number" placeholder="Duration in Months (e.g. 6)" value={newDuration} onChange={e => setNewDuration(e.target.value)} disabled={adding}/>
               </div>
               <div className="flex flex-col sm:flex-row gap-4 items-center">
                 <Input placeholder="Required Skills (e.g. React:3, Python:2)" value={newSkills} onChange={e => setNewSkills(e.target.value)} disabled={adding}/>
                 <Button onClick={handleAddProject} disabled={adding} className="whitespace-nowrap">
                    {adding ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Save Project"}
                 </Button>
               </div>
               <p className="text-xs text-muted-foreground ml-1">Format skills as "Skill:Count", comma separated. Example: `Cloud:5, React:2`</p>
             </div>
          </Card>
        )}

        {/* Table View */}
        <Card className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project Name</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Required Skills</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                 <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                       <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                    </TableCell>
                 </TableRow>
              ) : projects.length === 0 ? (
                 <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No projects found.</TableCell>
                 </TableRow>
              ) : (
                projects.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell className="font-medium">{project.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                       {new Date(project.startDate).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{project.durationMonths} Months</TableCell>
                    <TableCell>
                       <div className="flex flex-wrap gap-1">
                          {Object.entries(project.requiredSkills || {}).map(([skill, count]) => (
                             <Badge key={skill} variant="secondary" className="text-xs">
                                {skill} ({count})
                             </Badge>
                          ))}
                       </div>
                    </TableCell>
                    <TableCell>
                       <Button variant="ghost" size="icon" onClick={() => handleDelete(project.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                          <Trash2 className="w-4 h-4" />
                       </Button>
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
