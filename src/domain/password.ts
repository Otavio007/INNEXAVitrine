const checks = {
  length: (value: string) => Array.from(value).length >= 8,
  uppercase: (value: string) => /[A-Z]/.test(value),
  lowercase: (value: string) => /[a-z]/.test(value),
  number: (value: string) => /[0-9]/.test(value),
  symbol: (value: string) =>
    /[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/.test(value),
};

export function assessPassword(value: string) {
  const requirements = Object.entries(checks).map(([key, check]) => ({
    key: key as keyof typeof checks,
    met: check(value),
  }));
  const met = requirements.filter((requirement) => requirement.met).length;
  const valid = met === requirements.length;
  const length = Array.from(value).length;
  const level = !valid ? 0 : length >= 16 ? 3 : length >= 12 ? 2 : 1;
  return {
    requirements,
    valid,
    level,
    progress: valid ? (level + 2) / 5 : met / 8,
  };
}

export function requireStrongPassword(value: string) {
  if (!assessPassword(value).valid)
    throw new Error(
      "Use pelo menos 8 caracteres, com maiúscula, minúscula, número e símbolo.",
    );
}
