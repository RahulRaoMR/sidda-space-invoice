import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/PasswordField";
import { TextField } from "../components/TextField";
import { isValidEmail, isValidMobileNumber } from "../validation/authValidation";
import { authApi } from "../api/authApi";
import { useAuth } from "../context/AuthContext";
import { rememberWorkspaceVisit } from "../workspaceHistory";

type SignUpValues = {
  fullName: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
};

type SignUpErrors = Partial<Record<keyof SignUpValues, string>>;

const initialValues: SignUpValues = {
  fullName: "",
  email: "",
  mobile: "",
  password: "",
  confirmPassword: "",
};

export function SignUpPage({ ownerSetup = false }: { ownerSetup?: boolean }) {
  const [values, setValues] = useState<SignUpValues>(initialValues);
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { setupOwner } = useAuth();

  const validate = (currentValues: SignUpValues) => {
    const nextErrors: SignUpErrors = {};

    if (!currentValues.fullName.trim()) {
      nextErrors.fullName = "Full name is required.";
    }

    if (!currentValues.email.trim()) {
      nextErrors.email = "Email address is required.";
    } else if (!isValidEmail(currentValues.email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!currentValues.mobile.trim()) {
      nextErrors.mobile = "Mobile number is required.";
    } else if (!isValidMobileNumber(currentValues.mobile)) {
      nextErrors.mobile = "Enter a valid mobile number.";
    }

    if (!currentValues.password) {
      nextErrors.password = "Password is required.";
    } else if (currentValues.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }

    if (!currentValues.confirmPassword) {
      nextErrors.confirmPassword = "Confirm password is required.";
    } else if (currentValues.confirmPassword !== currentValues.password) {
      nextErrors.confirmPassword = "Passwords must match.";
    }

    return nextErrors;
  };

  const updateField = <Field extends keyof SignUpValues>(field: Field, value: SignUpValues[Field]) => {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);

    if (touched[field]) {
      setErrors(validate(nextValues));
    }
  };

  const markTouched = (field: keyof SignUpValues) => {
    setTouched((current) => ({ ...current, [field]: true }));
    setErrors(validate(values));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(values);
    setTouched({
      fullName: true,
      email: true,
      mobile: true,
      password: true,
      confirmPassword: true,
    });
    setErrors(nextErrors);
    setServerError("");

    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const details = {
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        mobileNumber: values.mobile,
        password: values.password,
      };
      if (ownerSetup) {
        await setupOwner(details);
        navigate("/dashboard", { replace: true });
        return;
      }
      const result = await authApi.signup(details);
      rememberWorkspaceVisit("account");
      navigate("/login", { replace: true, state: { successMessage: result.message } });
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Unable to create your account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-title-block">
        <h1>{ownerSetup ? "Owner Login" : "Create Account"}</h1>
        <p>{ownerSetup ? "Set up the Sidda Space owner account to open your dashboard." : "The owner or an administrator must approve your account before you can log in."}</p>
      </div>

      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        {serverError && <p className="form-message form-error" role="alert">{serverError}</p>}
        <TextField
          id="signup-full-name"
          name="fullName"
          label="Full Name"
          autoComplete="name"
          value={values.fullName}
          error={touched.fullName ? errors.fullName : undefined}
          onBlur={() => markTouched("fullName")}
          onChange={(value) => updateField("fullName", value)}
        />

        <TextField
          id="signup-email"
          name="email"
          label="Email Address"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={values.email}
          error={touched.email ? errors.email : undefined}
          onBlur={() => markTouched("email")}
          onChange={(value) => updateField("email", value)}
        />

        <TextField
          id="signup-mobile"
          name="mobile"
          label="Mobile Number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={values.mobile}
          error={touched.mobile ? errors.mobile : undefined}
          onBlur={() => markTouched("mobile")}
          onChange={(value) => updateField("mobile", value)}
        />

        <PasswordField
          id="signup-password"
          name="password"
          label="Password"
          autoComplete="new-password"
          value={values.password}
          error={touched.password ? errors.password : undefined}
          onBlur={() => markTouched("password")}
          onChange={(value) => updateField("password", value)}
        />

        <PasswordField
          id="signup-confirm-password"
          name="confirmPassword"
          label="Confirm Password"
          autoComplete="new-password"
          value={values.confirmPassword}
          error={touched.confirmPassword ? errors.confirmPassword : undefined}
          onBlur={() => markTouched("confirmPassword")}
          onChange={(value) => updateField("confirmPassword", value)}
        />

        <button type="submit" className="primary-button" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : ownerSetup ? "Set Up Owner Account" : "Create Account"}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </AuthLayout>
  );
}
