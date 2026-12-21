import { db } from "@/src/lib/db";
import { updateWorkspace } from "./workspaces";

jest.mock("@/src/lib/db", () => ({
  db: { update: jest.fn() },
}));
jest.mock("@/src/lib/actions/ownership", () => ({
  getAuthenticatedUser: jest.fn().mockResolvedValue({ id: "user-1" }),
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const mockUpdate = db.update as jest.Mock;

function mockUpdateResult(rows: unknown[]) {
  mockUpdate.mockReturnValue({
    set: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnValue({
        returning: jest.fn().mockResolvedValue(rows),
      }),
    }),
  });
}

describe("updateWorkspace", () => {
  beforeEach(() => jest.clearAllMocks());

  it("reports failure when the workspace is not found or not owned", async () => {
    mockUpdateResult([]);

    const result = await updateWorkspace("ws-1", "New name");

    expect(result).toEqual({
      success: false,
      error: "Workspace not found or unauthorized",
    });
  });

  it("returns the updated workspace on success", async () => {
    mockUpdateResult([{ id: "ws-1", name: "New name" }]);

    const result = await updateWorkspace("ws-1", "New name");

    expect(result).toEqual({
      success: true,
      data: { id: "ws-1", name: "New name" },
    });
  });
});
