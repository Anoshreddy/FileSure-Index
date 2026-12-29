const TOKEN_ALIASES: Record<string, string> = {
  ltd: "limited",
  pvt: "private",
};

export function normalizeName(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[()]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => TOKEN_ALIASES[token] ?? token)
    .join(" ");
}

export function tokenize(value: string): string[] {
  return normalizeName(value).split(" ").filter(Boolean);
}

export function normalizeCompanyNumber(value: string): string {
  return value.normalize("NFKC").toUpperCase().replace(/[\s-]/g, "");
}

export function isIdentifierLike(value: string): boolean {
  const normalized = normalizeCompanyNumber(value);

  return (
    normalized.startsWith("U") &&
    /\d/.test(normalized) &&
    (normalized.length >= 8 ||
      normalized.includes("PTC") ||
      normalized.includes("PLC"))
  );
}
