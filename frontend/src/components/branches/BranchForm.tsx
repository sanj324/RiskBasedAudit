import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

const branchFormSchema = z.object({
  organizationId: z.string().min(1, "Organization is required"),
  branchCode: z.string().min(3, "Branch code is required"),
  branchName: z.string().min(3, "Branch name is required"),
  branchType: z.string().min(1, "Branch type is required"),
  branchStatus: z.string().min(1, "Branch status is required"),
  riskCategory: z.string().min(1, "Risk category is required"),
  regionId: z.string().optional(),
  zoneName: z.string().optional(),
  branchCategory: z.string().optional(),
  businessSegment: z.string().optional(),
  networkType: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  pinCode: z.string().optional(),
  contactEmail: z.string().optional(),
  contactPhone: z.string().optional(),
  businessHours: z.string().optional(),
  isActive: z.boolean(),
  reason: z.string().min(3, "Reason is required for governance tracking")
});

export type BranchFormValues = z.infer<typeof branchFormSchema>;

type BranchFormProps = {
  defaultValues?: Partial<BranchFormValues>;
  onSubmit: (values: BranchFormValues) => Promise<void> | void;
  submitLabel: string;
  isSubmitting?: boolean;
};

export function BranchForm({
  defaultValues,
  onSubmit,
  submitLabel,
  isSubmitting = false
}: BranchFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<BranchFormValues>({
    resolver: zodResolver(branchFormSchema),
    defaultValues: {
      organizationId: "",
      branchCode: "",
      branchName: "",
      branchType: "URBAN",
      branchStatus: "ACTIVE",
      riskCategory: "MEDIUM",
      regionId: "",
      zoneName: "",
      branchCategory: "",
      businessSegment: "",
      networkType: "",
      state: "",
      city: "",
      address: "",
      pinCode: "",
      contactEmail: "",
      contactPhone: "",
      businessHours: "",
      isActive: true,
      reason: "",
      ...defaultValues
    }
  });

  const fieldClassName =
    "h-11 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200";

  return (
    <form className="grid gap-5" onSubmit={handleSubmit((values) => onSubmit(values))}>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Organization ID" error={errors.organizationId?.message}>
          <input className={fieldClassName} {...register("organizationId")} />
        </Field>
        <Field label="Region ID" error={errors.regionId?.message}>
          <input className={fieldClassName} {...register("regionId")} />
        </Field>
        <Field label="Branch Code" error={errors.branchCode?.message}>
          <input className={fieldClassName} {...register("branchCode")} />
        </Field>
        <Field label="Branch Name" error={errors.branchName?.message}>
          <input className={fieldClassName} {...register("branchName")} />
        </Field>
        <Field label="Branch Type" error={errors.branchType?.message}>
          <select className={fieldClassName} {...register("branchType")}>
            {["HEAD_OFFICE", "REGIONAL_OFFICE", "ZONAL_OFFICE", "METRO", "URBAN", "SEMI_URBAN", "RURAL", "SME"].map((value) => (
              <option key={value} value={value}>
                {value.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Branch Status" error={errors.branchStatus?.message}>
          <select className={fieldClassName} {...register("branchStatus")}>
            {["ACTIVE", "INACTIVE"].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Risk Category" error={errors.riskCategory?.message}>
          <select className={fieldClassName} {...register("riskCategory")}>
            {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Zone" error={errors.zoneName?.message}>
          <input className={fieldClassName} {...register("zoneName")} />
        </Field>
        <Field label="Branch Category" error={errors.branchCategory?.message}>
          <input className={fieldClassName} {...register("branchCategory")} />
        </Field>
        <Field label="Business Segment" error={errors.businessSegment?.message}>
          <input className={fieldClassName} {...register("businessSegment")} />
        </Field>
        <Field label="Network Type" error={errors.networkType?.message}>
          <input className={fieldClassName} {...register("networkType")} />
        </Field>
        <Field label="State" error={errors.state?.message}>
          <input className={fieldClassName} {...register("state")} />
        </Field>
        <Field label="City" error={errors.city?.message}>
          <input className={fieldClassName} {...register("city")} />
        </Field>
        <Field label="Pin Code" error={errors.pinCode?.message}>
          <input className={fieldClassName} {...register("pinCode")} />
        </Field>
        <Field label="Contact Email" error={errors.contactEmail?.message}>
          <input className={fieldClassName} {...register("contactEmail")} />
        </Field>
        <Field label="Contact Phone" error={errors.contactPhone?.message}>
          <input className={fieldClassName} {...register("contactPhone")} />
        </Field>
        <Field label="Business Hours" error={errors.businessHours?.message}>
          <input className={fieldClassName} {...register("businessHours")} />
        </Field>
      </div>

      <Field label="Address" error={errors.address?.message}>
        <textarea className="min-h-24 w-full rounded-xl border border-border bg-white px-3 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200" {...register("address")} />
      </Field>

      <Field label="Change Reason" error={errors.reason?.message}>
        <textarea className="min-h-24 w-full rounded-xl border border-border bg-white px-3 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200" {...register("reason")} />
      </Field>

      <label className="flex items-center gap-3 rounded-xl border border-border bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700">
        <input type="checkbox" className="h-4 w-4" {...register("isActive")} />
        Branch is active
      </label>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  children
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
    </div>
  );
}
