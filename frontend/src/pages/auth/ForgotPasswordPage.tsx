import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";

import { useForgotPasswordMutation } from "@/lib/api/modules/auth";

const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email address")
});

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const forgotPasswordMutation = useForgotPasswordMutation();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitSuccessful }
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: ""
    }
  });

  const onSubmit = async (values: ForgotPasswordValues) => {
    await forgotPasswordMutation.mutateAsync(values);
  };

  return (
    <div className="rounded-3xl border border-border bg-white p-8 shadow-soft">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
          <Mail className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Forgot password</h1>
          <p className="text-sm text-slate-500">Request a password reset link for your account</p>
        </div>
      </div>

      {isSubmitSuccessful ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          If the email exists in the system, a reset link will be sent to the registered address.
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="email">
              Registered email
            </label>
            <input
              id="email"
              className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              {...register("email")}
            />
            {errors.email ? <p className="text-sm text-rose-600">{errors.email.message}</p> : null}
          </div>

          <button
            type="submit"
            disabled={forgotPasswordMutation.isPending}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 font-medium text-primary-foreground"
          >
            {forgotPasswordMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Send reset link
          </button>

          {forgotPasswordMutation.isError ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {forgotPasswordMutation.error instanceof Error
                  ? forgotPasswordMutation.error.message
                  : "Unable to process the reset request."}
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
