import { Crown } from "lucide-react";
import type { ReactNode } from "react";

export type PlanInfo = { label: string; icon: ReactNode };

/** Label + crown icon for a subscription plan type ("free" | "pro" | "pro_plus"). */
export function getPlan(planType: string): PlanInfo {
  switch (planType) {
    case "pro":
      return {
        label: "Pro",
        icon: (
          <Crown className="size-3 shrink-0 fill-amber-500 text-amber-500" />
        ),
      };
    case "pro_plus":
      return {
        label: "Pro+",
        icon: <Crown className="size-3 shrink-0 fill-blue-500 text-blue-500" />,
      };
    default:
      return { label: "Free", icon: null };
  }
}
