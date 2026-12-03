export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  role: "ADMIN" | "MEMBER";
  isOwner: boolean;
  isInternal?: boolean;
};

export type AccountInput = { fullName: string; email: string; mobileNumber: string; password: string };

export type OrganizationDetails = {
  name: string;
  address: string;
  email: string;
  phone: string;
  gstin: string;
  msme: string;
  website: string;
  version: number;
};

type AccountContact = Pick<AuthUser, "id" | "fullName" | "email" | "mobileNumber">;

export type AccessRequests = {
  signups: (AccountContact & { createdAt: string })[];
  approved: (AccountContact & Pick<AuthUser, "role" | "isOwner">)[];
  resets: { userId: string; user: { fullName: string; email: string }; requestedAt: string; expiresAt: string | null }[];
};

export type LoginEvent = {
  id: number;
  signedInAt: string;
  user: Pick<AuthUser, "fullName" | "email"> | null;
};

export type LoginHistoryPage = { events: LoginEvent[]; nextCursor: number | null };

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
  ownerSetupStatus: () => request<{ required: boolean }>("/api/auth/owner-setup"),
  setupOwner: (input: AccountInput) =>
    request<{ user: AuthUser }>("/api/auth/owner-setup", { method: "POST", body: JSON.stringify(input) }),
  signup: (input: AccountInput) =>
    request<{ message: string }>("/api/auth/signup", { method: "POST", body: JSON.stringify(input) }),
  login: (input: { email: string; password: string; remember: boolean }) =>
    request<{ user: AuthUser }>("/api/auth/login", { method: "POST", body: JSON.stringify(input) }),
  loginLocalDeveloper: (input: { email: string; password: string; remember: boolean }) =>
    request<{ user: AuthUser }>("/api/local-developer-login", { method: "POST", body: JSON.stringify(input) }),
  logout: () => request<{ message: string }>("/api/auth/logout", { method: "POST" }),
  me: () => request<{ user: AuthUser }>("/api/auth/me"),
  updateProfile: (input: Pick<AuthUser, "fullName" | "mobileNumber">) =>
    request<{ user: AuthUser }>("/api/auth/me", { method: "PATCH", body: JSON.stringify(input) }),
  organization: () => request<{ organization: OrganizationDetails }>("/api/auth/organization"),
  updateOrganization: (input: OrganizationDetails) =>
    request<{ organization: OrganizationDetails }>("/api/auth/organization", { method: "PUT", body: JSON.stringify(input) }),
  requestReset: (email: string) =>
    request<{ message: string }>("/api/auth/password/request", { method: "POST", body: JSON.stringify({ email }) }),
  resetPassword: (input: { email: string; code: string; password: string }) =>
    request<{ message: string }>("/api/auth/password/reset", { method: "POST", body: JSON.stringify(input) }),
  accessRequests: () => request<AccessRequests>("/api/auth/access"),
  loginHistory: (before?: number) => request<LoginHistoryPage>(
    "/api/auth/login-history" + (before === undefined ? "" : "?before=" + before),
  ),
  createWorkspaceAccount: (input: Pick<AuthUser, "fullName" | "email" | "mobileNumber" | "role">) =>
    request<{ code: string; expiresAt: string }>("/api/auth/access/accounts", { method: "POST", body: JSON.stringify(input) }),
  approveSignup: (id: string) =>
    request<void>("/api/auth/access/signups/" + id + "/approve", { method: "POST" }),
  deleteAccount: (id: string) =>
    request<void>("/api/auth/access/accounts/" + id, { method: "DELETE" }),
  resetRegisteredUsers: (input: { password: string; confirmation: string }) =>
    request<void>("/api/auth/access/reset-users", { method: "POST", body: JSON.stringify(input) }),
  issueResetCode: (id: string) =>
    request<{ code: string; expiresAt: string }>("/api/auth/access/resets/" + id + "/issue", { method: "POST" }),
};
