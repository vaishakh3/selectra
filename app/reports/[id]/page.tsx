import { getRequiredSession } from "@/backend/auth/session";
import { getInterviewReport } from "@/backend/services/report-service";
import { ReportView } from "@/components/reports/report-view";
import type { ReportBundle } from "@/lib/view-models";

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getRequiredSession();
  const { id } = await params;
  const report: ReportBundle = await getInterviewReport(id, session);

  return <ReportView report={report} />;
}
