import { db } from "@/src/lib/db";
import { updateProfile } from "./user";

jest.mock("@/src/lib/db", () => ({
  db: {
    query: { profiles: { findFirst: jest.fn() } },
    update: jest.fn(),
    insert: jest.fn(),
  },
}));
jest.mock("@/src/lib/actions/ownership", () => ({
  getAuthenticatedUser: jest.fn().mockResolvedValue({ id: "user-1" }),
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const mockFindFirst = db.query.profiles.findFirst as jest.Mock;
const mockUpdate = db.update as jest.Mock;

describe("updateProfile avatar url", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindFirst.mockResolvedValue({ id: "user-1", avatarUrl: null });
    mockUpdate.mockReturnValue({
      set: jest
        .fn()
        .mockReturnValue({ where: jest.fn().mockResolvedValue([]) }),
    });
  });

  it("rejects a photo url that is not http(s)", async () => {
    const result = await updateProfile({
      fullName: "Lily",
      avatarUrl: "javascript:alert(1)",
    });

    expect(result).toEqual({
      success: false,
      error: "Invalid profile photo URL",
    });
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("accepts an https photo url", async () => {
    const result = await updateProfile({
      fullName: "Lily",
      avatarUrl: "https://example.supabase.co/storage/v1/object/public/a.png",
    });

    expect(result).toEqual({ success: true });
    expect(mockUpdate).toHaveBeenCalled();
  });

  it("still saves when no photo url is given", async () => {
    const result = await updateProfile({ fullName: "Lily" });

    expect(result).toEqual({ success: true });
  });
});
