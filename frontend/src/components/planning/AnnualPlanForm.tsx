import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";

const planItemSchema = z.object({
  auditableUnitId: z.string().min(1, "Auditable unit is required"),
  branchId: z.string().optional(),
  reviewerUserId: z.string().optional(),
  auditNature: z.enum(["REGULAR", "THEMATIC", "SURPRISE"]),
  frequencyModel: z.enum(["MONTHLY", "QUARTERLY", "HALF_YEARLY", "ANNUAL", "BIENNIAL", "EVENT_DRIVEN"]),
  calculatedRiskScore: z.coerce.number().min(0).max(100),
  manpowerDays: z.coerce.number().int().min(1).max(90),
  scheduledMonth: z.coerce.number().int().min(1).max(12).optional(),
  scheduledQuarter: z.enum(["Q1", "Q2", "Q3", "Q4"]).optional(),
  plannedStartDate: z.string().optional(),
  plannedEndDate: z.string().optional(),
  rationale: z.string().optional()
});

const annualPlanFormSchema = z.object({
  code: z.string().min(3, "Code is required"),
  planYear: z.coerce.number().int().min(2024).max(2100),
  title: z.string().min(3, "Title is required"),
  reviewedByUserId: z.string().optional(),
  scheduleStartDate: z.string().optional(),
  scheduleEndDate: z.string().optional(),
  items: z.array(planItemSchema).default([])
});

export type AnnualPlanFormValues = z.infer<typeof annualPlanFormSchema>;

type AnnualPlanFormProps = {
  defaultValues?: Partial<AnnualPlanFormValues>;
  submitLabel: string;
  isSubmitting?: boolean;
  onSubmit: (values: AnnualPlanFormValues) => Promise<void> | void;
};

export function AnnualPlanForm({
  defaultValues,
  submitLabel,
  isSubmitting = false,
  onSubmit
}: AnnualPlanFormProps) {
  const { register, control, handleSubmit, formState: { errors } } = useForm<AnnualPlanFormValues>({
    resolver: zodResolver(annualPlanFormSchema),
    defaultValues: {
      code: "",
      planYear: new Date().getUTCFullYear(),
      title: "",
      reviewedByUserId: "",
      scheduleStartDate: "",
      scheduleEndDate: "",
      items: [],
      ...defaultValues
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items"
  });

  const inputClass =
    "h-11 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200";

  return (
    <form className="space-y-6" onSubmit={handleSubmit((values) => onSubmit(values))}>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Plan Code" error={errors.code?.message}>
          <input className={inputClass} {...register("code")} />
        </Field>
        <Field label="Plan Year" error={errors.planYear?.message}>
          <input type="number" className={inputClass} {...register("planYear")} />
        </Field>
        <Field label="Title" error={errors.title?.message}>
          <input className={inputClass} {...register("title")} />
        </Field>
        <Field label="Reviewer User ID" error={errors.reviewedByUserId?.message}>
          <input className={inputClass} {...register("reviewedByUserId")} />
        </Field>
        <Field label="Schedule Start Date" error={errors.scheduleStartDate?.message}>
          <input type="datetime-local" className={inputClass} {...register("scheduleStartDate")} />
        </Field>
        <Field label="Schedule End Date" error={errors.scheduleEndDate?.message}>
          <input type="datetime-local" className={inputClass} {...register("scheduleEndDate")} />
        </Field>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-950">Planned Audits</h3>
          <button
            type="button"
            onClick={() =>
              append({
                auditableUnitId: "",
                branchId: "",
                reviewerUserId: "",
                auditNature: "REGULAR",
                frequencyModel: "ANNUAL",
                calculatedRiskScore: 0,
                manpowerDays: 1,
                rationale: ""
              })
            }
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-slate-700"
          >
            Add Item
          </button>
        </div>

        <div className="space-y-4">
          {fields.map((field, index) => (
            <div key={field.id} className="rounded-2xl border border-border bg-slate-50 p-4">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <Field label="Auditable Unit ID" error={errors.items?.[index]?.auditableUnitId?.message}>
                  <input className={inputClass} {...register(`items.${index}.auditableUnitId`)} />
                </Field>
                <Field label="Branch ID">
                  <input className={inputClass} {...register(`items.${index}.branchId`)} />
                </Field>
                <Field label="Reviewer User ID">
                  <input className={inputClass} {...register(`items.${index}.reviewerUserId`)} />
                </Field>
                <Field label="Audit Nature">
                  <select className={inputClass} {...register(`items.${index}.auditNature`)}>
                    {["REGULAR", "THEMATIC", "SURPRISE"].map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Frequency Model">
                  <select className={inputClass} {...register(`items.${index}.frequencyModel`)}>
                    {["MONTHLY", "QUARTERLY", "HALF_YEARLY", "ANNUAL", "BIENNIAL", "EVENT_DRIVEN"].map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Risk Score">
                  <input type="number" className={inputClass} {...register(`items.${index}.calculatedRiskScore`)} />
                </Field>
                <Field label="Manpower Days">
                  <input type="number" className={inputClass} {...register(`items.${index}.manpowerDays`)} />
                </Field>
                <Field label="Scheduled Month">
                  <input type="number" className={inputClass} {...register(`items.${index}.scheduledMonth`)} />
                </Field>
              </div>
              <div className="mt-4">
                <Field label="Rationale">
                  <textarea className="min-h-20 w-full rounded-xl border border-border bg-white px-3 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200" {...register(`items.${index}.rationale`)} />
                </Field>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-rose-200 px-4 text-sm font-medium text-rose-700"
                >
                  Remove Item
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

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
