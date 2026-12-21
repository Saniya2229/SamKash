/**
 * Shared rules for files attached to a chat message. Used by both the browser
 * (to check files before sending) and the server (which checks again).
 */

export const MAX_ATTACHMENTS = 5;
/** Documents are uploaded to the server (Vercel allows ~4.5 MB per request). */
export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;
/** Images are shrunk in the browser first, so a big phone photo is fine. */
export const MAX_IMAGE_SOURCE_BYTES = 15 * 1024 * 1024;
export const MAX_IMAGE_EDGE_PX = 1600;
export const MAX_IMAGES_PER_MESSAGE = 3;
/** Size of one shrunk image, as a base64 data URL string. */
export const MAX_IMAGE_DATA_URL_CHARS = 1_200_000;
export const MAX_IMAGE_TOTAL_DATA_URL_CHARS = 3_000_000;

/** Text kept from one document, and from all documents in a chat's prompt. */
export const MAX_DOCUMENT_CHARS = 8_000;
export const MAX_CONTEXT_CHARS = 10_000;
/** Earlier messages sent along with a new one. */
export const MAX_HISTORY_CHARS = 12_000;
/** If Groq still says the request is too big, retry with these smaller sizes. */
export const TIGHT_CONTEXT_CHARS = 3_000;
export const TIGHT_HISTORY_CHARS = 3_000;

const DOCUMENT_EXTENSIONS = ["pdf", "docx", "txt", "md"] as const;
const IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"];

export const ATTACH_ACCEPT = [
  ...DOCUMENT_EXTENSIONS.map((ext) => `.${ext}`),
  ...IMAGE_MIME_TYPES,
].join(",");

export const DEFAULT_FILE_PROMPT = "Please read the attached file(s).";

/** What is saved with a message. Images are not stored, only their name. */
export interface StoredAttachment {
  name: string;
  kind: "document" | "image";
  text?: string;
  truncated?: boolean;
}

/** What the browser sends with a chat run. */
export interface ChatAttachment extends StoredAttachment {
  dataUrl?: string;
}

export function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

export function isDocumentName(name: string): boolean {
  return (DOCUMENT_EXTENSIONS as readonly string[]).includes(
    fileExtension(name),
  );
}

export function isImageType(type: string): boolean {
  return IMAGE_MIME_TYPES.includes(type);
}
