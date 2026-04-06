import { DifficultyLevel } from "@prisma/client";

import { toPrismaExperienceLevel } from "@/backend/services/helpers";
import { prisma } from "@/db/prisma";
import type { EvaluationPreferences, InterviewRoundConfig } from "@/lib/types";

export async function listTemplates(organizationId: string) {
  const templates = await prisma.interviewTemplate.findMany({
    where: { organizationId },
    include: {
      roleDefinition: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return templates.map((template) => ({
    id: template.id,
    name: template.name,
    overview: template.overview,
    difficulty: template.difficulty,
    createdAt: template.createdAt.toISOString(),
    role: {
      id: template.roleDefinition.id,
      title: template.roleDefinition.title,
      experienceLevel: template.roleDefinition.experienceLevel,
      requiredSkills: template.roleDefinition.requiredSkills,
    },
    roundConfigs: template.roundConfigs as unknown as InterviewRoundConfig[],
    evaluationPreferences:
      template.evaluationPreferences as unknown as EvaluationPreferences,
  }));
}

export async function createTemplate(args: {
  organizationId: string;
  templateName: string;
  roleTitle: string;
  roleOverview: string;
  experienceLevel: string;
  requiredSkills: string[];
  difficulty: string;
  roundConfigs: InterviewRoundConfig[];
  evaluationPreferences: EvaluationPreferences;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const roleDefinition = await tx.roleDefinition.create({
      data: {
        organizationId: args.organizationId,
        title: args.roleTitle,
        overview: args.roleOverview,
        experienceLevel: toPrismaExperienceLevel(args.experienceLevel),
        requiredSkills: args.requiredSkills,
      },
    });

    const template = await tx.interviewTemplate.create({
      data: {
        organizationId: args.organizationId,
        roleDefinitionId: roleDefinition.id,
        name: args.templateName,
        overview: `${args.roleTitle} interview template`,
        difficulty:
          args.difficulty === "easy"
            ? DifficultyLevel.EASY
            : args.difficulty === "hard"
              ? DifficultyLevel.HARD
              : DifficultyLevel.MEDIUM,
        roundConfigs: args.roundConfigs as any,
        evaluationPreferences: args.evaluationPreferences as any,
      },
      include: {
        roleDefinition: true,
      },
    });

    return template;
  });

  return {
    id: result.id,
    name: result.name,
    difficulty: result.difficulty,
    role: {
      title: result.roleDefinition.title,
      requiredSkills: result.roleDefinition.requiredSkills,
    },
    roundConfigs: result.roundConfigs as unknown as InterviewRoundConfig[],
    evaluationPreferences:
      result.evaluationPreferences as unknown as EvaluationPreferences,
  };
}
