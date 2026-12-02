const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const mobilePattern = /^[6-9]\d{9}$/;

export function isValidEmail(value: string) {
  return emailPattern.test(value.trim());
}

export function isValidMobileNumber(value: string) {
  const normalized = value.replace(/[\s()-]/g, "");
  return mobilePattern.test(normalized);
}
