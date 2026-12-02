import { useState } from "react";

type PasswordFieldProps = {
  id: string;
  label: string;
  name: string;
  value: string;
  error?: string;
  autoComplete?: string;
  onBlur: () => void;
  onChange: (value: string) => void;
};

export function PasswordField({
  id,
  label,
  name,
  value,
  error,
  autoComplete,
  onBlur,
  onChange,
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="field-group">
      <label htmlFor={id}>{label}</label>
      <div className={`password-control${error ? " input-error" : ""}`}>
        <input
          id={id}
          name={name}
          type={isVisible ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onBlur={onBlur}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="icon-button"
          aria-label={isVisible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          onClick={() => setIsVisible((current) => !current)}
        >
          {isVisible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-hidden="true">
      <path d="M2.1 12s3.4-6.2 9.9-6.2S21.9 12 21.9 12 18.5 18.2 12 18.2 2.1 12 2.1 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-hidden="true">
      <path d="M3 3l18 18" />
      <path d="M10.6 5.9A10.4 10.4 0 0 1 12 5.8c6.5 0 9.9 6.2 9.9 6.2a16.4 16.4 0 0 1-3.2 3.9" />
      <path d="M6.4 6.9A16.2 16.2 0 0 0 2.1 12s3.4 6.2 9.9 6.2a10.5 10.5 0 0 0 4-.8" />
      <path d="M10.1 10.1a3 3 0 0 0 3.8 3.8" />
    </svg>
  );
}
