import { createHashRouter } from "react-router";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import Hiring from "./pages/Hiring";
import Employees from "./pages/Employees";
import Leaves from "./pages/Leaves";
import Performance from "./pages/Performance";
import ExamPage from "./pages/ExamPage";
import SkillForecast from "./pages/SkillForecast";
import Projects from "./pages/Projects";

export const router = createHashRouter([
  {
    path: "/exam/:candidateId",
    Component: ExamPage,
  },
  {
    path: "/",
    Component: Landing,
  },
  {
    path: "/dashboard",
    Component: Dashboard,
  },
  {
    path: "/hiring",
    Component: Hiring,
  },
  {
    path: "/employees",
    Component: Employees,
  },
  {
    path: "/leaves",
    Component: Leaves,
  },
  {
    path: "/performance",
    Component: Performance,
  },
  {
    path: "/forecast",
    Component: SkillForecast,
  },
  {
    path: "/projects",
    Component: Projects,
  },
]);
