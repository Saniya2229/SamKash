import { getAuthenticatedUser } from "@/src/lib/actions/ownership";
import { MAX_DOCUMENT_BYTES, isDocumentName } from "@/src/lib/attachments";
import { AuthError } from "@/src/lib/error";
import { DocumentError, extractDocumentText } from "@/src/lib/extract-document";
import { NextResponse } from "next/server";

/** Reads one uploaded document and returns its text. Nothing is stored here. */
export async function POST(req: Request) {
  try {
    await getAuthenticatedUser();
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: "Please sign in again." },
        { status: 401 },
      );
    }
    console.error("Attachment auth check failed:", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 },
    );
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return NextResponse.json(
      { error: "Could not read the upload." },
      { status: 400 },
    );
  }

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No file received." }, { status: 400 });
  }

  const name = file.name.trim().slice(0, 200) || "file";

  if (!isDocumentName(name)) {
    return NextResponse.json(
      { error: "Only PDF, DOCX, TXT and MD files can be read." },
      { status: 415 },
    );
  }

  if (file.size > MAX_DOCUMENT_BYTES) {
    return NextResponse.json(
      { error: "This file is larger than 4 MB." },
      { status: 413 },
    );
  }

  try {
    const { text, truncated } = await extractDocumentText(
      name,
      new Uint8Array(await file.arrayBuffer()),
    );
    return NextResponse.json({ name, kind: "document", text, truncated });
  } catch (error) {
    if (error instanceof DocumentError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    console.error("Attachment upload failed:", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 },
    );
  }
}
