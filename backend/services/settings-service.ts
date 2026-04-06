import { prisma } from "@/db/prisma";
import type { AiProviderName } from "@/lib/types";

export async function getOrganizationSettings(organizationId: string) {
  const organization = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      preferredAiProvider: true,
    },
  });

  return organization;
}

export async function updateOrganizationProvider(args: {
  organizationId: string;
  provider: AiProviderName;
}) {
  return prisma.organization.update({
    where: { id: args.organizationId },
    data: {
      preferredAiProvider: args.provider,
    },
  });
}
