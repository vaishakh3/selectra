import { DifficultyLevel } from "@prisma/client";
import bcrypt from "bcryptjs";

import { signAuthToken } from "@/backend/auth/token";
import { toPrismaExperienceLevel } from "@/backend/services/helpers";
import type { OnboardingInput } from "@/backend/validators/onboarding";
import { prisma } from "@/db/prisma";
import { slugify } from "@/lib/utils";

async function ensureUniqueOrganizationSlug(baseSlug: string) {
  let candidate = baseSlug;
  let counter = 1;

  while (await prisma.organization.findUnique({ where: { slug: candidate } })) {
    counter += 1;
    candidate = `${baseSlug}-${counter}`;
  }

  return candidate;
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });

  if (!user) {
    throw new Error("We couldn't find an account for that email.");
  }

  const isValid = await bcrypt.compare(input.password, user.passwordHash);

  if (!isValid) {
    throw new Error("Password is incorrect.");
  }

  const token = signAuthToken({
    sub: user.id,
    organizationId: user.organizationId,
    role: user.role,
    candidateId: user.candidateId,
    name: user.name,
    email: user.email,
  });

  return { token, user };
}

export async function onboardOrganization(input: OnboardingInput) {
  const passwordHash = await bcrypt.hash(input.adminPassword, 10);
  const slug = await ensureUniqueOrganizationSlug(slugify(input.companyName));

  const result = await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: {
        name: input.companyName,
        slug,
        hiringScale: input.hiringScale,
      },
    });

    const roleDefinition = await tx.roleDefinition.create({
      data: {
        organizationId: organization.id,
        title: input.roleTitle,
        overview: input.roleOverview,
        experienceLevel: toPrismaExperienceLevel(input.experienceLevel),
        requiredSkills: input.requiredSkills,
      },
    });

    const template = await tx.interviewTemplate.create({
      data: {
        organizationId: organization.id,
        roleDefinitionId: roleDefinition.id,
        name: input.templateName,
        overview: `${input.roleTitle} interview loop for ${input.companyName}`,
        difficulty:
          input.difficulty === "easy"
            ? DifficultyLevel.EASY
            : input.difficulty === "hard"
              ? DifficultyLevel.HARD
              : DifficultyLevel.MEDIUM,
        roundConfigs: input.roundConfigs as any,
        evaluationPreferences: input.evaluationPreferences as any,
      },
    });

    const user = await tx.user.create({
      data: {
        organizationId: organization.id,
        name: input.adminName,
        email: input.adminEmail.toLowerCase(),
        passwordHash,
        role: "ADMIN",
        title: "Hiring Admin",
      },
    });

    return { organization, roleDefinition, template, user };
  });

  const token = signAuthToken({
    sub: result.user.id,
    organizationId: result.organization.id,
    role: result.user.role,
    candidateId: result.user.candidateId,
    name: result.user.name,
    email: result.user.email,
  });

  return { token, ...result };
}
