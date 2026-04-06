import fs from "node:fs/promises";
import path from "node:path";

import { buildResumeExtractionPrompt } from "@/ai/prompt-builders";
import { generateStructuredOutput, hasProviderCredentials, resolveProviderName } from "@/ai";
import { buildHeuristicCandidateProfile } from "@/backend/services/fallbacks";
import { prisma } from "@/db/prisma";
import {
  ACCEPTED_RESUME_MIME_TYPES,
  buildResumeStorageName,
  MAX_RESUME_SIZE_BYTES,
  RESUME_UPLOAD_DIR,
} from "@/lib/resume-storage";
import type { StructuredCandidateProfile } from "@/lib/types";

async function extractPdfText(file: File) {
  const pdfParseModule = await import("pdf-parse");
  const pdfParse = (pdfParseModule.default ?? pdfParseModule) as (
    buffer: Buffer,
  ) => Promise<{ text: string }>;
  const buffer = Buffer.from(await file.arrayBuffer());
  const result = await pdfParse(buffer);
  return result.text;
}

export async function listCandidates(organizationId: string) {
  const candidates = await prisma.candidate.findMany({
    where: { organizationId },
    orderBy: {
      createdAt: "desc",
    },
  });

  return candidates.map((candidate) => ({
    id: candidate.id,
    fullName: candidate.fullName,
    email: candidate.email,
    linkedinUrl: candidate.linkedinUrl,
    resumeFileName: candidate.resumeFileName,
    hasResume: Boolean(candidate.resumeStoragePath),
    manualSkills: candidate.manualSkills,
    structuredProfile: candidate.structuredProfile as unknown as StructuredCandidateProfile,
    createdAt: candidate.createdAt.toISOString(),
  }));
}

async function persistResumeFile(args: {
  organizationId: string;
  candidateEmail: string;
  resumeFile: File;
}) {
  if (!ACCEPTED_RESUME_MIME_TYPES.includes(args.resumeFile.type)) {
    throw new Error("Resume must be a PDF file.");
  }

  const bytes = await args.resumeFile.arrayBuffer();
  const buffer = Buffer.from(bytes);

  if (buffer.byteLength > MAX_RESUME_SIZE_BYTES) {
    throw new Error("Resume must be 5MB or smaller.");
  }

  await fs.mkdir(RESUME_UPLOAD_DIR, { recursive: true });

  const storageName = buildResumeStorageName({
    organizationId: args.organizationId,
    candidateEmail: args.candidateEmail,
    originalName: args.resumeFile.name,
  });
  const storagePath = path.join(RESUME_UPLOAD_DIR, storageName);

  await fs.writeFile(storagePath, buffer);

  return {
    storagePath,
    fileName: args.resumeFile.name || storageName,
    mimeType: args.resumeFile.type,
    sizeBytes: buffer.byteLength,
  };
}

export async function createCandidateFromIntake(args: {
  organizationId: string;
  fullName: string;
  email: string;
  linkedinUrl?: string;
  manualSkills: string[];
  resumeFile?: File | null;
}) {
  const normalizedFullName = args.fullName.trim();
  const normalizedEmail = args.email.trim().toLowerCase();
  const normalizedLinkedinUrl = args.linkedinUrl?.trim() || undefined;
  const normalizedManualSkills = Array.from(
    new Set(args.manualSkills.map((skill) => skill.trim()).filter(Boolean)),
  );

  const organization = await prisma.organization.findUniqueOrThrow({
    where: { id: args.organizationId },
    include: {
      templates: {
        include: {
          roleDefinition: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
      },
    },
  });

  const latestTemplate = organization.templates[0];
  const requiredSkills = latestTemplate?.roleDefinition.requiredSkills ?? normalizedManualSkills;
  const roleTitle = latestTemplate?.roleDefinition.title ?? "Technical role";
  const persistedResume = args.resumeFile
    ? await persistResumeFile({
        organizationId: organization.id,
        candidateEmail: normalizedEmail,
        resumeFile: args.resumeFile,
      })
    : null;
  const resumeText = args.resumeFile ? await extractPdfText(args.resumeFile) : "";

  let structuredProfile = buildHeuristicCandidateProfile({
    resumeText,
    manualSkills: normalizedManualSkills,
    requiredSkills,
    candidateName: normalizedFullName,
  });

  const providerName = resolveProviderName(organization.preferredAiProvider);
  if (resumeText && hasProviderCredentials(providerName)) {
    const prompt = buildResumeExtractionPrompt({
      roleTitle,
      requiredSkills,
      resumeText,
      manualSkills: normalizedManualSkills,
    });

    const aiProfile = await generateStructuredOutput<StructuredCandidateProfile>({
      organizationId: organization.id,
      preferredProvider: organization.preferredAiProvider,
      cacheNamespace: `resume:${args.email.toLowerCase()}`,
      prompt,
    });

    if (aiProfile) {
      structuredProfile = aiProfile;
    }
  }

  const candidate = await prisma.candidate.create({
    data: {
      organizationId: organization.id,
      fullName: normalizedFullName,
      email: normalizedEmail,
      linkedinUrl: normalizedLinkedinUrl || null,
      resumeFileName: persistedResume?.fileName ?? null,
      resumeMimeType: persistedResume?.mimeType ?? null,
      resumeSizeBytes: persistedResume?.sizeBytes ?? null,
      resumeStoragePath: persistedResume?.storagePath ?? null,
      manualSkills: normalizedManualSkills,
      resumeText,
      structuredProfile: structuredProfile as any,
    },
  });

  return {
    id: candidate.id,
    fullName: candidate.fullName,
    email: candidate.email,
    linkedinUrl: candidate.linkedinUrl,
    resumeFileName: candidate.resumeFileName,
    hasResume: Boolean(candidate.resumeStoragePath),
    manualSkills: candidate.manualSkills,
    structuredProfile,
    createdAt: candidate.createdAt.toISOString(),
  };
}

export async function getCandidateResume(args: {
  organizationId: string;
  candidateId: string;
}) {
  const candidate = await prisma.candidate.findFirstOrThrow({
    where: {
      id: args.candidateId,
      organizationId: args.organizationId,
    },
    select: {
      fullName: true,
      resumeFileName: true,
      resumeMimeType: true,
      resumeStoragePath: true,
    },
  });

  if (!candidate.resumeStoragePath) {
    throw new Error("Resume not found.");
  }

  const buffer = await fs.readFile(candidate.resumeStoragePath);

  return {
    fileName: candidate.resumeFileName ?? `${candidate.fullName}-resume.pdf`,
    mimeType: candidate.resumeMimeType ?? "application/pdf",
    buffer,
  };
}
