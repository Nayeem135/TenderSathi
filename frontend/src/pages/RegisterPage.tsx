// RegisterPage: creates a user and their firm, then logs them in (FR-01).
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Building2, Lock, Mail } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import { ApiError, errorMessage, register as registerUser } from "../api";
import { useAuth } from "../auth";
import { registerSchema, type RegisterValues } from "../authSchemas";
import AuthShell from "../components/AuthShell";
import Button from "../components/Button";
import Field from "../components/Field";
import Message from "../components/Message";
import PasswordField from "../components/PasswordField";
import ServerAddress from "../components/ServerAddress";

// The backend names some fields differently from this form.
const SERVER_FIELD_NAMES: Record<string, keyof RegisterValues> = {
  firm_name: "firmName",
  email: "email",
  password: "password",
};

export default function RegisterPage() {
  const { token, login } = useAuth();
  const navigate = useNavigate();
  // The sign-up card on the website (LandingPage) sends what was typed there.
  const prefill = (useLocation().state ?? {}) as { email?: string; firmName?: string };

  const {
    register,
    handleSubmit,
    // watch("password") gives the password as it is typed, for the strength meter.
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firmName: prefill.firmName ?? "", email: prefill.email ?? "", password: "", confirm: "" },
  });

  if (token) {
    return <Navigate to="/dashboard" replace />;
  }

  async function onSubmit(values: RegisterValues) {
    try {
      await registerUser(values.email, values.password, values.firmName);
      // Registering does not log the user in, so do that now.
      await login(values.email, values.password);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        // The server can refuse a field too, for example
        // "An account with this email already exists". Show those under the
        // matching fields.
        for (const [serverName, message] of Object.entries(error.fieldErrors)) {
          const field = SERVER_FIELD_NAMES[serverName];
          if (field) setError(field, { type: "server", message });
        }
      }
      setError("root.server", { message: errorMessage(error) });
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Register your firm to start checking tenders. Turnover, licences and past contracts can be added later."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-accent hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {/* Android app only: which backend to use. */}
      <ServerAddress />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Message kind="error">{errors.root?.server?.message}</Message>

        <Field
          label="Firm name"
          icon={<Building2 className="size-4" />}
          autoComplete="organization"
          placeholder="Rahman Builders Ltd."
          {...register("firmName")}
          error={errors.firmName?.message}
        />
        <Field
          label="Email"
          icon={<Mail className="size-4" />}
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          {...register("email")}
          error={errors.email?.message}
        />
        <PasswordField
          label="Password"
          icon={<Lock className="size-4" />}
          autoComplete="new-password"
          {...register("password")}
          error={errors.password?.message}
          hint="At least 8 characters, with a letter and a digit."
          strengthOf={watch("password")}
        />
        <PasswordField
          label="Confirm password"
          icon={<Lock className="size-4" />}
          autoComplete="new-password"
          {...register("confirm")}
          error={errors.confirm?.message}
        />

        <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-center text-xs text-fg-4">
          Free to use. We only use your email to sign you in.
        </p>
      </form>
    </AuthShell>
  );
}
