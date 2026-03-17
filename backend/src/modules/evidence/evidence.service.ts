import type { Prisma, PrismaClient } from "@prisma/client";
import { MalwareScanStatus } from "@prisma/client";
import { StatusCodes } from "http-status-codes";

import { env } from "../../config/env";
import { AppError } from "../../utils/appError";
import { getPagination } from "../../utils/pagination";
import { createStorageAdapter, type StorageAdapter } from "./evidence.storage";
import { NoopMalwareScanner, type MalwareScanner } from "./evidence.scanner";
import {
  calculateChecksum,
  type EvidenceMetadataDto,
  type EvidenceQueryDto,
  isPreviewableMimeType
} from "./evidence.validation";

type ServiceContext = {
  actorUserId: string;
  actorPermissionKeys: string[];
  actorBranchIds: string[];
  hasAllBranchAccess: boolean;
};

export class EvidenceService {
  private readonly storageAdapter: StorageAdapter;
  private readonly malwareScanner: MalwareScanner;

  constructor(
    private readonly prisma: PrismaClient,
    storageAdapter: StorageAdapter = createStorageAdapter(),
    malwareScanner: MalwareScanner = new NoopMalwareScanner()
  ) {
    this.storageAdapter = storageAdapter;
    this.malwareScanner = malwareScanner;
  }

  async list(query: EvidenceQueryDto, context: ServiceContext) {
    const pagination = getPagination(query);
    const where: Prisma.EvidenceDocumentWhereInput = {
      deletedAt: null,
      ...(query.search
        ? {
            OR: [
              { documentNo: { contains: query.search, mode: "insensitive" } },
              { originalFileName: { contains: query.search, mode: "insensitive" } },
              { tags: { has: query.search } }
            ]
          }
        : {}),
      ...(query.documentType ? { documentType: query.documentType } : {}),
      ...(query.internalAuditExecutionId ? { internalAuditExecutionId: query.internalAuditExecutionId } : {}),
      ...(query.edpAuditExecutionId ? { edpAuditExecutionId: query.edpAuditExecutionId } : {}),
      ...(query.observationId ? { observationId: query.observationId } : {}),
      ...(query.capaId ? { capaId: query.capaId } : {}),
      ...this.buildBranchWhere(context, query.branchId)
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.evidenceDocument.findMany({
        where,
        include: this.documentInclude(),
        orderBy: { uploadedAt: "desc" },
        skip: pagination.skip,
        take: pagination.take
      }),
      this.prisma.evidenceDocument.count({ where })
    ]);

