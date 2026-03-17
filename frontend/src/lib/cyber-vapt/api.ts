import { api } from "@/lib/axios";

export type CyberAssetRecord = {
  id: string;
  assetCode: string;
  assetName: string;
  assetType: string;
  criticality: string;
  environment: string;
  applicationName?: string | null;
  ipAddress?: string | null;
  hostname?: string | null;
  internetFacing: boolean;
  branch?: { id: string; branchName: string; branchCode: string } | null;
};

export type CyberVulnerabilityRecord = {
  id: string;
  branchId: string;
  cyberAssetId: string;
  vulnerabilityTitle: string;
  cveReference?: string | null;
  severity: string;
  exploitability: string;
  impactedSystem: string;
  description: string;
  recommendation: string;
  targetClosureDate: string;
  status: string;
  closedAt?: string | null;
  cyberAsset?: CyberAssetRecord | null;
  remediationOwner?: { id: string; fullName: string; email: string } | null;
  retests?: Array<{
    id: string;
    retestDate: string;
    result: string;
    patchVerified: boolean;
    verificationNotes?: string | null;
    retestedBy?: { fullName: string } | null;
  }>;
};

export async function getCyberDashboard(params?: Record<string, string | undefined>) {
  const response = await api.get<{ success: boolean; data: unknown }>("/cyber-vapt/dashboard", { params });
  return response.data;
}

export async function getCyberAssets(params?: Record<string, string | number | undefined>) {
  const response = await api.get<{ success: boolean; data: CyberAssetRecord[]; meta?: unknown }>("/cyber-vapt/assets", { params });
  return response.data;
}

export async function createCyberAsset(payload: Record<string, unknown>) {
  const response = await api.post("/cyber-vapt/assets", payload);
  return response.data;
}

export async function getVulnerabilities(params?: Record<string, string | number | undefined>) {
  const response = await api.get<{ success: boolean; data: CyberVulnerabilityRecord[]; meta?: unknown }>("/cyber-vapt/vulnerabilities", { params });
  return response.data;
}

export async function getVulnerability(vulnerabilityId: string) {
  const response = await api.get<{ success: boolean; data: CyberVulnerabilityRecord }>(`/cyber-vapt/vulnerabilities/${vulnerabilityId}`);
  return response.data;
}

export async function createVulnerability(payload: Record<string, unknown>) {
  const response = await api.post("/cyber-vapt/vulnerabilities", payload);
  return response.data;
}

export async function updateVulnerability(vulnerabilityId: string, payload: Record<string, unknown>) {
  const response = await api.patch(`/cyber-vapt/vulnerabilities/${vulnerabilityId}`, payload);
  return response.data;
}

export async function retestVulnerability(vulnerabilityId: string, payload: Record<string, unknown>) {
  const response = await api.post(`/cyber-vapt/vulnerabilities/${vulnerabilityId}/retest`, payload);
  return response.data;
}

export async function closeVulnerability(vulnerabilityId: string, closureNotes: string) {
  const response = await api.post(`/cyber-vapt/vulnerabilities/${vulnerabilityId}/close`, { closureNotes });
  return response.data;
}
