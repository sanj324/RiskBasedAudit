import bcrypt from "bcryptjs";
import {
  AnnualPlanItemStatus,
  AnnualPlanStatus,
  ApprovalStatus,
  AuditNature,
  BranchApprovalAction,
  BranchRiskCategory,
  BranchType,
  CapaExtensionStatus,
  CapaStatus,
  ChecklistApprovalAction,
  ChecklistResponseType,
  ChecklistStatus,
  ChecklistType,
  CyberAssetCriticality,
  EDPAuditAssignmentRole,
  EDPAuditFindingSeverity,
  EDPAuditFindingStatus,
  EDPAuditResponseStatus,
  EDPAuditStatus,
  EvidenceDocumentType,
  FrequencyModel,
  InternalAuditAssignmentRole,
  InternalAuditIssueStatus,
  InternalAuditResponseStatus,
  InternalAuditStatus,
  MalwareScanStatus,
  ObservationResidualRisk,
  ObservationSeverity,
  ObservationStatus,
  PrismaClient,
  RecordStatus,
  RepositoryApprovalAction,
  RepositoryDocumentCategory,
  RepositoryDocumentStatus,
  ReportCode,
  ReportFileFormat,
  RetestResult,
  UniverseClassification,
  VulnerabilitySeverity,
  VulnerabilityStatus,
  WorkflowApprovalStatus,
  WorkflowDecisionType
} from "@prisma/client";

const prisma = new PrismaClient();

type SeedUserKey =
  | "admin"
  | "chiefAuditor"
  | "reviewer"
  | "auditorWest"
  | "auditorNorth"
  | "itAuditor"
  | "branchManagerMumbai"
  | "branchManagerDelhi"
  | "complianceOfficer";

const now = new Date();

const dateDaysAgo = (days: number) => {
  const value = new Date(now);
  value.setDate(value.getDate() - days);
  return value;
};

const dateDaysFromNow = (days: number) => {
  const value = new Date(now);
  value.setDate(value.getDate() + days);
  return value;
};

async function cleanup() {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.systemLogEntry.deleteMany(),
    prisma.reportRunLog.deleteMany(),
    prisma.workflowApprovalHistory.deleteMany(),
    prisma.workflowApprovalRequest.deleteMany(),
    prisma.observationClauseMapping.deleteMany(),
    prisma.checklistClauseMapping.deleteMany(),
    prisma.regulatoryDocumentPublicationRequest.deleteMany(),
    prisma.regulatoryClause.deleteMany(),
    prisma.regulatoryDocument.deleteMany(),
    prisma.evidenceDocument.deleteMany(),
    prisma.capaLifecycleEvent.deleteMany(),
    prisma.capaExtensionRequest.deleteMany(),
    prisma.capaProgressUpdate.deleteMany(),
    prisma.capa.deleteMany(),
    prisma.observationLifecycleEvent.deleteMany(),
    prisma.observation.deleteMany(),
    prisma.cyberVulnerabilityRetest.deleteMany(),
    prisma.cyberVulnerability.deleteMany(),
    prisma.cyberAsset.deleteMany(),
    prisma.eDPAuditFinding.deleteMany(),
    prisma.eDPAuditEvidence.deleteMany(),
    prisma.eDPAuditChecklistResponse.deleteMany(),
    prisma.eDPAuditAssignment.deleteMany(),
    prisma.eDPAuditExecution.deleteMany(),
    prisma.internalAuditReviewerNote.deleteMany(),
    prisma.internalAuditIssue.deleteMany(),
    prisma.internalAuditChecklistResponse.deleteMany(),
    prisma.internalAuditSampleTest.deleteMany(),
    prisma.internalAuditWorkingPaper.deleteMany(),
    prisma.internalAuditAssignment.deleteMany(),
    prisma.internalAuditExecution.deleteMany(),
    prisma.checklistPublicationRequest.deleteMany(),
    prisma.checklistItem.deleteMany(),
    prisma.checklistMaster.deleteMany(),
    prisma.annualAuditPlanItem.deleteMany(),
    prisma.annualAuditPlan.deleteMany(),
    prisma.branchRiskAssessment.deleteMany(),
    prisma.auditableUnit.deleteMany(),
    prisma.branchChangeRequest.deleteMany(),
    prisma.userBranchAccess.deleteMany(),
    prisma.userRole.deleteMany(),
    prisma.rolePermission.deleteMany(),
    prisma.permission.deleteMany(),
    prisma.role.deleteMany(),
    prisma.user.deleteMany(),
    prisma.branch.deleteMany(),
    prisma.region.deleteMany(),
    prisma.organization.deleteMany()
  ]);
}

async function createPermissions() {
  const permissionKeys = [
    "users.view",
    "users.create",
    "users.edit",
    "roles.manage",
    "branches.view",
    "branches.manage",
    "audit.plan.view",
    "audit.plan.create",
    "audit.plan.approve",
    "audit.engagement.view",
    "audit.engagement.create",
    "audit.engagement.assign",
    "audit.engagement.close",
    "checklists.view",
    "checklists.manage",
    "checklists.publish",
    "observation.view",
    "observation.create",
    "observation.edit",
    "observation.review",
    "observation.close",
    "capa.view",
    "capa.create",
    "capa.edit",
    "capa.review",
    "capa.close",
    "compliance.map",
    "vulnerability.view",
    "vulnerability.manage",
    "approval.view",
    "approval.approve",
    "mis.view",
    "mis.export",
    "reports.view",
    "reports.export",
    "audittrail.view",
    "settings.manage",
    "branch.all"
  ];

  const permissions = new Map<string, { id: string; permissionKey: string }>();

  for (const permissionKey of permissionKeys) {
    const [moduleName = "general", action = "view"] = permissionKey.split(".");
    const permission = await prisma.permission.create({
      data: {
        module: moduleName,
        resource: moduleName,
        action,
        permissionKey,
        description: permissionKey.replace(/\./g, " ")
      }
    });
    permissions.set(permissionKey, permission);
  }

  return permissions;
}

async function createRoles(permissions: Map<string, { id: string }>) {
  const roleDefinitions = [
    {
      code: "AUDIT_ADMIN",
      name: "System Audit Admin",
      keys: Array.from(permissions.keys())
    },
    {
      code: "CHIEF_AUDITOR",
      name: "Chief Auditor",
      keys: [
        "audit.plan.view",
        "audit.plan.approve",
        "audit.engagement.view",
        "audit.engagement.assign",
        "observation.view",
        "observation.review",
        "observation.close",
        "capa.view",
        "capa.review",
        "capa.close",
        "approval.view",
        "approval.approve",
        "mis.view",
        "mis.export",
        "reports.view",
        "reports.export",
        "audittrail.view",
        "branch.all"
      ]
    },
    {
      code: "AUDITOR",
      name: "Auditor",
      keys: [
        "audit.plan.view",
        "audit.engagement.view",
        "audit.engagement.create",
        "observation.view",
        "observation.create",
        "observation.edit",
        "capa.view",
        "vulnerability.view",
        "mis.view",
        "branches.view"
      ]
    },
    {
      code: "REVIEWER",
      name: "Reviewer",
      keys: [
        "audit.engagement.view",
        "audit.engagement.assign",
        "checklists.view",
        "observation.view",
        "observation.review",
        "capa.view",
        "capa.review",
        "approval.view",
        "approval.approve",
        "mis.view"
      ]
    },
    {
      code: "BRANCH_USER",
      name: "Branch User",
      keys: ["branches.view", "observation.view", "capa.view", "capa.edit", "mis.view"]
    },
    {
      code: "COMPLIANCE_OFFICER",
      name: "Compliance Officer",
      keys: [
        "compliance.map",
        "checklists.view",
        "observation.view",
        "reports.view",
        "mis.view",
        "branches.view"
      ]
    },
    {
      code: "IT_AUDITOR",
      name: "IT / IS Auditor",
      keys: [
        "audit.engagement.view",
        "audit.engagement.create",
        "checklists.view",
        "observation.view",
        "observation.create",
        "vulnerability.view",
        "vulnerability.manage",
        "mis.view"
      ]
    }
  ];

  const roles = new Map<string, { id: string; code: string }>();

  for (const definition of roleDefinitions) {
    const role = await prisma.role.create({
      data: {
        code: definition.code,
        name: definition.name,
        description: `${definition.name} role`,
        isSystem: true
      }
    });

    for (const permissionKey of definition.keys) {
      const permission = permissions.get(permissionKey);
      if (!permission) {
        continue;
      }

      await prisma.rolePermission.create({
        data: {
          roleId: role.id,
          permissionId: permission.id
        }
      });
    }

    roles.set(definition.code, role);
  }

  return roles;
}

