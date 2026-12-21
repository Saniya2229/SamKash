import { MAX_DOCUMENT_CHARS, fileExtension } from "@/src/lib/attachments";

export class DocumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocumentError";
  }
}

interface ExtractedDocument {
  text: string;
  truncated: boolean;
}

function tidy(raw: string): ExtractedDocument {
  const cleaned = raw
    .replace(/\r\n?/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!cleaned) {
    throw new DocumentError(
      "No readable text found. A scanned PDF or an image-only file can't be read.",
    );
  }

  return cleaned.length > MAX_DOCUMENT_CHARS
    ? { text: cleaned.slice(0, MAX_DOCUMENT_CHARS), truncated: true }
    : { text: cleaned, truncated: false };
}

async function readPdf(bytes: Uint8Array): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: true });
  return Array.isArray(text) ? text.join("\n\n") : text;
}

async function readDocx(bytes: Uint8Array): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
  return result.value;
}

/** Pulls plain text out of a PDF, DOCX, TXT or MD file. */
export async function extractDocumentText(
  name: string,
  bytes: Uint8Array,
): Promise<ExtractedDocument> {
  const extension = fileExtension(name);

  try {
    if (extension === "pdf") return tidy(await readPdf(bytes));
    if (extension === "docx") return tidy(await readDocx(bytes));

    if (extension === "txt" || extension === "md") {
      const decoded = new TextDecoder("utf-8").decode(bytes);
      if (decoded.includes("\u0000")) {
        throw new DocumentError("This file doesn't look like plain text.");
      }
      return tidy(decoded);
    }
  } catch (error) {
    if (error instanceof DocumentError) throw error;
    console.error("Document extraction failed:", error);
    throw new DocumentError(
      "This file could not be read. It may be damaged or password protected.",
    );
  }

  throw new DocumentError("This file type is not supported.");
}
