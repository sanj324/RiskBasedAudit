import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";

import { useLoginMutation } from "@/lib/api/modules/auth";

const loginSchema = z.object({
  username: z.string().min(3, "Username is required"),
  password: z.string().min(8, "Password is required")
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: ""
    }
  });

  const onSubmit = async (values: LoginFormValues) => {
    await loginMutation.mutateAsync(values);

    const redirectTo =
      (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/dashboard";
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="rounded-3xl border border-border bg-white p-8 shadow-soft">
      <div className="mb-8 flex items-center gap-3">
        <div className="rounded-2xl bg-blue-100 p-3 text-blue-700">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Sign in</h1>
          <p className="text-sm text-slate-500">Access your audit and compliance workspace</p>
        </div>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            {...register("username")}
          />
          {errors.username ? <p className="text-sm text-rose-600">{errors.username.message}</p> : null}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="h-11 w-full rounded-xl border border-border px-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            {...register("password")}
          />
          {errors.password ? <p className="text-sm text-rose-600">{errors.password.message}</p> : null}
        </div>

        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">Use your assigned bank credentials.</p>
          <Link className="text-sm font-medium text-blue-700 hover:text-blue-800" to="/forgot-password">
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || loginMutation.isPending}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 font-medium text-primary-foreground transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting || loginMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          <span>Continue</span>
        </button>

        {loginMutation.isError ? (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{loginMutation.error instanceof Error ? loginMutation.error.message : "Unable to sign in."}</span>
          </div>
        ) : null}
      </form>
    </div>
  );
}
