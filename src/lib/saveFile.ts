"use client";

/**
 * Hand a file to the person, on all four platforms.
 *
 * The web way — build a Blob, click a synthetic `<a download>` — does nothing
 * at all inside WKWebView: it has no download handling for a `blob:` URL. The
 * click resolves without throwing, so the caller's try/catch never fires, the
 * button returns to its resting state, and the person is left believing their
 * GDPR data export succeeded with no file anywhere on the device.
 *
 * So: offer the share sheet first, which is the native answer and is also
 * pleasant on mobile web, and only fall back to the anchor where the anchor
 * actually works. Where neither can work, throw — a visible error beats a
 * silent lie.
 */

import { isNativeApp } from "./isNativeApp";

export class FileSaveUnsupportedError extends Error {
  constructor() {
    super("This device can't save files directly. Try sharing it instead, or open Mapped in a browser.");
    this.name = "FileSaveUnsupportedError";
  }
}

export async function saveOrShareFile(
  blob: Blob,
  filename: string,
  options: { title?: string; text?: string } = {},
): Promise<"shared" | "saved" | "cancelled"> {
  const file = new File([blob], filename, {
    type: blob.type || "application/octet-stream",
  });

  if (typeof navigator !== "undefined" && navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: options.title, text: options.text });
      return "shared";
    } catch (err) {
      // Dismissing the share sheet is a choice, not a failure — do not then
      // shove a download at them.
      if (err instanceof DOMException && err.name === "AbortError") return "cancelled";
      // Anything else: fall through and try the anchor.
    }
  }

  if (isNativeApp()) return shareFromPhone(blob, filename, options);

  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return "saved";
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * The Android app's web view has no share sheet of its own, so every "save" and
 * "share" there used to end in "This device can't save files directly": the
 * reading picture, the certificate, and the copy of your own data. The file is
 * put in the app's temporary folder and handed to the phone's share sheet,
 * which offers Files, Photos, Messages and the rest.
 */
async function shareFromPhone(
  blob: Blob,
  filename: string,
  options: { title?: string; text?: string },
): Promise<"shared" | "cancelled"> {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import("@capacitor/filesystem"), import("@capacitor/share"),
  ]).catch(() => { throw new FileSaveUnsupportedError(); });
  let uri: string;
  try {
    ({ uri } = await Filesystem.writeFile({ path: filename, data: await base64(blob), directory: Directory.Cache }));
  } catch {
    throw new FileSaveUnsupportedError();
  }
  try {
    await Share.share({ files: [uri], title: options.title, text: options.text, dialogTitle: options.title });
    return "shared";
  } catch (err) {
    if (/cancel/i.test(err instanceof Error ? err.message : String(err))) return "cancelled";
    throw new FileSaveUnsupportedError();
  }
}

function base64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