    return {
      items,
      pagination: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        total,
        totalPages: Math.ceil(total / pagination.pageSize)
      }
    };
  }

  async getById(documentId: string, context: ServiceContext) {
    const document = await this.prisma.evidenceDocument.findUnique({
      where: { id: documentId },
      include: this.documentInclude()
    });

    if (!document || document.deletedAt) {
      throw new AppError("Evidence document not found", StatusCodes.NOT_FOUND, "EVIDENCE_NOT_FOUND");
    }

    this.assertBranchAccess(context, document.branchId);
    return document;
  }

  async create(file: Express.Multer.File, metadata: EvidenceMetadataDto, context: ServiceContext) {
    await this.assertLinkedEntities(metadata, context);

    const stored = await this.storageAdapter.save(file);
    const checksum = calculateChecksum(file.buffer);
    const scan = await this.malwareScanner.scan(file);
    const documentNo = await this.generateDocumentNo();

    return this.prisma.evidenceDocument.create({
      data: {
        documentNo,
        originalFileName: file.originalname,
        storedFileName: stored.storedFileName,
        fileExtension: file.originalname.includes(".") ? file.originalname.split(".").pop() ?? null : null,
        mimeType: file.mimetype,
        fileSizeBytes: file.size,
        checksumSha256: checksum,
        storageDriver: stored.storageDriver,
        storagePath: stored.storagePath,
        documentType: metadata.documentType,
        tags: metadata.tags,
        retentionUntil: metadata.retentionUntil ?? addDays(new Date(), env.FILE_RETENTION_DAYS_DEFAULT),
        metadataJson: metadata.metadataJson ?? undefined,
        previewSupported: isPreviewableMimeType(file.mimetype),
        malwareScanStatus: scan.status ?? MalwareScanStatus.PENDING,
        malwareScanReference: scan.reference ?? null,
        branchId: metadata.branchId,
        internalAuditExecutionId: metadata.internalAuditExecutionId ?? null,
        edpAuditExecutionId: metadata.edpAuditExecutionId ?? null,
        observationId: metadata.observationId ?? null,
        capaId: metadata.capaId ?? null,
        uploadedByUserId: context.actorUserId
      },
      include: this.documentInclude()
    });
  }

  async delete(documentId: string, context: ServiceContext) {
    const document = await this.getById(documentId, context);

    await this.storageAdapter.delete(document.storagePath);

    return this.prisma.evidenceDocument.update({
      where: { id: documentId },
      data: { deletedAt: new Date() },
      include: this.documentInclude()
    });
  }

  getReadStream(document: { storagePath: string }) {
    return this.storageAdapter.getReadStream(document.storagePath);
  }

  private async assertLinkedEntities(metadata: EvidenceMetadataDto, context: ServiceContext) {
    this.assertBranchAccess(context, metadata.branchId);

    const branch = await this.prisma.branch.findUnique({
      where: { id: metadata.branchId },
      select: { id: true }
    });

    if (!branch) {
      throw new AppError("Linked branch not found", StatusCodes.NOT_FOUND, "EVIDENCE_BRANCH_NOT_FOUND");
    }

    if (metadata.internalAuditExecutionId) {
      const audit = await this.prisma.internalAuditExecution.findUnique({
        where: { id: metadata.internalAuditExecutionId },
        select: { branchId: true }
      });

      if (!audit || audit.branchId !== metadata.branchId) {
        throw new AppError("Invalid internal audit linkage", StatusCodes.BAD_REQUEST, "EVIDENCE_INTERNAL_AUDIT_INVALID");
      }
    }

    if (metadata.edpAuditExecutionId) {
      const audit = await this.prisma.edpAuditExecution.findUnique({
        where: { id: metadata.edpAuditExecutionId },
        select: { branchId: true }
      });

      if (!audit || audit.branchId !== metadata.branchId) {
        throw new AppError("Invalid EDP audit linkage", StatusCodes.BAD_REQUEST, "EVIDENCE_EDP_AUDIT_INVALID");
      }
    }

    if (metadata.observationId) {
      const observation = await this.prisma.observation.findUnique({
        where: { id: metadata.observationId },
        select: { linkedBranchId: true }
      });

      if (!observation || observation.linkedBranchId !== metadata.branchId) {
        throw new AppError("Invalid observation linkage", StatusCodes.BAD_REQUEST, "EVIDENCE_OBSERVATION_INVALID");
      }
    }

    if (metadata.capaId) {
      const capa = await this.prisma.capa.findUnique({
        where: { id: metadata.capaId },
        select: { linkedBranchId: true }
      });

      if (!capa || capa.linkedBranchId !== metadata.branchId) {
        throw new AppError("Invalid CAPA linkage", StatusCodes.BAD_REQUEST, "EVIDENCE_CAPA_INVALID");
      }
    }
  }

  private assertBranchAccess(context: ServiceContext, branchId: string) {
    if (!context.hasAllBranchAccess && !context.actorBranchIds.includes(branchId)) {
      throw new AppError("Branch access denied", StatusCodes.FORBIDDEN, "BRANCH_SCOPE_FORBIDDEN", { branchId });
    }
  }

  private buildBranchWhere(context: ServiceContext, requestedBranchId?: string) {
    if (requestedBranchId) {
      this.assertBranchAccess(context, requestedBranchId);
    }

    if (context.hasAllBranchAccess) {
      return requestedBranchId ? { branchId: requestedBranchId } : {};
    }

    return {
      branchId: requestedBranchId ? requestedBranchId : { in: context.actorBranchIds }
    };
  }

  private async generateDocumentNo() {
    const year = new Date().getFullYear();
    const count = await this.prisma.evidenceDocument.count();
    return `DOC-${year}-${String(count + 1).padStart(6, "0")}`;
  }

  private documentInclude() {
    return {
      branch: { select: { id: true, branchCode: true, branchName: true } },
      internalAuditExecution: { select: { id: true, auditNo: true, title: true } },
      edpAuditExecution: { select: { id: true, auditNo: true, title: true } },
      observation: { select: { id: true, observationNo: true, title: true } },
      capa: { select: { id: true, capaNo: true, actionPlan: true } },
      uploadedBy: { select: { id: true, fullName: true, email: true } }
    } satisfies Prisma.EvidenceDocumentInclude;
  }
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}
