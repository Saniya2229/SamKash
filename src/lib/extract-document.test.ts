/** @jest-environment node */
import { MAX_DOCUMENT_CHARS } from "@/src/lib/attachments";
import { DocumentError, extractDocumentText } from "@/src/lib/extract-document";

const encode = (value: string) => new TextEncoder().encode(value);

describe("extractDocumentText", () => {
  it("reads plain text and tidies blank lines", async () => {
    const result = await extractDocumentText(
      "notes.txt",
      encode("one\r\n\r\n\r\n\r\ntwo  \n"),
    );
    expect(result).toEqual({ text: "one\n\ntwo", truncated: false });
  });

  it("reads markdown", async () => {
    const result = await extractDocumentText("a.md", encode("# Title"));
    expect(result.text).toBe("# Title");
  });

  it("cuts long text and flags it", async () => {
    const result = await extractDocumentText(
      "long.txt",
      encode("a".repeat(MAX_DOCUMENT_CHARS + 500)),
    );
    expect(result.text).toHaveLength(MAX_DOCUMENT_CHARS);
    expect(result.truncated).toBe(true);
  });

  it("rejects empty and binary files", async () => {
    await expect(extractDocumentText("e.txt", encode("  \n "))).rejects.toThrow(
      DocumentError,
    );
    await expect(
      extractDocumentText("b.txt", new Uint8Array([97, 0, 98])),
    ).rejects.toThrow(DocumentError);
  });

  it("rejects unsupported file types", async () => {
    await expect(extractDocumentText("a.xlsx", encode("x"))).rejects.toThrow(
      "not supported",
    );
  });
});