async function main() {
  console.log("Resetting and seeding check data for RBI Audit Nexus Pro...");
  await cleanup();

  const passwordHash = await bcrypt.hash("Admin@12345", 10);

  const organization = await prisma.organization.create({
    data: {
      code: "RANP",
      name: "RBI Audit Nexus Pro Bank",
      legalName: "RBI Audit Nexus Pro Bank Limited",
      regulatorCode: "RBI",
      country: "India",
      baseCurrency: "INR",
      financialYearStartMonth: 4,
      status: RecordStatus.ACTIVE
    }
  });

  const westRegion = await prisma.region.create({
    data: {
      organizationId: organization.id,
      regionCode: "WEST",
      regionName: "Western Region",
      stateFocus: "Maharashtra",
      status: RecordStatus.ACTIVE
    }
  });
  const northRegion = await prisma.region.create({
    data: {
      organizationId: organization.id,
      regionCode: "NORTH",
      regionName: "Northern Region",
      stateFocus: "Delhi NCR",
      status: RecordStatus.ACTIVE
    }
  });
  const southRegion = await prisma.region.create({
    data: {
      organizationId: organization.id,
      regionCode: "SOUTH",
      regionName: "Southern Region",
      stateFocus: "Karnataka",
      status: RecordStatus.ACTIVE
    }
  });

  const branchSeeds = [
    {
      key: "HO001",
      regionId: westRegion.id,
      branchName: "Head Office - Mumbai",
      branchType: BranchType.HEAD_OFFICE,
      riskCategory: BranchRiskCategory.HIGH,
      zoneName: "Corporate",
      branchCategory: "CONTROL",
      businessSegment: "Enterprise Governance",
      networkType: "HO",
      regionName: westRegion.regionName,
      state: "Maharashtra",
      city: "Mumbai"
    },
    {
      key: "MUM001",
      regionId: westRegion.id,
      branchName: "Mumbai Fort Branch",
      branchType: BranchType.METRO,
      riskCategory: BranchRiskCategory.CRITICAL,
      zoneName: "Metro West",
      branchCategory: "RETAIL",
      businessSegment: "Retail Banking",
      networkType: "Branch",
      regionName: westRegion.regionName,
      state: "Maharashtra",
      city: "Mumbai"
    },
    {
      key: "PUN001",
      regionId: westRegion.id,
      branchName: "Pune Camp Branch",
      branchType: BranchType.URBAN,
      riskCategory: BranchRiskCategory.HIGH,
      zoneName: "Urban West",
      branchCategory: "RETAIL",
      businessSegment: "MSME",
      networkType: "Branch",
      regionName: westRegion.regionName,
      state: "Maharashtra",
      city: "Pune"
    },
    {
      key: "AMD001",
      regionId: westRegion.id,
      branchName: "Ahmedabad CG Road Branch",
      branchType: BranchType.URBAN,
      riskCategory: BranchRiskCategory.MEDIUM,
      zoneName: "Urban West",
      branchCategory: "SME",
      businessSegment: "Corporate Banking",
      networkType: "Branch",
      regionName: westRegion.regionName,
      state: "Gujarat",
      city: "Ahmedabad"
    },
    {
      key: "DEL001",
      regionId: northRegion.id,
      branchName: "Connaught Place Branch",
      branchType: BranchType.METRO,
      riskCategory: BranchRiskCategory.HIGH,
      zoneName: "Metro North",
      branchCategory: "RETAIL",
      businessSegment: "Retail Banking",
      networkType: "Branch",
      regionName: northRegion.regionName,
      state: "Delhi",
      city: "New Delhi"
    },
    {
      key: "GUR001",
      regionId: northRegion.id,
      branchName: "Gurugram Corporate Branch",
      branchType: BranchType.METRO,
      riskCategory: BranchRiskCategory.CRITICAL,
      zoneName: "Metro North",
      branchCategory: "CORPORATE",
      businessSegment: "Corporate Banking",
      networkType: "Branch",
      regionName: northRegion.regionName,
      state: "Haryana",
      city: "Gurugram"
    },
    {
      key: "JAI001",
      regionId: northRegion.id,
      branchName: "Jaipur Main Branch",
      branchType: BranchType.SEMI_URBAN,
      riskCategory: BranchRiskCategory.MEDIUM,
      zoneName: "North Field",
      branchCategory: "RETAIL",
      businessSegment: "Retail Banking",
      networkType: "Branch",
      regionName: northRegion.regionName,
      state: "Rajasthan",
      city: "Jaipur"
    },
    {
      key: "BLR001",
      regionId: southRegion.id,
      branchName: "Bengaluru MG Road Branch",
      branchType: BranchType.METRO,
      riskCategory: BranchRiskCategory.HIGH,
      zoneName: "Metro South",
      branchCategory: "RETAIL",
      businessSegment: "Digital Banking",
      networkType: "Branch",
      regionName: southRegion.regionName,
      state: "Karnataka",
      city: "Bengaluru"
    },
    {
      key: "CHE001",
      regionId: southRegion.id,
      branchName: "Chennai T Nagar Branch",
      branchType: BranchType.URBAN,
      riskCategory: BranchRiskCategory.MEDIUM,
      zoneName: "Urban South",
      branchCategory: "SME",
      businessSegment: "MSME",
      networkType: "Branch",
      regionName: southRegion.regionName,
      state: "Tamil Nadu",
      city: "Chennai"
    },
    {
      key: "HYD001",
      regionId: southRegion.id,
      branchName: "Hyderabad Banjara Hills Branch",
      branchType: BranchType.URBAN,
      riskCategory: BranchRiskCategory.HIGH,
      zoneName: "Urban South",
      branchCategory: "RETAIL",
      businessSegment: "Wealth Banking",
      networkType: "Branch",
      regionName: southRegion.regionName,
      state: "Telangana",
      city: "Hyderabad"
    },
    {
      key: "CBE001",
      regionId: southRegion.id,
      branchName: "Coimbatore SME Branch",
      branchType: BranchType.SME,
      riskCategory: BranchRiskCategory.MEDIUM,
      zoneName: "South Field",
      branchCategory: "SME",
      businessSegment: "MSME",
      networkType: "Branch",
      regionName: southRegion.regionName,
      state: "Tamil Nadu",
      city: "Coimbatore"
    }
  ] as const;

  const branches = new Map<string, { id: string; branchCode: string; branchName: string; regionName: string | null }>();
  for (const seed of branchSeeds) {
    const branch = await prisma.branch.create({
      data: {
        organizationId: organization.id,
        regionId: seed.regionId,
        branchCode: seed.key,
        branchName: seed.branchName,
        branchType: seed.branchType,
        branchStatus: RecordStatus.ACTIVE,
        riskCategory: seed.riskCategory,
        zoneName: seed.zoneName,
        branchCategory: seed.branchCategory,
        businessSegment: seed.businessSegment,
        networkType: seed.networkType,
        regionName: seed.regionName,
        state: seed.state,
        city: seed.city,
        address: `${seed.branchName}, ${seed.city}`,
        pinCode: "400001",
        contactEmail: `${seed.key.toLowerCase()}@auditnexus.local`,
        contactPhone: "02240001234",
        openedOn: dateDaysAgo(3650),
        businessHours: "10:00-17:00",
        isActive: true
      }
    });
    branches.set(seed.key, branch);
  }

  const permissions = await createPermissions();
  const roles = await createRoles(permissions);

  const userDefinitions: Array<{
    key: SeedUserKey;
    employeeCode: string;
    username: string;
    fullName: string;
    email: string;
    mobile: string;
    roleCodes: string[];
    branchCodes: string[];
  }> = [
    {
      key: "admin",
      employeeCode: "EMP0001",
      username: "admin",
      fullName: "System Audit Admin",
      email: "admin@auditnexus.local",
      mobile: "9990000001",
      roleCodes: ["AUDIT_ADMIN"],
      branchCodes: Array.from(branches.keys())
    },
    {
      key: "chiefAuditor",
      employeeCode: "EMP0002",
      username: "chief.auditor",
      fullName: "Radhika Menon",
      email: "chief.auditor@auditnexus.local",
      mobile: "9990000002",
      roleCodes: ["CHIEF_AUDITOR"],
      branchCodes: Array.from(branches.keys())
    },
    {
      key: "reviewer",
      employeeCode: "EMP0003",
      username: "audit.reviewer",
      fullName: "Nitin Sharma",
      email: "reviewer@auditnexus.local",
      mobile: "9990000003",
      roleCodes: ["REVIEWER"],
      branchCodes: ["HO001", "MUM001", "DEL001", "BLR001", "GUR001"]
    },
    {
      key: "auditorWest",
      employeeCode: "EMP0004",
      username: "auditor.west",
      fullName: "Priyanka Suthar",
      email: "auditor.west@auditnexus.local",
      mobile: "9990000004",
      roleCodes: ["AUDITOR"],
      branchCodes: ["HO001", "MUM001", "PUN001", "AMD001"]
    },
    {
      key: "auditorNorth",
      employeeCode: "EMP0005",
      username: "auditor.north",
      fullName: "Abhishek Tiwari",
      email: "auditor.north@auditnexus.local",
      mobile: "9990000005",
      roleCodes: ["AUDITOR"],
      branchCodes: ["DEL001", "GUR001", "JAI001"]
    },
    {
      key: "itAuditor",
      employeeCode: "EMP0006",
      username: "it.auditor",
      fullName: "Sonal Kulkarni",
      email: "it.auditor@auditnexus.local",
      mobile: "9990000006",
      roleCodes: ["IT_AUDITOR"],
      branchCodes: ["HO001", "BLR001", "CHE001", "HYD001"]
    },
    {
      key: "branchManagerMumbai",
      employeeCode: "EMP0007",
      username: "branch.mumbai",
      fullName: "Amit Deshpande",
      email: "branch.mumbai@auditnexus.local",
      mobile: "9990000007",
      roleCodes: ["BRANCH_USER"],
      branchCodes: ["MUM001"]
    },
    {
      key: "branchManagerDelhi",
      employeeCode: "EMP0008",
      username: "branch.delhi",
      fullName: "Ritu Malhotra",
      email: "branch.delhi@auditnexus.local",
      mobile: "9990000008",
      roleCodes: ["BRANCH_USER"],
      branchCodes: ["DEL001"]
    },
    {
      key: "complianceOfficer",
      employeeCode: "EMP0009",
      username: "compliance.officer",
      fullName: "Manoj Batra",
      email: "compliance@auditnexus.local",
      mobile: "9990000009",
      roleCodes: ["COMPLIANCE_OFFICER"],
      branchCodes: Array.from(branches.keys())
    }
  ];

  const users = new Map<SeedUserKey, { id: string; username: string; fullName: string }>();
  for (const definition of userDefinitions) {
    const user = await prisma.user.create({
      data: {
        employeeCode: definition.employeeCode,
        username: definition.username,
        fullName: definition.fullName,
        email: definition.email,
        mobile: definition.mobile,
        passwordHash,
        status: RecordStatus.ACTIVE,
        isActive: true
      }
    });
    users.set(definition.key, user);

    for (const roleCode of definition.roleCodes) {
      await prisma.userRole.create({
        data: {
          userId: user.id,
          roleId: roles.get(roleCode)!.id
        }
      });
    }

    for (const branchCode of definition.branchCodes) {
      await prisma.userBranchAccess.create({
        data: {
          userId: user.id,
          branchId: branches.get(branchCode)!.id,
          accessType: branchCode === "HO001" ? "HEAD_OFFICE" : "OPERATIONAL",
          effectiveFrom: dateDaysAgo(400)
        }
      });
    }
  }

  const auditableUnits = new Map<string, { id: string; name: string; branchId: string | null }>();
  const auditableUnitSeeds = [
    {
      code: "AU-MUM-INT",
      name: "Mumbai Fort Branch Internal Audit",
      branchCode: "MUM001",
      classification: UniverseClassification.BRANCH,
      entityType: "BRANCH",
      processArea: "Branch Operations",
      frequencyModel: FrequencyModel.QUARTERLY,
      reviewer: "reviewer" as SeedUserKey,
      manpowerDays: 7,
      thematic: false,
      surprise: true,
      concurrentIrregularityScore: 8,
      cyberExposureScore: 6
    },
    {
      code: "AU-DEL-INT",
      name: "Connaught Place Internal Audit",
      branchCode: "DEL001",
      classification: UniverseClassification.BRANCH,
      entityType: "BRANCH",
      processArea: "Branch Operations",
      frequencyModel: FrequencyModel.HALF_YEARLY,
      reviewer: "reviewer" as SeedUserKey,
      manpowerDays: 6,
      thematic: false,
      surprise: false,
      concurrentIrregularityScore: 6,
      cyberExposureScore: 5
    },
    {
      code: "AU-BLR-EDP",
      name: "Bengaluru EDP / IS Audit",
      branchCode: "BLR001",
      classification: UniverseClassification.TECHNOLOGY,
      entityType: "TECHNOLOGY",
      processArea: "ITGC and Access Management",
      frequencyModel: FrequencyModel.ANNUAL,
      reviewer: "reviewer" as SeedUserKey,
      manpowerDays: 8,
      thematic: false,
      surprise: false,
      concurrentIrregularityScore: 3,
      cyberExposureScore: 9
    },
    {
      code: "AU-HO-CON",
      name: "Concurrent Exception Review",
      branchCode: "HO001",
      classification: UniverseClassification.PROCESS,
      entityType: "PROCESS",
      processArea: "Concurrent Audit Monitoring",
      frequencyModel: FrequencyModel.MONTHLY,
      reviewer: "chiefAuditor" as SeedUserKey,
      manpowerDays: 4,
      thematic: true,
      surprise: false,
      concurrentIrregularityScore: 9,
      cyberExposureScore: 2
    },
    {
      code: "AU-GUR-CYB",
      name: "Cyber Vulnerability Oversight",
      branchCode: "GUR001",
      classification: UniverseClassification.TECHNOLOGY,
      entityType: "TECHNOLOGY",
      processArea: "Cyber Security",
      frequencyModel: FrequencyModel.QUARTERLY,
      reviewer: "chiefAuditor" as SeedUserKey,
      manpowerDays: 5,
      thematic: true,
      surprise: true,
      concurrentIrregularityScore: 4,
      cyberExposureScore: 10
    }
  ] as const;

  for (const seed of auditableUnitSeeds) {
    const unit = await prisma.auditableUnit.create({
      data: {
        organizationId: organization.id,
        branchId: branches.get(seed.branchCode)?.id,
        code: seed.code,
        name: seed.name,
        classification: seed.classification,
        auditableEntityType: seed.entityType,
        processArea: seed.processArea,
        thematicArea: seed.thematic ? seed.processArea : null,
        frequencyModel: seed.frequencyModel,
        reviewerUserId: users.get(seed.reviewer)!.id,
        manpowerDays: seed.manpowerDays,
        isThematicEligible: seed.thematic,
        isSurpriseEligible: seed.surprise,
        concurrentIrregularityScore: seed.concurrentIrregularityScore,
        cyberExposureScore: seed.cyberExposureScore,
        status: RecordStatus.ACTIVE
      }
    });
    auditableUnits.set(seed.code, unit);
  }

  for (const [index, branch] of Array.from(branches.values()).entries()) {
    const weightedRiskScore = 52 + (index % 4) * 9;
    await prisma.branchRiskAssessment.create({
      data: {
        branchId: branch.id,
        auditableUnitId:
          auditableUnits.get(index % 2 === 0 ? "AU-MUM-INT" : "AU-DEL-INT")?.id ?? null,
        assessmentYear: now.getFullYear(),
        branchSizeScore: 6 + (index % 3),
        businessVolumeScore: 6 + (index % 4),
        fraudHistoryScore: index % 3,
        npaTrendScore: 3 + (index % 4),
        previousAuditSeverityScore: 5 + (index % 3),
        cyberIncidentScore: 2 + (index % 5),
        concurrentIrregularityScore: 3 + (index % 6),
        staffShortageScore: 2 + (index % 3),
        cashOperationRiskScore: 4 + (index % 4),
        weightedRiskScore,
        recommendedFrequency:
          weightedRiskScore >= 75
            ? FrequencyModel.QUARTERLY
            : weightedRiskScore >= 60
              ? FrequencyModel.HALF_YEARLY
              : FrequencyModel.ANNUAL,
        assessedByUserId: users.get("chiefAuditor")!.id,
        assessmentDate: dateDaysAgo(20 + index),
        remarks: "Seeded branch risk assessment for dashboard validation"
      }
    });
  }

  const internalChecklist = await prisma.checklistMaster.create({
    data: {
      checklistCode: "CHK-INT-BRANCH-OPS",
      title: "Internal Audit - Branch Operations",
      checklistType: ChecklistType.INTERNAL_AUDIT,
      version: 1,
      status: ChecklistStatus.PUBLISHED,
      effectiveFrom: dateDaysAgo(90),
      preparedByUserId: users.get("auditorWest")!.id,
      publishApprovedById: users.get("reviewer")!.id,
      publishedAt: dateDaysAgo(60),
      description: "Branch operations control checklist",
      totalWeight: 100
    }
  });

  const edpChecklist = await prisma.checklistMaster.create({
    data: {
      checklistCode: "CHK-EDP-ITGC",
      title: "EDP / IS Audit - ITGC and Security Review",
      checklistType: ChecklistType.EDP_AUDIT,
      version: 1,
      status: ChecklistStatus.PUBLISHED,
      effectiveFrom: dateDaysAgo(120),
      preparedByUserId: users.get("itAuditor")!.id,
      publishApprovedById: users.get("reviewer")!.id,
      publishedAt: dateDaysAgo(75),
      description: "ITGC, access, backup, patching and DR review checklist",
      totalWeight: 100
    }
  });

  const complianceChecklist = await prisma.checklistMaster.create({
    data: {
      checklistCode: "CHK-COMP-KYC",
      title: "Compliance / KYC AML Checklist",
      checklistType: ChecklistType.COMPLIANCE_AUDIT,
      version: 1,
      status: ChecklistStatus.PENDING_PUBLISH,
      preparedByUserId: users.get("complianceOfficer")!.id,
      description: "Compliance repository linkage checklist",
      totalWeight: 40
    }
  });

  const internalItems = await Promise.all(
    [
      ["INT-001", "Cash verification performed at opening and closing", 20],
      ["INT-002", "High-value transaction approvals evidenced", 25],
      ["INT-003", "Dormant account activation controls verified", 20],
      ["INT-004", "KYC periodic review compliance checked", 15],
      ["INT-005", "Vault and cash retention limits monitored", 20]
    ].map(([code, text, weight], index) =>
      prisma.checklistItem.create({
        data: {
          checklistMasterId: internalChecklist.id,
          itemCode: code,
          sectionName: "Operations Controls",
          itemText: text,
          guidanceText: "Capture walkthrough, sample details, and exception note if any.",
          mandatoryFlag: true,
          responseType: ChecklistResponseType.YES_NO_NA,
          weight,
          evidenceRequired: true,
          displayOrder: index + 1
        }
      })
    )
  );

  const edpItems = await Promise.all(
    [
      ["EDP-001", "Privileged access review completed and approved", 20],
      ["EDP-002", "Password policy aligns with bank standard", 15],
      ["EDP-003", "Backup success logs reviewed and retained", 15],
      ["EDP-004", "Restore testing executed within policy cycle", 20],
      ["EDP-005", "Patch exception log approved by system owner", 15],
      ["EDP-006", "DR drill observations tracked to closure", 15]
    ].map(([code, text, weight], index) =>
      prisma.checklistItem.create({
        data: {
          checklistMasterId: edpChecklist.id,
          itemCode: code,
          sectionName: "ITGC",
          itemText: text,
          guidanceText: "Capture control evidence reference and scoring narrative.",
          mandatoryFlag: true,
          responseType: ChecklistResponseType.YES_NO_NA,
          weight,
          evidenceRequired: true,
          displayOrder: index + 1
        }
      })
    )
  );

  await Promise.all(
    [
      ["COMP-001", "RBI KYC master direction latest circular mapped", 20],
      ["COMP-002", "STR exception escalation SOP available", 20]
    ].map(([code, text, weight], index) =>
      prisma.checklistItem.create({
        data: {
          checklistMasterId: complianceChecklist.id,
          itemCode: code,
          sectionName: "Compliance",
          itemText: text,
          mandatoryFlag: true,
          responseType: ChecklistResponseType.YES_NO,
          weight,
          evidenceRequired: false,
          displayOrder: index + 1
        }
      })
    )
  );

  await prisma.checklistPublicationRequest.create({
    data: {
      checklistMasterId: complianceChecklist.id,
      action: ChecklistApprovalAction.PUBLISH,
      status: ApprovalStatus.PENDING,
      makerUserId: users.get("complianceOfficer")!.id,
      checkerUserId: users.get("reviewer")!.id,
      requestPayload: {
        checklistCode: complianceChecklist.checklistCode,
        title: complianceChecklist.title,
        version: complianceChecklist.version
      }
    }
  });

  const annualPlan = await prisma.annualAuditPlan.create({
    data: {
      code: "AAP-2026",
      planYear: 2026,
      title: "Annual Risk Based Audit Plan FY 2026",
      status: AnnualPlanStatus.APPROVED,
      preparedByUserId: users.get("admin")!.id,
      reviewedByUserId: users.get("chiefAuditor")!.id,
      approvedByUserId: users.get("chiefAuditor")!.id,
      submittedAt: dateDaysAgo(45),
      approvedAt: dateDaysAgo(40),
      totalUnits: 5,
      totalManpowerDays: 30,
      scheduleStartDate: new Date("2026-04-01T00:00:00.000Z"),
      scheduleEndDate: new Date("2027-03-31T00:00:00.000Z")
    }
  });

  const planItems = {
    mumbaiInternal: await prisma.annualAuditPlanItem.create({
      data: {
        annualAuditPlanId: annualPlan.id,
        auditableUnitId: auditableUnits.get("AU-MUM-INT")!.id,
        branchId: branches.get("MUM001")!.id,
        reviewerUserId: users.get("reviewer")!.id,
        auditNature: AuditNature.REGULAR,
        frequencyModel: FrequencyModel.QUARTERLY,
        calculatedRiskScore: 82,
        manpowerDays: 7,
        scheduledMonth: 4,
        scheduledQuarter: "Q1",
        plannedStartDate: dateDaysAgo(25),
        plannedEndDate: dateDaysFromNow(5),
        status: AnnualPlanItemStatus.IN_PROGRESS,
        rationale: "High risk branch with repeat cash and transaction exceptions"
      }
    }),
    delhiInternal: await prisma.annualAuditPlanItem.create({
      data: {
        annualAuditPlanId: annualPlan.id,
        auditableUnitId: auditableUnits.get("AU-DEL-INT")!.id,
        branchId: branches.get("DEL001")!.id,
        reviewerUserId: users.get("reviewer")!.id,
        auditNature: AuditNature.REGULAR,
        frequencyModel: FrequencyModel.HALF_YEARLY,
        calculatedRiskScore: 68,
        manpowerDays: 6,
        scheduledMonth: 6,
        scheduledQuarter: "Q1",
        plannedStartDate: dateDaysAgo(5),
        plannedEndDate: dateDaysFromNow(10),
        status: AnnualPlanItemStatus.PLANNED,
        rationale: "High-value retail branch with large business volumes"
      }
    }),
    bengaluruEdp: await prisma.annualAuditPlanItem.create({
      data: {
        annualAuditPlanId: annualPlan.id,
        auditableUnitId: auditableUnits.get("AU-BLR-EDP")!.id,
        branchId: branches.get("BLR001")!.id,
        reviewerUserId: users.get("reviewer")!.id,
        auditNature: AuditNature.THEMATIC,
        frequencyModel: FrequencyModel.ANNUAL,
        calculatedRiskScore: 74,
        manpowerDays: 8,
        scheduledMonth: 5,
        scheduledQuarter: "Q1",
        plannedStartDate: dateDaysAgo(18),
        plannedEndDate: dateDaysFromNow(3),
        status: AnnualPlanItemStatus.IN_PROGRESS,
        rationale: "Elevated cyber exposure and privileged access coverage"
      }
    }),
    hoConcurrent: await prisma.annualAuditPlanItem.create({
      data: {
        annualAuditPlanId: annualPlan.id,
        auditableUnitId: auditableUnits.get("AU-HO-CON")!.id,
        branchId: branches.get("HO001")!.id,
        reviewerUserId: users.get("chiefAuditor")!.id,
        auditNature: AuditNature.THEMATIC,
        frequencyModel: FrequencyModel.MONTHLY,
        calculatedRiskScore: 79,
        manpowerDays: 4,
        scheduledMonth: 3,
        scheduledQuarter: "Q4",
        plannedStartDate: dateDaysAgo(30),
        plannedEndDate: dateDaysAgo(10),
        status: AnnualPlanItemStatus.COMPLETED,
        rationale: "Concurrent irregularity concentration analysis"
      }
    }),
    gurgaonCyber: await prisma.annualAuditPlanItem.create({
      data: {
        annualAuditPlanId: annualPlan.id,
        auditableUnitId: auditableUnits.get("AU-GUR-CYB")!.id,
        branchId: branches.get("GUR001")!.id,
        reviewerUserId: users.get("chiefAuditor")!.id,
        auditNature: AuditNature.SURPRISE,
        frequencyModel: FrequencyModel.QUARTERLY,
        calculatedRiskScore: 86,
        manpowerDays: 5,
        scheduledMonth: 2,
        scheduledQuarter: "Q4",
        plannedStartDate: dateDaysAgo(40),
        plannedEndDate: dateDaysAgo(25),
        status: AnnualPlanItemStatus.OVERDUE,
        rationale: "Critical internet-facing systems and pending remediation backlog"
      }
    })
  };

  const internalAudit = await prisma.internalAuditExecution.create({
    data: {
      auditNo: "IA-2026-0001",
      annualPlanItemId: planItems.mumbaiInternal.id,
      branchId: branches.get("MUM001")!.id,
      auditableUnitId: auditableUnits.get("AU-MUM-INT")!.id,
      checklistMasterId: internalChecklist.id,
      title: "Mumbai Fort Branch Internal Audit - Q1",
      objective: "Assess branch operations, cash handling, approvals, and KYC compliance.",
      scopeSummary: "Cash, teller operations, approvals, KYC, and vault controls.",
      status: InternalAuditStatus.UNDER_REVIEW,
      paraNumberCounter: 2,
      createdByUserId: users.get("auditorWest")!.id,
      assignedAt: dateDaysAgo(22),
      startedAt: dateDaysAgo(20),
      reviewSubmittedAt: dateDaysAgo(2)
    }
  });

  await prisma.internalAuditAssignment.createMany({
    data: [
      {
        internalAuditExecutionId: internalAudit.id,
        userId: users.get("auditorWest")!.id,
        assignmentRole: InternalAuditAssignmentRole.LEAD_AUDITOR
      },
      {
        internalAuditExecutionId: internalAudit.id,
        userId: users.get("auditorNorth")!.id,
        assignmentRole: InternalAuditAssignmentRole.AUDITOR
      },
      {
        internalAuditExecutionId: internalAudit.id,
        userId: users.get("reviewer")!.id,
        assignmentRole: InternalAuditAssignmentRole.REVIEWER
      }
    ]
  });

  await prisma.internalAuditWorkingPaper.createMany({
    data: [
      {
        internalAuditExecutionId: internalAudit.id,
        noteTitle: "Cash verification note",
        noteText: "Cash balance agreed to cash scroll except late vault posting.",
        classification: "FIELDWORK",
        authoredByUserId: users.get("auditorWest")!.id
      },
      {
        internalAuditExecutionId: internalAudit.id,
        noteTitle: "Dormant account review",
        noteText: "Dormant account activation sample lacked maker-checker evidence in one case.",
        classification: "EXCEPTION",
        authoredByUserId: users.get("auditorNorth")!.id
      }
    ]
  });

  await prisma.internalAuditSampleTest.createMany({
    data: [
      {
        internalAuditExecutionId: internalAudit.id,
        sampleReference: "SAMP-IA-001",
        testArea: "High-value withdrawal authorization",
        testProcedure: "Sampled 15 transactions above threshold and checked approvals.",
        sampleSize: 15,
        exceptionsNoted: "1 transaction missing second-level reviewer sign-off.",
        resultSummary: "Partial compliance observed.",
        testedByUserId: users.get("auditorWest")!.id
      },
      {
        internalAuditExecutionId: internalAudit.id,
        sampleReference: "SAMP-IA-002",
        testArea: "Dormant account reactivation",
        testProcedure: "Reviewed 10 account reactivations for document completeness.",
        sampleSize: 10,
        exceptionsNoted: "2 files missing updated customer acknowledgement.",
        resultSummary: "Exceptions noted.",
        testedByUserId: users.get("auditorNorth")!.id
      }
    ]
  });

  for (const [index, item] of internalItems.entries()) {
    await prisma.internalAuditChecklistResponse.create({
      data: {
        internalAuditExecutionId: internalAudit.id,
        checklistItemId: item.id,
        responseValue: index < 2 ? "NO" : "YES",
        complianceNarrative:
          index < 2
            ? "Exception observed and recorded in issue register."
            : "Control operating effectively for tested sample.",
        scoreAwarded: index < 2 ? 8 : 18,
        status: index < 2 ? InternalAuditResponseStatus.REVIEWED : InternalAuditResponseStatus.COMPLETED,
        respondedByUserId: users.get("auditorWest")!.id,
        reviewerRemarks: index < 2 ? "Escalate as formal para." : null
      }
    });
  }

  const internalIssueOne = await prisma.internalAuditIssue.create({
    data: {
      internalAuditExecutionId: internalAudit.id,
      paraNumber: 1,
      title: "High-value withdrawal second-level approval missing",
      issueText: "One sampled high-value transaction lacked required second-level authorization.",
      riskRating: "HIGH",
      rootCause: "Branch relied on verbal approval during peak hour processing.",
      recommendation: "Enforce system-blocking workflow and reviewer exception alerts.",
      status: InternalAuditIssueStatus.ISSUED,
      managementResponse:
        "Branch has instructed operations team to stop processing without system approval evidence.",
      managementResponseAt: dateDaysAgo(1),
      respondedByUserId: users.get("branchManagerMumbai")!.id,
      raisedByUserId: users.get("auditorWest")!.id
    }
  });

  await prisma.internalAuditIssue.create({
    data: {
      internalAuditExecutionId: internalAudit.id,
      paraNumber: 2,
      title: "Dormant account activation document gap",
      issueText: "Customer acknowledgement missing in select reactivation files.",
      riskRating: "MEDIUM",
      recommendation: "Revalidate all dormant activation files and maintain checklist evidence.",
      status: InternalAuditIssueStatus.MANAGEMENT_RESPONSE_PENDING,
      raisedByUserId: users.get("auditorNorth")!.id
    }
  });

  await prisma.internalAuditReviewerNote.createMany({
    data: [
      {
        internalAuditExecutionId: internalAudit.id,
        noteText: "Para 1 should include customer risk and approval threshold details.",
        linkedIssueId: internalIssueOne.id,
        noteCategory: "QUALITY_REVIEW",
        createdByUserId: users.get("reviewer")!.id
      },
      {
        internalAuditExecutionId: internalAudit.id,
        noteText: "Fieldwork adequate. Clarify sample population for dormant accounts.",
        noteCategory: "REVIEW_SUMMARY",
        createdByUserId: users.get("reviewer")!.id
      }
    ]
  });

  const edpAudit = await prisma.eDPAuditExecution.create({
    data: {
      auditNo: "EDP-2026-0001",
      annualPlanItemId: planItems.bengaluruEdp.id,
      branchId: branches.get("BLR001")!.id,
      auditableUnitId: auditableUnits.get("AU-BLR-EDP")!.id,
      checklistMasterId: edpChecklist.id,
      title: "Bengaluru EDP / IS Audit",
      objective: "Review ITGC, access, backup, restore, patch and DR controls.",
      scopeSummary: "Core banking access, patching, backup, restore, monitoring and privileged access.",
      status: EDPAuditStatus.UNDER_REVIEW,
      scorePercent: 72,
      createdByUserId: users.get("itAuditor")!.id,
      assignedAt: dateDaysAgo(18),
      startedAt: dateDaysAgo(16),
      reviewSubmittedAt: dateDaysAgo(1)
    }
  });

  await prisma.eDPAuditAssignment.createMany({
    data: [
      {
        edpAuditExecutionId: edpAudit.id,
        userId: users.get("itAuditor")!.id,
        assignmentRole: EDPAuditAssignmentRole.LEAD_AUDITOR
      },
      {
        edpAuditExecutionId: edpAudit.id,
        userId: users.get("reviewer")!.id,
        assignmentRole: EDPAuditAssignmentRole.REVIEWER
      }
    ]
  });

  for (const [index, item] of edpItems.entries()) {
    await prisma.eDPAuditChecklistResponse.create({
      data: {
        edpAuditExecutionId: edpAudit.id,
        checklistItemId: item.id,
        responseValue: index < 2 ? "NO" : "YES",
        complianceNarrative:
          index < 2
            ? "Gap observed during control walkthrough and evidence review."
            : "Control evidenced and sample verified.",
        scoreAwarded: index < 2 ? 8 : 15,
        status: index < 2 ? EDPAuditResponseStatus.REVIEWED : EDPAuditResponseStatus.COMPLETED,
        evidenceReference: `EV-EDP-${index + 1}`,
        respondedByUserId: users.get("itAuditor")!.id
      }
    });
  }

  await prisma.eDPAuditEvidence.createMany({
    data: [
      {
        edpAuditExecutionId: edpAudit.id,
        title: "Password policy snapshot",
        evidenceType: "POLICY",
        fileReference: "docs/password-policy-v5.pdf",
        uploadedByUserId: users.get("itAuditor")!.id
      },
      {
        edpAuditExecutionId: edpAudit.id,
        title: "Backup job success log",
        evidenceType: "SYSTEM_LOG",
        fileReference: "logs/backup-success-mar.log",
        uploadedByUserId: users.get("itAuditor")!.id
      }
    ]
  });

  const edpFindingOne = await prisma.eDPAuditFinding.create({
    data: {
      edpAuditExecutionId: edpAudit.id,
      title: "Privileged access review not evidenced for two administrators",
      domainArea: "Privileged Access Review",
      observationText: "Quarterly admin access certification was not available for two privileged IDs.",
      severity: EDPAuditFindingSeverity.CRITICAL,
      recommendation: "Complete privileged access recertification and evidence retention immediately.",
      status: EDPAuditFindingStatus.OPEN,
      raisedByUserId: users.get("itAuditor")!.id
    }
  });

  await prisma.eDPAuditFinding.create({
    data: {
      edpAuditExecutionId: edpAudit.id,
      title: "Restore testing evidence outdated",
      domainArea: "Backup / Restore",
      observationText: "Latest restore drill evidence available was older than policy threshold.",
      severity: EDPAuditFindingSeverity.HIGH,
      recommendation: "Perform restore test and capture sign-off from infrastructure owner.",
      status: EDPAuditFindingStatus.UNDER_REVIEW,
      raisedByUserId: users.get("itAuditor")!.id
    }
  });

  const assetOne = await prisma.cyberAsset.create({
    data: {
      branchId: branches.get("GUR001")!.id,
      assetCode: "ASSET-GUR-APP-001",
      assetName: "Internet Banking Gateway",
      assetType: "APPLICATION",
      criticality: CyberAssetCriticality.CRITICAL,
      environment: "PRODUCTION",
      systemOwnerName: "Digital Channels",
      applicationName: "Internet Banking",
      ipAddress: "10.20.30.40",
      hostname: "ib-gateway-01",
      internetFacing: true
    }
  });

  const assetTwo = await prisma.cyberAsset.create({
    data: {
      branchId: branches.get("BLR001")!.id,
      assetCode: "ASSET-BLR-DB-001",
      assetName: "Audit Data Mart DB",
      assetType: "DATABASE",
      criticality: CyberAssetCriticality.HIGH,
      environment: "UAT",
      systemOwnerName: "Information Security",
      applicationName: "Audit Analytics",
      ipAddress: "10.20.40.22",
      hostname: "audit-db-uat",
      internetFacing: false
    }
  });

  const vulnerabilityOne = await prisma.cyberVulnerability.create({
    data: {
      branchId: branches.get("GUR001")!.id,
      cyberAssetId: assetOne.id,
      vulnerabilityTitle: "Remote code execution on gateway due to outdated component",
      cveReference: "CVE-2025-11223",
      severity: VulnerabilitySeverity.CRITICAL,
      exploitability: "Public exploit available",
      impactedSystem: "Internet Banking Gateway",
      remediationOwnerUserId: users.get("itAuditor")!.id,
      reportedByUserId: users.get("admin")!.id,
      description: "Critical library version on internet-facing gateway is vulnerable.",
      recommendation: "Patch immediately and retest before closure.",
      targetClosureDate: dateDaysAgo(2),
      status: VulnerabilityStatus.PENDING_RETEST
    }
  });

  await prisma.cyberVulnerability.create({
    data: {
      branchId: branches.get("BLR001")!.id,
      cyberAssetId: assetTwo.id,
      vulnerabilityTitle: "Database audit logging not enabled on admin schema",
      cveReference: null,
      severity: VulnerabilitySeverity.HIGH,
      exploitability: "Requires authenticated admin access",
      impactedSystem: "Audit Data Mart DB",
      remediationOwnerUserId: users.get("itAuditor")!.id,
      reportedByUserId: users.get("admin")!.id,
      verifiedByUserId: users.get("reviewer")!.id,
      description: "DDL audit trail gaps reduce forensic coverage.",
      recommendation: "Enable unified audit and verify retention policy.",
      targetClosureDate: dateDaysFromNow(10),
      verifiedAt: dateDaysAgo(1),
      status: VulnerabilityStatus.VERIFIED
    }
  });

  await prisma.cyberVulnerabilityRetest.create({
    data: {
      cyberVulnerabilityId: vulnerabilityOne.id,
      retestDate: dateDaysAgo(1),
      result: RetestResult.PARTIAL,
      patchVerified: true,
      verificationNotes: "Primary package patched, but configuration hardening still pending.",
      retestedByUserId: users.get("reviewer")!.id
    }
  });

  const rbiCircular = await prisma.regulatoryDocument.create({
    data: {
      documentCode: "RBI-KYC-2025",
      title: "RBI Master Direction - Know Your Customer (Updated 2025)",
      category: RepositoryDocumentCategory.RBI_CIRCULAR,
      version: 1,
      status: RepositoryDocumentStatus.PUBLISHED,
      issuingAuthority: "RBI",
      applicability: "All branches handling onboarding and customer due diligence",
      complianceLinkage: "KYC / AML",
      description: "Primary KYC compliance reference for audit and observation mapping.",
      effectiveFrom: dateDaysAgo(180),
      publishedAt: dateDaysAgo(160),
      preparedByUserId: users.get("complianceOfficer")!.id,
      approvedByUserId: users.get("chiefAuditor")!.id
    }
  });

  const sopDocument = await prisma.regulatoryDocument.create({
    data: {
      documentCode: "POL-STR-SOP",
      title: "STR Escalation SOP",
      category: RepositoryDocumentCategory.SOP_DOCUMENT,
      version: 2,
      status: RepositoryDocumentStatus.PENDING_PUBLISH,
      applicability: "Operations and compliance teams",
      complianceLinkage: "AML Monitoring",
      description: "Escalation and documentation flow for suspicious transaction alerts.",
      effectiveFrom: dateDaysFromNow(10),
      preparedByUserId: users.get("complianceOfficer")!.id
    }
  });

  const kycClause = await prisma.regulatoryClause.create({
    data: {
      regulatoryDocumentId: rbiCircular.id,
      clauseNo: "4.2",
      clauseTitle: "Periodic KYC Updation",
      clauseText: "Periodic updation of KYC should be completed based on risk categorization timelines.",
      applicability: "Retail and branch onboarding operations",
      complianceLinkage: "Customer Due Diligence",
      displayOrder: 1
    }
  });

  const amlClause = await prisma.regulatoryClause.create({
    data: {
      regulatoryDocumentId: sopDocument.id,
      clauseNo: "3.1",
      clauseTitle: "Escalation Timelines",
      clauseText: "Potential STR cases should be escalated to compliance within one working day.",
      applicability: "Operations and AML monitoring",
      complianceLinkage: "AML Monitoring",
      displayOrder: 1
    }
  });

  await prisma.regulatoryDocumentPublicationRequest.create({
    data: {
      regulatoryDocumentId: sopDocument.id,
      action: RepositoryApprovalAction.PUBLISH,
      status: ApprovalStatus.PENDING,
      makerUserId: users.get("complianceOfficer")!.id,
      checkerUserId: users.get("chiefAuditor")!.id,
      requestPayload: {
        documentCode: sopDocument.documentCode,
        title: sopDocument.title,
        version: sopDocument.version
      }
    }
  });

  await prisma.checklistClauseMapping.create({
    data: {
      checklistItemId: internalItems[3].id,
      regulatoryClauseId: kycClause.id
    }
  });

  const observationOne = await prisma.observation.create({
    data: {
      observationNo: "OBS-2026-0001",
      title: "Dormant account reactivation support not fully evidenced",
      description: "Branch reactivation files lacked full document support for reviewed samples.",
      observation:
        "Two dormant account reactivation files were missing signed acknowledgement and reviewer verification.",
      criteria: "Internal branch operations checklist and KYC periodic review standards.",
      condition: "Document set incomplete for sampled reactivations.",
      cause: "Branch relied on back-office follow-up after activating accounts.",
      effectRiskImplication:
        "Risk of unauthorized reactivation and incomplete audit trail for customer instruction.",
      recommendation:
        "Enforce maker-checker completion prior to account activation and retrospective file validation.",
      severity: ObservationSeverity.HIGH,
      department: "Branch Operations",
      ownerUserId: users.get("branchManagerMumbai")!.id,
      dueDate: dateDaysFromNow(12),
      linkedBranchId: branches.get("MUM001")!.id,
      internalAuditExecutionId: internalAudit.id,
      linkedChecklistItemId: internalItems[2].id,
      linkedRegulatoryReferences: ["RBI-KYC-2025 Clause 4.2"],
      linkedPolicyReferences: ["Branch Operations Manual v3"],
      linkedEvidenceReferences: ["docs/dormant-reactivation-sample.xlsx"],
      repeatFindingFlag: true,
      residualRisk: ObservationResidualRisk.MEDIUM,
      managementResponse:
        "All branch staff have been instructed to ensure file completeness before activation.",
      managementResponseAt: dateDaysAgo(1),
      managementRespondedByUserId: users.get("branchManagerMumbai")!.id,
      reviewerRemarks: "Monitor through CAPA until file validation completes.",
      reviewedByUserId: users.get("reviewer")!.id,
      reviewedAt: dateDaysAgo(2),
      approvedByUserId: users.get("chiefAuditor")!.id,
      approvedAt: dateDaysAgo(1),
      issuedByUserId: users.get("chiefAuditor")!.id,
      issuedAt: dateDaysAgo(1),
      status: ObservationStatus.CAPA_IN_PROGRESS,
      createdByUserId: users.get("auditorWest")!.id
    }
  });

  const observationTwo = await prisma.observation.create({
    data: {
      observationNo: "OBS-2026-0002",
      title: "Privileged access review evidence missing",
      description: "Two privileged IDs lacked quarterly certification evidence.",
      observation:
        "No signed quarterly recertification evidence was available for two privileged users in production.",
      criteria: "ITGC privileged access review standard and EDP audit checklist.",
      condition: "Access review not evidenced for all IDs.",
      cause: "Certification tracker was maintained offline and not updated for Q4.",
      effectRiskImplication:
        "Unreviewed privileged access increases risk of unauthorized high-impact activity.",
      recommendation:
        "Complete recertification, reconcile privileged IDs, and automate certification tracking.",
      severity: ObservationSeverity.CRITICAL,
      department: "Information Security",
      ownerUserId: users.get("itAuditor")!.id,
      dueDate: dateDaysAgo(3),
      linkedBranchId: branches.get("BLR001")!.id,
      edpAuditExecutionId: edpAudit.id,
      linkedChecklistItemId: edpItems[0].id,
      linkedRegulatoryReferences: ["IS Policy Standard 7.1"],
      linkedPolicyReferences: ["Privileged Access Management Policy"],
      linkedEvidenceReferences: ["edp/privileged-access-review-q4.xlsx"],
      repeatFindingFlag: false,
      residualRisk: ObservationResidualRisk.HIGH,
      reviewerRemarks: "Critical item to remain open until recertification and retest complete.",
      reviewedByUserId: users.get("reviewer")!.id,
      reviewedAt: dateDaysAgo(1),
      approvedByUserId: users.get("chiefAuditor")!.id,
      approvedAt: dateDaysAgo(1),
      issuedByUserId: users.get("chiefAuditor")!.id,
      issuedAt: dateDaysAgo(1),
      status: ObservationStatus.ISSUED,
      createdByUserId: users.get("itAuditor")!.id
    }
  });

  const observationThree = await prisma.observation.create({
    data: {
      observationNo: "OBS-2026-0003",
      title: "Concurrent exception backlog in cash retention approvals",
      description: "Concurrent review noted unresolved approvals beyond threshold.",
      observation:
        "Cash retention approvals above branch limit were pending retrospective sign-off in three cases.",
      criteria: "Concurrent exception monitoring and branch approval matrix.",
      condition: "Retrospective sign-off not completed within expected turnaround.",
      effectRiskImplication: "Weak exception closure discipline and delayed escalation of control breaches.",
      recommendation: "Track exception ageing weekly and escalate to regional operations.",
      severity: ObservationSeverity.MEDIUM,
      department: "Concurrent Audit Cell",
      ownerUserId: users.get("admin")!.id,
      dueDate: dateDaysFromNow(20),
      linkedBranchId: branches.get("HO001")!.id,
      linkedRegulatoryReferences: [],
      linkedPolicyReferences: ["Cash Operations SOP"],
      linkedEvidenceReferences: ["concurrent/cash-retention-backlog.csv"],
      repeatFindingFlag: true,
      residualRisk: ObservationResidualRisk.MEDIUM,
      status: ObservationStatus.REVIEWED,
      createdByUserId: users.get("admin")!.id
    }
  });

  await prisma.observationClauseMapping.createMany({
    data: [
      { observationId: observationOne.id, regulatoryClauseId: kycClause.id },
      { observationId: observationTwo.id, regulatoryClauseId: amlClause.id }
    ]
  });

  await prisma.observationLifecycleEvent.createMany({
    data: [
      {
        observationId: observationOne.id,
        toStatus: ObservationStatus.DRAFT,
        remarks: "Observation drafted from internal audit issue.",
        actorUserId: users.get("auditorWest")!.id,
        createdAt: dateDaysAgo(5)
      },
      {
        observationId: observationOne.id,
        fromStatus: ObservationStatus.DRAFT,
        toStatus: ObservationStatus.REVIEWED,
        remarks: "Reviewed by audit reviewer.",
        actorUserId: users.get("reviewer")!.id,
        createdAt: dateDaysAgo(2)
      },
      {
        observationId: observationOne.id,
        fromStatus: ObservationStatus.REVIEWED,
        toStatus: ObservationStatus.CAPA_IN_PROGRESS,
        remarks: "Issued and action plan initiated.",
        actorUserId: users.get("chiefAuditor")!.id,
        createdAt: dateDaysAgo(1)
      },
      {
        observationId: observationTwo.id,
        toStatus: ObservationStatus.ISSUED,
        remarks: "Critical EDP finding issued for urgent remediation.",
        actorUserId: users.get("chiefAuditor")!.id,
        createdAt: dateDaysAgo(1)
      },
      {
        observationId: observationThree.id,
        toStatus: ObservationStatus.REVIEWED,
        remarks: "Concurrent exception observation reviewed.",
        actorUserId: users.get("reviewer")!.id,
        createdAt: dateDaysAgo(3)
      }
    ]
  });

  const capaOne = await prisma.capa.create({
    data: {
      capaNo: "CAPA-2026-0001",
      observationId: observationOne.id,
      linkedBranchId: branches.get("MUM001")!.id,
      actionPlan:
        "Revalidate all dormant activation files, obtain missing acknowledgements, and enable checklist gate before activation.",
      actionOwnerUserId: users.get("branchManagerMumbai")!.id,
      targetDate: dateDaysFromNow(15),
      completionPercent: 65,
      currentProgressNote: "Historical files review completed. Control change in UAT pending rollout.",
      residualRiskAccepted: false,
      status: CapaStatus.IN_PROGRESS,
      createdByUserId: users.get("auditorWest")!.id
    }
  });

  const capaTwo = await prisma.capa.create({
    data: {
      capaNo: "CAPA-2026-0002",
      observationId: observationTwo.id,
      linkedBranchId: branches.get("BLR001")!.id,
      actionPlan:
        "Complete privileged access recertification, revoke stale IDs, and implement certification tracker.",
      actionOwnerUserId: users.get("itAuditor")!.id,
      targetDate: dateDaysAgo(1),
      completionPercent: 90,
      currentProgressNote: "Access review completed; final validation pending.",
      residualRiskAccepted: false,
      closureSubmittedAt: dateDaysAgo(1),
      status: CapaStatus.CLOSURE_SUBMITTED,
      createdByUserId: users.get("itAuditor")!.id
    }
  });

  await prisma.capaProgressUpdate.createMany({
    data: [
      {
        capaId: capaOne.id,
        progressNote: "Reviewed all dormant activation files for previous quarter.",
        completionPercent: 40,
        evidenceReferences: ["files-review.xlsx"],
        createdByUserId: users.get("branchManagerMumbai")!.id
      },
      {
        capaId: capaOne.id,
        progressNote: "Submitted maker-checker enforcement change request for branch workflow.",
        completionPercent: 65,
        evidenceReferences: ["uat-change-request.pdf"],
        createdByUserId: users.get("branchManagerMumbai")!.id
      },
      {
        capaId: capaTwo.id,
        progressNote: "Privileged IDs reconciled; awaiting validation sign-off.",
        completionPercent: 90,
        evidenceReferences: ["pam-recertification.xlsx"],
        createdByUserId: users.get("itAuditor")!.id
      }
    ]
  });

  await prisma.capaExtensionRequest.create({
    data: {
      capaId: capaOne.id,
      requestedTargetDate: dateDaysFromNow(30),
      reason: "Core banking maker-checker control deployment moved to next sprint.",
      status: CapaExtensionStatus.APPROVED,
      requestedByUserId: users.get("branchManagerMumbai")!.id,
      approvedByUserId: users.get("chiefAuditor")!.id,
      approvedAt: dateDaysAgo(1),
      approverRemarks: "Approved with weekly progress tracking."
    }
  });

  await prisma.capaLifecycleEvent.createMany({
    data: [
      {
        capaId: capaOne.id,
        toStatus: CapaStatus.OPEN,
        remarks: "CAPA initiated from internal audit observation.",
        actorUserId: users.get("auditorWest")!.id,
        createdAt: dateDaysAgo(4)
      },
      {
        capaId: capaOne.id,
        fromStatus: CapaStatus.OPEN,
        toStatus: CapaStatus.IN_PROGRESS,
        remarks: "Owner progress submitted.",
        actorUserId: users.get("branchManagerMumbai")!.id,
        createdAt: dateDaysAgo(2)
      },
      {
        capaId: capaTwo.id,
        toStatus: CapaStatus.CLOSURE_SUBMITTED,
        remarks: "Awaiting audit validation before closure.",
        actorUserId: users.get("itAuditor")!.id,
        createdAt: dateDaysAgo(1)
      }
    ]
  });

  const internalEvidence = await prisma.evidenceDocument.create({
    data: {
      documentNo: "DOC-2026-0001",
      originalFileName: "cash-verification-note.pdf",
      storedFileName: "cash-verification-note.pdf",
      fileExtension: "pdf",
      mimeType: "application/pdf",
      fileSizeBytes: 245000,
      checksumSha256: "seed-cash-verification-hash",
      storageDriver: "local",
      storagePath: "seed/internal/cash-verification-note.pdf",
      documentType: EvidenceDocumentType.WORKING_PAPER,
      tags: ["internal-audit", "cash", "working-paper"],
      previewSupported: true,
      malwareScanStatus: MalwareScanStatus.CLEAN,
      branchId: branches.get("MUM001")!.id,
      internalAuditExecutionId: internalAudit.id,
      uploadedByUserId: users.get("auditorWest")!.id
    }
  });

  await prisma.evidenceDocument.create({
    data: {
      documentNo: "DOC-2026-0002",
      originalFileName: "privileged-access-review.xlsx",
      storedFileName: "privileged-access-review.xlsx",
      fileExtension: "xlsx",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      fileSizeBytes: 84000,
      checksumSha256: "seed-privileged-access-hash",
      storageDriver: "local",
      storagePath: "seed/edp/privileged-access-review.xlsx",
      documentType: EvidenceDocumentType.OBSERVATION_EVIDENCE,
      tags: ["edp", "privileged-access", "critical"],
      previewSupported: false,
      malwareScanStatus: MalwareScanStatus.CLEAN,
      branchId: branches.get("BLR001")!.id,
      edpAuditExecutionId: edpAudit.id,
      observationId: observationTwo.id,
      uploadedByUserId: users.get("itAuditor")!.id
    }
  });

  await prisma.evidenceDocument.create({
    data: {
      documentNo: "DOC-2026-0003",
      originalFileName: "dormant-account-remediation.pdf",
      storedFileName: "dormant-account-remediation.pdf",
      fileExtension: "pdf",
      mimeType: "application/pdf",
      fileSizeBytes: 126000,
      checksumSha256: "seed-capa-remediation-hash",
      storageDriver: "local",
      storagePath: "seed/capa/dormant-account-remediation.pdf",
      documentType: EvidenceDocumentType.CAPA_EVIDENCE,
      tags: ["capa", "remediation"],
      previewSupported: true,
      malwareScanStatus: MalwareScanStatus.CLEAN,
      branchId: branches.get("MUM001")!.id,
      observationId: observationOne.id,
      capaId: capaOne.id,
      uploadedByUserId: users.get("branchManagerMumbai")!.id
    }
  });

  await prisma.observation.update({
    where: { id: observationOne.id },
    data: { linkedEvidenceReferences: [internalEvidence.documentNo, "DOC-2026-0003"] }
  });

  await prisma.branchChangeRequest.create({
    data: {
      branchId: branches.get("CHE001")!.id,
      action: BranchApprovalAction.UPDATE,
      status: ApprovalStatus.PENDING,
      makerUserId: users.get("admin")!.id,
      checkerUserId: users.get("chiefAuditor")!.id,
      requestPayload: {
        branchCode: "CHE001",
        proposedRiskCategory: "HIGH",
        proposedBusinessSegment: "SME Plus"
      },
      reason: "Risk reclassification after observed control incidents."
    }
  });

  const workflowRequest = await prisma.workflowApprovalRequest.create({
    data: {
      requestCode: "WF-2026-0001",
      module: "CAPA",
      requestType: "CLOSURE_APPROVAL",
      targetEntityType: "Capa",
      targetEntityId: capaTwo.id,
      actionLabel: "Approve CAPA closure for privileged access observation",
      status: WorkflowApprovalStatus.PENDING,
      makerUserId: users.get("itAuditor")!.id,
      currentApproverUserId: users.get("chiefAuditor")!.id,
      slaDueAt: dateDaysFromNow(2),
      beforeSnapshot: { status: "IN_PROGRESS", completionPercent: 75 },
      afterSnapshot: { status: "CLOSURE_SUBMITTED", completionPercent: 90 }
    }
  });

  await prisma.workflowApprovalHistory.createMany({
    data: [
      {
        workflowApprovalRequestId: workflowRequest.id,
        decisionType: WorkflowDecisionType.SUBMITTED,
        remarks: "Closure submitted for audit validation.",
        actorUserId: users.get("itAuditor")!.id,
        actedAt: dateDaysAgo(1)
      }
    ]
  });

  await prisma.reportRunLog.createMany({
    data: [
      {
        reportCode: ReportCode.BOARD_AUDIT_COMMITTEE_SUMMARY,
        format: ReportFileFormat.PDF,
        requestedByUserId: users.get("chiefAuditor")!.id,
        fileName: "board-audit-committee-summary-mar-2026.pdf",
        watermarkText: "CONFIDENTIAL - INTERNAL USE",
        isFinal: true,
        signedByUserId: users.get("chiefAuditor")!.id,
        signedAt: dateDaysAgo(2),
        parameterJson: { fromDate: "2026-01-01", toDate: "2026-03-31", region: "ALL" },
        rowCount: 18,
        generatedAt: dateDaysAgo(2)
      },
      {
        reportCode: ReportCode.CAPA_AGEING,
        format: ReportFileFormat.EXCEL,
        requestedByUserId: users.get("admin")!.id,
        fileName: "capa-ageing-mar-2026.xlsx",
        watermarkText: "WORKING COPY",
        isFinal: false,
        parameterJson: { branchId: branches.get("MUM001")!.id, status: "ALL" },
        rowCount: 12,
        generatedAt: dateDaysAgo(1)
      }
    ]
  });

  const auditLogEntries = [
    {
      userId: users.get("admin")!.id,
      role: "AUDIT_ADMIN",
      action: "LOGIN_SUCCESS",
      entityType: "AuthSession",
      entityId: users.get("admin")!.id,
      newValue: { username: "admin" },
      ipAddress: "127.0.0.1",
      userAgent: "Seed Script",
      branchContext: [branches.get("HO001")!.id],
      success: true,
      module: "auth"
    },
    {
      userId: users.get("auditorWest")!.id,
      role: "AUDITOR",
      action: "INTERNAL_AUDIT_ASSIGNED",
      entityType: "InternalAuditExecution",
      entityId: internalAudit.id,
      oldValue: null,
      newValue: { status: InternalAuditStatus.ASSIGNED, auditNo: internalAudit.auditNo },
      ipAddress: "127.0.0.1",
      userAgent: "Seed Script",
      branchContext: [branches.get("MUM001")!.id],
      success: true,
      module: "internal-audit"
    },
    {
      userId: users.get("itAuditor")!.id,
      role: "IT_AUDITOR",
      action: "EDP_FINDING_CREATED",
      entityType: "EDPAuditFinding",
      entityId: edpFindingOne.id,
      newValue: { severity: EDPAuditFindingSeverity.CRITICAL, title: edpFindingOne.title },
      ipAddress: "127.0.0.1",
      userAgent: "Seed Script",
      branchContext: [branches.get("BLR001")!.id],
      success: true,
      module: "edp-audit"
    },
    {
      userId: users.get("branchManagerMumbai")!.id,
      role: "BRANCH_USER",
      action: "CAPA_PROGRESS_UPDATED",
      entityType: "Capa",
      entityId: capaOne.id,
      newValue: { completionPercent: 65 },
      ipAddress: "127.0.0.1",
      userAgent: "Seed Script",
      branchContext: [branches.get("MUM001")!.id],
      success: true,
      module: "capa"
    },
    {
      userId: users.get("chiefAuditor")!.id,
      role: "CHIEF_AUDITOR",
      action: "REPORT_ISSUED",
      entityType: "ReportRunLog",
      entityId: null,
      newValue: { reportCode: ReportCode.BOARD_AUDIT_COMMITTEE_SUMMARY },
      ipAddress: "127.0.0.1",
      userAgent: "Seed Script",
      branchContext: [branches.get("HO001")!.id],
      success: true,
      module: "reporting"
    },
    {
      userId: users.get("admin")!.id,
      role: "AUDIT_ADMIN",
      action: "EVIDENCE_DOWNLOAD_ATTEMPT",
      entityType: "EvidenceDocument",
      entityId: internalEvidence.id,
      ipAddress: "127.0.0.1",
      userAgent: "Seed Script",
      branchContext: [branches.get("MUM001")!.id],
      success: false,
      metadata: { reason: "Authorization denied in dry-run seed event" },
      module: "evidence"
    }
  ];

  for (const entry of auditLogEntries) {
    await prisma.auditLog.create({ data: entry });
  }

  await prisma.systemLogEntry.createMany({
    data: [
      {
        level: "info",
        eventType: "SEED_BOOTSTRAP",
        message: "Development check data seeded successfully",
        details: { organization: organization.code, branches: branches.size },
        userId: users.get("admin")!.id,
        correlationId: "seed-bootstrap"
      },
      {
        level: "warn",
        eventType: "VULNERABILITY_OVERDUE",
        message: "Critical vulnerability remains pending retest closure",
        details: { vulnerabilityId: vulnerabilityOne.id, severity: "CRITICAL" },
        userId: users.get("chiefAuditor")!.id,
        correlationId: "seed-bootstrap"
      }
    ]
  });

  console.log("Seeded login:");
  console.log("  username: admin");
  console.log("  password: Admin@12345");
  console.log("Created test records for branches, planning, checklists, internal audits, EDP audits, observations, CAPA, vulnerabilities, approvals, reporting, repository, evidence, and audit logs.");
}

main()
  .catch((error) => {
    console.error("Seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
