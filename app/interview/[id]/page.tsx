import { getRequiredSession } from "@/backend/auth/session";
import { getInterviewBundle } from "@/backend/services/interview-service";
import { InterviewWorkspace } from "@/components/interview/interview-workspace";
import type { InterviewBundle } from "@/lib/view-models";

export default async function InterviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getRequiredSession();
  const { id } = await params;
  const interview: InterviewBundle = await getInterviewBundle(id, session);

  return <InterviewWorkspace interview={interview} />;
}
