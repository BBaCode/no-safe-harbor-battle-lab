import { afterEach, describe, expect, it } from "vitest";
import { getAllowedGitHubIds, isAllowedGitHubId } from "@/lib/auth/authorization";

const originalAllowedIds = process.env.ALLOWED_GITHUB_IDS;

afterEach(() => {
  if (originalAllowedIds === undefined) delete process.env.ALLOWED_GITHUB_IDS;
  else process.env.ALLOWED_GITHUB_IDS = originalAllowedIds;
});

describe("GitHub account authorization", () => {
  it("allows only exact IDs from the configured list", () => {
    process.env.ALLOWED_GITHUB_IDS = "98423951, 57928802";

    expect(isAllowedGitHubId("98423951")).toBe(true);
    expect(isAllowedGitHubId("57928802")).toBe(true);
    expect(isAllowedGitHubId("12345678")).toBe(false);
    expect(isAllowedGitHubId(98423951)).toBe(false);
  });

  it("fails closed when the allowlist is missing", () => {
    delete process.env.ALLOWED_GITHUB_IDS;

    expect(getAllowedGitHubIds().size).toBe(0);
    expect(isAllowedGitHubId("98423951")).toBe(false);
  });
});
