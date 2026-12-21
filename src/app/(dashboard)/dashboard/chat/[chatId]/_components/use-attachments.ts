"use client";

import {
  MAX_ATTACHMENTS,
  MAX_DOCUMENT_BYTES,
  MAX_IMAGES_PER_MESSAGE,
  MAX_IMAGE_DATA_URL_CHARS,
  MAX_IMAGE_EDGE_PX,
  MAX_IMAGE_SOURCE_BYTES,
  MAX_IMAGE_TOTAL_DATA_URL_CHARS,
  isDocumentName,
  isImageType,
  type ChatAttachment,
} from "@/src/lib/attachments";
import * as React from "react";
import { toast } from "sonner";

export interface PendingAttachment {
  id: string;
  name: string;
  kind: "document" | "image";
  status: "reading" | "ready";
  text?: string;
  truncated?: boolean;
  dataUrl?: string;
}

const UPLOAD_URL = "/api/chat/attachments";

/** Shrinks a photo in the browser so it is small enough to send. */
async function shrinkImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(
      1,
      MAX_IMAGE_EDGE_PX / Math.max(bitmap.width, bitmap.height),
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available.");

    // JPEG has no transparency, so draw on white first.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);

    for (const quality of [0.85, 0.7, 0.55]) {
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      if (dataUrl.length <= MAX_IMAGE_DATA_URL_CHARS) return dataUrl;
    }
    throw new Error("Image is too large.");
  } finally {
    bitmap.close();
  }
}

async function readDocument(file: File) {
  const body = new FormData();
  body.append("file", file);

  const response = await fetch(UPLOAD_URL, { method: "POST", body });
  const data = (await response.json().catch(() => null)) as {
    error?: string;
    text?: string;
    truncated?: boolean;
  } | null;

  if (!response.ok || !data?.text) {
    throw new Error(data?.error ?? "This file could not be read.");
  }
  return { text: data.text, truncated: Boolean(data.truncated) };
}

/** The files waiting to be sent with the next message. */
export function useAttachments() {
  const [items, setItems] = React.useState<PendingAttachment[]>([]);
  const itemsRef = React.useRef<PendingAttachment[]>([]);

  const commit = React.useCallback(
    (next: (current: PendingAttachment[]) => PendingAttachment[]) => {
      itemsRef.current = next(itemsRef.current);
      setItems(itemsRef.current);
    },
    [],
  );

  const addFiles = React.useCallback(
    (fileList: FileList | File[]) => {
      for (const file of Array.from(fileList)) {
        if (itemsRef.current.length >= MAX_ATTACHMENTS) {
          toast.error(`You can attach up to ${MAX_ATTACHMENTS} files.`);
          break;
        }

        const isImage = isImageType(file.type);
        const isDocument = isDocumentName(file.name);

        if (!isImage && !isDocument) {
          toast.error(`${file.name}: only PDF, DOCX, TXT, MD and images work.`);
          continue;
        }
        if (isDocument && file.size > MAX_DOCUMENT_BYTES) {
          toast.error(`${file.name} is larger than 4 MB.`);
          continue;
        }
        if (isImage && file.size > MAX_IMAGE_SOURCE_BYTES) {
          toast.error(`${file.name} is larger than 15 MB.`);
          continue;
        }
        if (
          isImage &&
          itemsRef.current.filter((item) => item.kind === "image").length >=
            MAX_IMAGES_PER_MESSAGE
        ) {
          toast.error(`You can attach up to ${MAX_IMAGES_PER_MESSAGE} images.`);
          continue;
        }

        const id = crypto.randomUUID();
        const name = file.name || (isImage ? "image" : "file");
        commit((current) => [
          ...current,
          {
            id,
            name,
            kind: isImage ? "image" : "document",
            status: "reading",
          },
        ]);

        void (async () => {
          try {
            if (isImage) {
              const dataUrl = await shrinkImage(file);
              const total =
                itemsRef.current.reduce(
                  (sum, item) => sum + (item.dataUrl?.length ?? 0),
                  0,
                ) + dataUrl.length;
              if (total > MAX_IMAGE_TOTAL_DATA_URL_CHARS) {
                throw new Error("These images are too large together.");
              }
              commit((current) =>
                current.map((item) =>
                  item.id === id ? { ...item, status: "ready", dataUrl } : item,
                ),
              );
            } else {
              const { text, truncated } = await readDocument(file);
              commit((current) =>
                current.map((item) =>
                  item.id === id
                    ? { ...item, status: "ready", text, truncated }
                    : item,
                ),
              );
            }
          } catch (error) {
            // Skip silently if the person already removed it.
            if (!itemsRef.current.some((item) => item.id === id)) return;
            commit((current) => current.filter((item) => item.id !== id));
            toast.error(
              `${name}: ${
                error instanceof Error && error.message
                  ? error.message
                  : "could not be read."
              }`,
            );
          }
        })();
      }
    },
    [commit],
  );

  const remove = React.useCallback(
    (id: string) =>
      commit((current) => current.filter((item) => item.id !== id)),
    [commit],
  );

  const clear = React.useCallback(() => commit(() => []), [commit]);

  const restore = React.useCallback(
    (previous: PendingAttachment[]) => commit(() => previous),
    [commit],
  );

  const isReading = items.some((item) => item.status === "reading");

  /** The ready files, in the shape the chat route expects. */
  const toPayload = React.useCallback((): ChatAttachment[] => {
    return itemsRef.current
      .filter((item) => item.status === "ready")
      .map(({ name, kind, text, truncated, dataUrl }) => ({
        name,
        kind,
        ...(text ? { text } : {}),
        ...(truncated ? { truncated } : {}),
        ...(dataUrl ? { dataUrl } : {}),
      }));
  }, []);

  return { items, isReading, addFiles, remove, clear, restore, toPayload };
}
