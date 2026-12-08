import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { cleanMetadata } from "./sanitize";

/** Data baris audit log. Kunci sensitif (password, token, jawaban, dsb.) otomatis dibuang dari metadata. */
export function auditData(
  actorId: string | null,
  action: string,
  entity: string,
  entityId?: string | null,
  metadata?: Record<string, unknown>,
): Prisma.AuditLogUncheckedCreateInput {
  return {
    actorId,
    action,
    entity,
    entityId: entityId ?? null,
    metadata: cleanMetadata(metadata) as Prisma.InputJsonValue | undefined,
  };
}

export const audit = (...args: Parameters<typeof auditData>) => prisma.auditLog.create({ data: auditData(...args) });
