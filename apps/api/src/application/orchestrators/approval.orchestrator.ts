export class ApprovalOrchestrator {
  submit(entityType: string, entityId: string) {
    return { entityType, entityId, status: "pending-approval" };
  }
}
