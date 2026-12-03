/// <reference types="vite/client" />
import { FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/PasswordField";
import { TextField } from "../components/TextField";
import { isValidEmail } from "../validation/authValidation";
import { useAuth } from "../context/AuthContext";
import { authApi } from "../api/authApi";

type LoginValues = {
  email: string;
  password: string;
  remember: boolean;
};

type LoginErrors = Partial<Record<keyof Pick<LoginValues, "email" | "password">, string>>;

const initialValues: LoginValues = {
  email: "",
  password: "",
  remember: false,
};

export function LoginPage() {
  const [values, setValues] = useState<LoginValues>(initialValues);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = (location.state as { successMessage?: string } | null)?.successMessage;
  const loopback = ["127.0.0.1", "localhost"].includes(window.location.hostname);
  const developerWorkspace = loopback && document.querySelector('meta[name="sidda-local-developer"]')?.getAttribute("content") === "true";
  const acceptsDeveloperNumber = developerWorkspace || (import.meta.env.DEV && loopback);
  const isDeveloperNumber = (value: string) => acceptsDeveloperNumber && /^\d{4}$/.test(value.trim());

  const validate = (currentValues: LoginValues) => {
    const nextErrors: LoginErrors = {};

    if (!currentValues.email.trim()) {
      nextErrors.email = "Email address is required.";
    } else if (!isValidEmail(currentValues.email) && !isDeveloperNumber(currentValues.email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!currentValues.password) {
      nextErrors.password = "Password is required.";
    }

    return nextErrors;
  };

  const updateField = <Field extends keyof LoginValues>(field: Field, value: LoginValues[Field]) => {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);

    if (touched[field]) {
      setErrors(validate(nextValues));
    }
  };

  const markTouched = (field: keyof LoginValues) => {
    setTouched((current) => ({ ...current, [field]: true }));
    setErrors(validate(values));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(values);
    setTouched({ email: true, password: true });
    setErrors(nextErrors);
    setServerError("");

    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const developerNumber = isDeveloperNumber(values.email);
      const email = values.email.trim();
      if (developerNumber && !developerWorkspace) {
        await authApi.loginLocalDeveloper({ email, password: values.password, remember: values.remember });
        window.location.assign("http://" + window.location.hostname + ":5174/dashboard");
        return;
      }
      await login(email, values.password, values.remember);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Unable to log in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (location.hash === "#forgot-password") return <Navigate to="/forgot-password" replace />;

  return (
    <AuthLayout>
      <div className="auth-title-block">
        <h1>Welcome Back</h1>
        <p>Access your Sidda Space quotation and invoice workspace.</p>
      </div>

      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        {successMessage && <p className="form-message form-success" role="status">{successMessage}</p>}
        {serverError && <p className="form-message form-error" role="alert">{serverError}</p>}
        <TextField
          id="login-email"
          name="email"
          label="Email Address"
          type={acceptsDeveloperNumber ? "text" : "email"}
          inputMode={acceptsDeveloperNumber ? "text" : "email"}
          autoComplete="username"
          value={values.email}
          error={touched.email ? errors.email : undefined}
          onBlur={() => markTouched("email")}
          onChange={(value) => updateField("email", value)}
        />

        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          autoComplete="current-password"
          value={values.password}
          error={touched.password ? errors.password : undefined}
          onBlur={() => markTouched("password")}
          onChange={(value) => updateField("password", value)}
        />

        <div className="form-options">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={values.remember}
              onChange={(event) => updateField("remember", event.target.checked)}
            />
            <span>Remember me</span>
          </label>
          <Link to="/forgot-password">Forgot Password</Link>
        </div>

        <button type="submit" className="primary-button" disabled={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Login"}
        </button>
      </form>

      <p className="auth-switch">
        Don't have an account? <Link to="/signup">Sign Up</Link>
      </p>
    </AuthLayout>
  );
}
