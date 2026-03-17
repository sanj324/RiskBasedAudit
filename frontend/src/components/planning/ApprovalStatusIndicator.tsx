import { StatusBadge } from "@/components/common/StatusBadge";

export function ApprovalStatusIndicator({ status }: { status: string }) {
  const variant =
    status === "APPROVED" ? "success" : status === "PENDING_APPROVAL" ? "warning" : status === "REJECTED" ? "danger" : "default";

  return <StatusBadge label={status.replace(/_/g, " ")} variant={variant} />;
}
