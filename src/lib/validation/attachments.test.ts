import { chatAttachmentsSchema } from "@/src/lib/validation/attachments";

const png = "data:image/png;base64,iVBORw0KGgo=";

describe("chatAttachmentsSchema", () => {
  it("accepts documents and images", () => {
    const result = chatAttachmentsSchema.safeParse([
      { name: "a.pdf", kind: "document", text: "hello" },
      { name: "p.png", kind: "image", dataUrl: png },
    ]);
    expect(result.success).toBe(true);
  });

  it("rejects a document without text", () => {
    expect(
      chatAttachmentsSchema.safeParse([{ name: "a.pdf", kind: "document" }])
        .success,
    ).toBe(false);
  });

  it("rejects an image that is not a safe data URL", () => {
    expect(
      chatAttachmentsSchema.safeParse([
        { name: "x.png", kind: "image", dataUrl: "https://evil.test/x.png" },
      ]).success,
    ).toBe(false);
    expect(
      chatAttachmentsSchema.safeParse([
        {
          name: "x.svg",
          kind: "image",
          dataUrl: "data:image/svg+xml;base64,AAAA",
        },
      ]).success,
    ).toBe(false);
  });

  it("rejects more than 5 files and more than 3 images", () => {
    const doc = { name: "a.txt", kind: "document", text: "x" };
    expect(chatAttachmentsSchema.safeParse(Array(6).fill(doc)).success).toBe(
      false,
    );
    const img = { name: "p.png", kind: "image", dataUrl: png };
    expect(chatAttachmentsSchema.safeParse(Array(4).fill(img)).success).toBe(
      false,
    );
  });
});
