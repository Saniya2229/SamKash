/** @jest-environment node */
import { db } from "@/src/lib/db";
import { getAuthenticatedUser } from "./ownership";
import { getPrompts } from "./prompts";

jest.mock("@/src/lib/db", () => ({
  db: { query: { prompts: { findMany: jest.fn() } } },
}));
jest.mock("./ownership", () => ({
  getAuthenticatedUser: jest.fn(),
  assertWorkspaceOwner: jest.fn(),
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const findMany = jest.mocked(db.query.prompts.findMany);

describe("getPrompts", () => {
  beforeEach(() => {
    jest.mocked(getAuthenticatedUser).mockResolvedValue({ id: "u1" } as never);
  });

  it("returns the saved prompts", async () => {
    findMany.mockResolvedValue([]);
    await expect(getPrompts()).resolves.toEqual([]);
  });

  it("throws, instead of returning an empty list, when the query fails", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    findMany.mockRejectedValue(new Error("db down"));
    await expect(getPrompts()).rejects.toThrow("Failed to load prompts");
  });
});
