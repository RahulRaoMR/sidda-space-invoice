export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  role: "ADMIN";
};

type ApiError = { message?: string };

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  const body = (await response.json().catch(() => ({}))) as T & ApiError;
  if (!response.ok) {
    throw new Error(body.message || "Unable to connect to the server. Please try again.");
  }
  return body;
}

export const authApi = {
  signup: (input: { fullName: string; email: string; mobileNumber: string; password: string }) =>
    request<{ message: string }>("/api/auth/signup", { method: "POST", body: JSON.stringify(input) }),
  login: (input: { email: string; password: string; remember: boolean }) =>
    request<{ user: AuthUser }>("/api/auth/login", { method: "POST", body: JSON.stringify(input) }),
  logout: () => request<{ message: string }>("/api/auth/logout", { method: "POST" }),
  me: () => request<{ user: AuthUser }>("/api/auth/me"),
  updateProfile: (input: Pick<AuthUser, "fullName" | "mobileNumber">) =>
    request<{ user: AuthUser }>("/api/auth/me", { method: "PATCH", body: JSON.stringify(input) }),
};
