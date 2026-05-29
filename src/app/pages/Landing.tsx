import { useNavigate } from "react-router";
import { Button } from "../components/ui/button";
import { Sparkles, TrendingUp } from "lucide-react";

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 sm:px-6">
      <div className="max-w-3xl text-center space-y-6 sm:space-y-8">
        {/* Icon */}
        <div className="flex justify-center">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-primary/10 rounded-2xl flex items-center justify-center">
            <Sparkles className="w-7 h-7 sm:w-8 sm:h-8 text-primary" />
          </div>
        </div>

        {/* Title */}
        <div className="space-y-3 sm:space-y-4">
          <h1 className="text-3xl sm:text-4xl md:text-5xl tracking-tight">
            Autonomous HR Operating System
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            AI Agents for Hiring and Workforce Management
          </p>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center pt-2 sm:pt-4">
          <Button
            size="lg"
            onClick={() => navigate("/dashboard")}
            className="px-8 w-full sm:w-auto"
          >
            Get Started
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigate("/hiring")}
            className="px-8 w-full sm:w-auto"
          >
            View Demo
          </Button>
        </div>

        {/* Subtle decorative element */}
        <div className="pt-8 sm:pt-12 flex flex-col sm:flex-row justify-center gap-4 sm:gap-8 text-muted-foreground">
          <div className="flex items-center justify-center gap-2">
            <TrendingUp className="w-4 h-4" />
            <span className="text-sm">Automated Hiring</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm">AI-Powered Decisions</span>
          </div>
        </div>
      </div>
    </div>
  );
}
