const internalAccountPrefix = "developer-";
const internalAccountDomain = "@example.invalid";

export function isInternalAccount(email: string) {
  return email.startsWith(internalAccountPrefix) && email.endsWith(internalAccountDomain);
}

export const workspaceAccount = {
  NOT: { email: { startsWith: internalAccountPrefix, endsWith: internalAccountDomain } },
} as const;
