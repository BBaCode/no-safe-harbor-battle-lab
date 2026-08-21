export function getAllowedGitHubIds() {
  return new Set(
    (process.env.ALLOWED_GITHUB_IDS ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean),
  );
}

export function isAllowedGitHubId(id: unknown): id is string {
  return typeof id === "string" && getAllowedGitHubIds().has(id);
}
