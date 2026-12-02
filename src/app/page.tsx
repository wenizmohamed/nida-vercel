import { BaldourMarketing } from "@/components/BaldourMarketing";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const plans = getStore().plans.filter((plan) => plan.isActive);
  return <BaldourMarketing plans={plans} />;
}
