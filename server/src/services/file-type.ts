/** The file extension each accepted upload type is saved with. */
export const EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "image/svg+xml": ".svg",
  "application/pdf": ".pdf",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

const ascii = (buf: Buffer, start: number, end: number) => buf.subarray(start, end).toString("latin1");
const startsWith = (buf: Buffer, bytes: number[]) => bytes.every((b, i) => buf[i] === b);

/**
 * Whether the file's first bytes match the type the browser claimed. The claimed
 * type is only a label, so without this a script could be uploaded as "image/png".
 */
export function contentMatchesType(buf: Buffer, mimetype: string): boolean {
  switch (mimetype) {
    case "image/jpeg":
      return startsWith(buf, [0xff, 0xd8, 0xff]);
    case "image/png":
      return startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/gif":
      return ["GIF87a", "GIF89a"].includes(ascii(buf, 0, 6));
    case "image/webp":
      return ascii(buf, 0, 4) === "RIFF" && ascii(buf, 8, 12) === "WEBP";
    case "image/avif":
      return ascii(buf, 4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(buf, 8, 12));
    case "video/mp4":
      return ascii(buf, 4, 8) === "ftyp";
    case "video/webm":
      return startsWith(buf, [0x1a, 0x45, 0xdf, 0xa3]);
    case "application/pdf":
      return ascii(buf, 0, 5) === "%PDF-";
    case "image/svg+xml": {
      const head = buf.subarray(0, 4096).toString("utf8").replace(/^\uFEFF/, "").trimStart();
      return /^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(head);
    }
    default:
      return false;
  }
}
