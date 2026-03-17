const sensitiveKeys = [
  "password",
  "passwordHash",
  "token",
  "accessToken",
  "refreshToken",
  "authorization",
  "secret"
];

export function maskSensitiveValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => maskSensitiveValue(item));
  }

  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).reduce<Record<string, unknown>>((acc, [key, current]) => {
      if (sensitiveKeys.some((sensitiveKey) => key.toLowerCase().includes(sensitiveKey.toLowerCase()))) {
        acc[key] = "[REDACTED]";
        return acc;
      }

      acc[key] = maskSensitiveValue(current);
      return acc;
    }, {});
  }

  return value;
}

export function safeParseJson(value: unknown) {
  return value ? maskSensitiveValue(value) : null;
}
