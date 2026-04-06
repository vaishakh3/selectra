import { getRequiredSession } from "@/backend/auth/session";
import { getDashboardSnapshot } from "@/backend/services/dashboard-service";
import { DashboardScreen } from "@/components/dashboard/dashboard-screen";
import type { DashboardSnapshot } from "@/lib/view-models";

export default async function DashboardPage() {
  const session = await getRequiredSession();
  const snapshot: DashboardSnapshot = await getDashboardSnapshot(session);

  return <DashboardScreen snapshot={snapshot} />;
}
