import { api } from "@/lib/axios";

export type InternalAuditRecord = {
  id: string;
  auditNo: string;
  title: string;
  objective: string;
  scopeSummary: string;
  status: string;
  branchId: string;
  annualPlanItemId: string;
  checklistMasterId?: string | null;
  assignedAt?: string | null;
  startedAt?: string | null;
  reviewSubmittedAt?: string | null;
  finalizedAt?: string | null;
  issuedAt?: string | null;
  closedAt?: string | null;
  reopenedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  branch?: { id: string; branchCode: string; branchName: string } | null;
  auditableUnit?: { id: string; code: string; name: string } | null;
  checklistMaster?: {
    id: string;
    checklistCode: string;
    version: number;
    title: string;
    items?: ChecklistItemRecord[];
  } | null;
  assignments: AssignmentRecord[];
  workingPapers: WorkingPaperRecord[];
  sampleTests: SampleTestRecord[];
  checklistResponses: ChecklistResponseRecord[];
  issues: IssueRecord[];
  reviewerNotes: ReviewerNoteRecord[];
  _count?: {
    issues: number;
    checklistResponses: number;
    workingPapers: number;
    reviewerNotes: number;
  };
};

export type AssignmentRecord = {
  id: string;
  assignmentRole: string;
  assignedAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
};

export type ChecklistItemRecord = {
  id: string;
  itemCode: string;
  itemText: string;
  sectionName?: string | null;
  weight: number;
  mandatoryFlag: boolean;
  evidenceRequired: boolean;
  responseType: string;
};

export type ChecklistResponseRecord = {
  id: string;
  checklistItemId: string;
  responseValue?: string | null;
  complianceNarrative?: string | null;
  scoreAwarded?: number | null;
  status: string;
  reviewerRemarks?: string | null;
  checklistItem: ChecklistItemRecord;
};

export type WorkingPaperRecord = {
  id: string;
  noteTitle: string;
  noteText: string;
  classification?: string | null;
  createdAt: string;
  authoredBy?: { fullName: string } | null;
};

export type SampleTestRecord = {
  id: string;
  sampleReference: string;
  testArea: string;
  testProcedure: string;
  sampleSize: number;
  exceptionsNoted?: string | null;
  resultSummary: string;
  createdAt: string;
  testedBy?: { fullName: string } | null;
};

export type IssueRecord = {
  id: string;
  paraNumber: number;
  title: string;
  issueText: string;
  riskRating: string;
  status: string;
  rootCause?: string | null;
  recommendation?: string | null;
  managementResponse?: string | null;
  closureRemarks?: string | null;
  createdAt: string;
};

export type ReviewerNoteRecord = {
  id: string;
  noteText: string;
  noteCategory?: string | null;
  createdAt: string;
  createdBy?: { fullName: string } | null;
};

export async function getInternalAudits(params?: Record<string, string | number | undefined>) {
  const response = await api.get<{ success: boolean; data: InternalAuditRecord[]; meta?: unknown }>(
    "/internal-audits",
    { params }
  );
  return response.data;
}

export async function getInternalAuditDetail(auditId: string) {
  const response = await api.get<{ success: boolean; data: InternalAuditRecord }>(`/internal-audits/${auditId}`);
  return response.data;
}

export async function createInternalAudit(payload: Record<string, unknown>) {
  const response = await api.post("/internal-audits", payload);
  return response.data;
}

export async function updateInternalAuditDefinition(auditId: string, payload: Record<string, unknown>) {
  const response = await api.patch(`/internal-audits/${auditId}/definition`, payload);
  return response.data;
}

export async function assignInternalAuditMembers(auditId: string, assignments: Array<Record<string, string>>) {
  const response = await api.post(`/internal-audits/${auditId}/assignments`, { assignments });
  return response.data;
}

export async function startInternalAudit(auditId: string) {
  const response = await api.post(`/internal-audits/${auditId}/start`);
  return response.data;
}

export async function saveInternalAuditChecklistResponses(auditId: string, responses: Array<Record<string, unknown>>) {
  const response = await api.post(`/internal-audits/${auditId}/checklist-responses`, { responses });
  return response.data;
}

export async function addInternalAuditWorkingPaper(auditId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/internal-audits/${auditId}/working-papers`, payload);
  return response.data;
}

export async function addInternalAuditSampleTest(auditId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/internal-audits/${auditId}/sample-tests`, payload);
  return response.data;
}

export async function addInternalAuditIssue(auditId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/internal-audits/${auditId}/issues`, payload);
  return response.data;
}

export async function addInternalAuditReviewerNote(auditId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/internal-audits/${auditId}/reviewer-notes`, payload);
  return response.data;
}

export async function submitInternalAuditForReview(auditId: string) {
  const response = await api.post(`/internal-audits/${auditId}/submit-review`);
  return response.data;
}

export async function requestInternalAuditClarification(auditId: string, noteText: string) {
  const response = await api.post(`/internal-audits/${auditId}/clarification`, { noteText });
  return response.data;
}

export async function finalizeInternalAudit(auditId: string) {
  const response = await api.post(`/internal-audits/${auditId}/finalize`);
  return response.data;
}

export async function issueInternalAudit(auditId: string) {
  const response = await api.post(`/internal-audits/${auditId}/issue-report`);
  return response.data;
}

export async function recordIssueManagementResponse(auditId: string, issueId: string, managementResponse: string) {
  const response = await api.post(`/internal-audits/${auditId}/issues/${issueId}/management-response`, {
    managementResponse
  });
  return response.data;
}

export async function closeInternalAuditIssue(auditId: string, issueId: string, closureRemarks: string) {
  const response = await api.post(`/internal-audits/${auditId}/issues/${issueId}/close`, {
    closureRemarks
  });
  return response.data;
}

export async function closeInternalAudit(auditId: string) {
  const response = await api.post(`/internal-audits/${auditId}/close`);
  return response.data;
}

export async function reopenInternalAudit(auditId: string) {
  const response = await api.post(`/internal-audits/${auditId}/reopen`);
  return response.data;
}
