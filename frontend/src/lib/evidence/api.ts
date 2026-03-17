import { api } from "@/lib/axios";

export type EvidenceDocument = {
  id: string;
  documentNo: string;
  originalFileName: string;
  mimeType: string;
  fileSizeBytes: number;
  checksumSha256: string;
  documentType: string;
  tags: string[];
  previewSupported: boolean;
  malwareScanStatus: string;
  retentionUntil?: string | null;
  uploadedAt: string;
  branch?: { id: string; branchCode: string; branchName: string } | null;
  internalAuditExecution?: { id: string; auditNo: string; title: string } | null;
  edpAuditExecution?: { id: string; auditNo: string; title: string } | null;
  observation?: { id: string; observationNo: string; title: string } | null;
  capa?: { id: string; capaNo: string; actionPlan: string } | null;
  uploadedBy?: { id: string; fullName: string; email: string } | null;
};

export async function getDocuments(params?: Record<string, string | number | undefined>) {
  const response = await api.get<{ success: boolean; data: EvidenceDocument[]; meta?: unknown }>("/documents", {
    params
  });
  return response.data;
}

export async function uploadDocument(payload: {
  file: File;
  documentType: string;
  tags?: string[];
  branchId: string;
  internalAuditExecutionId?: string;
  edpAuditExecutionId?: string;
  observationId?: string;
  capaId?: string;
  retentionUntil?: string;
  metadataJson?: Record<string, unknown>;
}) {
  const formData = new FormData();
  formData.append("file", payload.file);
  formData.append("documentType", payload.documentType);
  formData.append("branchId", payload.branchId);
  (payload.tags ?? []).forEach((tag) => formData.append("tags", tag));
  if (payload.internalAuditExecutionId) formData.append("internalAuditExecutionId", payload.internalAuditExecutionId);
  if (payload.edpAuditExecutionId) formData.append("edpAuditExecutionId", payload.edpAuditExecutionId);
  if (payload.observationId) formData.append("observationId", payload.observationId);
  if (payload.capaId) formData.append("capaId", payload.capaId);
  if (payload.retentionUntil) formData.append("retentionUntil", payload.retentionUntil);
  if (payload.metadataJson) formData.append("metadataJson", JSON.stringify(payload.metadataJson));

  const response = await api.post("/documents/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  });
  return response.data;
}

export async function deleteDocument(documentId: string) {
  const response = await api.delete(`/documents/${documentId}`);
  return response.data;
}

export async function downloadDocument(documentId: string, fileName: string) {
  const response = await api.get(`/documents/${documentId}/download`, {
    responseType: "blob"
  });

  const url = URL.createObjectURL(response.data);
  const link = window.document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export async function previewDocument(documentId: string) {
  const response = await api.get(`/documents/${documentId}/preview`, {
    responseType: "blob"
  });

  const url = URL.createObjectURL(response.data);
  window.open(url, "_blank", "noopener,noreferrer");
}
