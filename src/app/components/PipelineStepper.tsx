import { Check } from "lucide-react";

interface Step {
  id: string;
  label: string;
  status: "completed" | "active" | "pending";
}

interface PipelineStepperProps {
  steps: Step[];
}

export default function PipelineStepper({ steps }: PipelineStepperProps) {
  return (
    <div className="flex items-center justify-between w-full">
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center flex-1">
          {/* Step Circle */}
          <div className="flex flex-col items-center">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                step.status === "completed"
                  ? "bg-accent border-accent"
                  : step.status === "active"
                  ? "bg-primary border-primary"
                  : "bg-card border-border"
              }`}
            >
              {step.status === "completed" ? (
                <Check className="w-5 h-5 text-white" />
              ) : (
                <span
                  className={`${
                    step.status === "active"
                      ? "text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {index + 1}
                </span>
              )}
            </div>
            {/* Label */}
            <span
              className={`mt-2 text-sm ${
                step.status === "pending"
                  ? "text-muted-foreground"
                  : "text-foreground"
              }`}
            >
              {step.label}
            </span>
          </div>

          {/* Connecting Line */}
          {index < steps.length - 1 && (
            <div className="flex-1 h-0.5 mx-4 -mt-6">
              <div
                className={`h-full ${
                  steps[index + 1].status === "completed" ||
                  steps[index + 1].status === "active"
                    ? "bg-primary"
                    : "bg-border"
                }`}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
