import { useFieldArray, useForm } from "react-hook-form";

export type ChecklistBuilderValues = {
  checklistCode: string;
  title: string;
  checklistType: string;
  description?: string;
  effectiveFrom?: string;
  items: Array<{
    itemCode: string;
    sectionName?: string;
    itemText: string;
    guidanceText?: string;
    mandatoryFlag: boolean;
    responseType: string;
    weight: number;
    evidenceRequired: boolean;
    regulatoryReference?: string;
    policyReference?: string;
    displayOrder: number;
    activeFlag: boolean;
  }>;
};

type ChecklistBuilderProps = {
  defaultValues?: Partial<ChecklistBuilderValues>;
  submitLabel: string;
  isSubmitting?: boolean;
  onSubmit: (values: ChecklistBuilderValues) => Promise<void> | void;
};

export function ChecklistBuilder({
  defaultValues,
  submitLabel,
  isSubmitting = false,
  onSubmit
}: ChecklistBuilderProps) {
  const { register, control, handleSubmit } = useForm<ChecklistBuilderValues>({
    defaultValues: {
      checklistCode: "",
      title: "",
      checklistType: "INTERNAL_AUDIT",
      description: "",
      effectiveFrom: "",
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
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Checklist Code">
          <input className={inputClass} {...register("checklistCode")} />
        </Field>
        <Field label="Title">
          <input className={inputClass} {...register("title")} />
        </Field>
        <Field label="Checklist Type">
          <select className={inputClass} {...register("checklistType")}>
            {[
              "INTERNAL_AUDIT",
              "CONCURRENT_AUDIT",
              "EDP_AUDIT",
              "IS_AUDIT",
              "CYBER_AUDIT",
              "COMPLIANCE_AUDIT",
              "KYC_AML_AUDIT",
              "BRANCH_OPERATIONS_AUDIT"
            ].map((value) => (
              <option key={value} value={value}>
                {value.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Effective From">
          <input type="datetime-local" className={inputClass} {...register("effectiveFrom")} />
        </Field>
      </div>

      <Field label="Description">
        <textarea
          className="min-h-24 w-full rounded-xl border border-border bg-white px-3 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          {...register("description")}
        />
      </Field>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-950">Checklist Items</h3>
          <button
            type="button"
            onClick={() =>
              append({
                itemCode: "",
                sectionName: "",
                itemText: "",
                guidanceText: "",
                mandatoryFlag: true,
                responseType: "YES_NO",
                weight: 0,
                evidenceRequired: false,
                regulatoryReference: "",
                policyReference: "",
                displayOrder: fields.length + 1,
                activeFlag: true
              })
            }
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-slate-700"
          >
            Add Item
          </button>
        </div>

        {fields.map((field, index) => (
          <div key={field.id} className="rounded-2xl border border-border bg-slate-50 p-4">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Field label="Item Code">
                <input className={inputClass} {...register(`items.${index}.itemCode`)} />
              </Field>
              <Field label="Section">
                <input className={inputClass} {...register(`items.${index}.sectionName`)} />
              </Field>
              <Field label="Response Type">
                <select className={inputClass} {...register(`items.${index}.responseType`)}>
                  {["YES_NO", "YES_NO_NA", "TEXT", "NUMBER", "DATE", "SINGLE_SELECT", "MULTI_SELECT", "FILE_UPLOAD"].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Weight">
                <input type="number" className={inputClass} {...register(`items.${index}.weight`, { valueAsNumber: true })} />
              </Field>
              <Field label="Regulatory Mapping">
                <input className={inputClass} {...register(`items.${index}.regulatoryReference`)} />
              </Field>
              <Field label="Policy Mapping">
                <input className={inputClass} {...register(`items.${index}.policyReference`)} />
              </Field>
              <Field label="Display Order">
                <input type="number" className={inputClass} {...register(`items.${index}.displayOrder`, { valueAsNumber: true })} />
              </Field>
            </div>

            <div className="mt-4">
              <Field label="Item Text">
                <textarea className="min-h-24 w-full rounded-xl border border-border bg-white px-3 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200" {...register(`items.${index}.itemText`)} />
              </Field>
            </div>

            <div className="mt-4">
              <Field label="Guidance Text">
                <textarea className="min-h-20 w-full rounded-xl border border-border bg-white px-3 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200" {...register(`items.${index}.guidanceText`)} />
              </Field>
            </div>

            <div className="mt-4 flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" {...register(`items.${index}.mandatoryFlag`)} />
                Mandatory
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" {...register(`items.${index}.evidenceRequired`)} />
                Evidence Required
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" {...register(`items.${index}.activeFlag`)} />
                Active
              </label>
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {children}
    </div>
  );
}
