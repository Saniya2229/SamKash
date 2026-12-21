import {
  MAX_ATTACHMENTS,
  MAX_DOCUMENT_CHARS,
  MAX_IMAGE_DATA_URL_CHARS,
  MAX_IMAGE_TOTAL_DATA_URL_CHARS,
  MAX_IMAGES_PER_MESSAGE,
} from "@/src/lib/attachments";
import { z } from "zod";

const IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

const attachmentSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    kind: z.enum(["document", "image"]),
    text: z.string().max(MAX_DOCUMENT_CHARS).optional(),
    truncated: z.boolean().optional(),
    dataUrl: z.string().max(MAX_IMAGE_DATA_URL_CHARS).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.kind === "document" && !value.text?.trim()) {
      ctx.addIssue({ code: "custom", message: "Document has no text." });
    }
    if (value.kind === "image") {
      if (!value.dataUrl || !IMAGE_DATA_URL.test(value.dataUrl)) {
        ctx.addIssue({ code: "custom", message: "Invalid image." });
      }
    }
  });

/** The `attachments` list the browser sends in a chat run's forwardedProps. */
export const chatAttachmentsSchema = z
  .array(attachmentSchema)
  .max(MAX_ATTACHMENTS)
  .superRefine((items, ctx) => {
    const images = items.filter((item) => item.kind === "image");
    const total = images.reduce(
      (sum, item) => sum + (item.dataUrl?.length ?? 0),
      0,
    );
    if (
      images.length > MAX_IMAGES_PER_MESSAGE ||
      total > MAX_IMAGE_TOTAL_DATA_URL_CHARS
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Too many or too large images.",
      });
    }
  });
