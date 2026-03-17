import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, KeyRound, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";
import { z } from "zod";

import { useResetPasswordMutation } from "@/lib/api/modules/auth";

const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm your password")
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"]
  });

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token") ?? "";
  const resetPasswordMutation = useResetPasswordMutation();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitSuccessful }
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema)
  });

  const onSubmit = async (values: ResetPasswordValues) => {
    await resetPasswordMutation.mutateAsync({
      token: resetToken,
      password: values.password
    });
  };

  return (
    <div className="rounded-3xl border border-border bg-white p-8 shadow-soft">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-2xl bg-blue-100 p-3 text-blue-700">
          <KeyRound className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Reset password</h1>
          <p className="text-sm text-slate-500">Set a new secure password for your account</p>
        </div>
      </div>

      {isSubmitSuccessful ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          Your password has been updated successfully.
        </div>
      ) : !resetToken ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
          A valid reset token is required to update the password.
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="password">
              New password
            </label>
            <input
              id="password"
              type="password"
              className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              {...register("password")}
            />
            {errors.password ? <p className="text-sm text-rose-600">{errors.password.message}</p> : null}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="confirmPassword">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              type="password"
              className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword ? (
              <p className="text-sm text-rose-600">{errors.confirmPassword.message}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={resetPasswordMutation.isPending}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 font-medium text-primary-foreground"
          >
            {resetPasswordMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Update password
          </button>

          {resetPasswordMutation.isError ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {resetPasswordMutation.error instanceof Error
                  ? resetPasswordMutation.error.message
                  : "Unable to reset the password."}
              </span>
            </div>
          ) : null}
        </form>
      )}

      <Link className="mt-6 inline-flex text-sm font-medium text-blue-700 hover:text-blue-800" to="/login">
        Return to sign in
      </Link>
    </div>
  );
}
