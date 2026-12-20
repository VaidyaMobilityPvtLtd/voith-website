import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { imageSize } from "image-size";
import { config } from "../config.js";

export type StoredFile = {
  url: string;
  publicId: string;
  resourceType: string;
  format?: string;
  bytes: number;
  width?: number;
  height?: number;
};

export type StorageAdapter = {
  kind: "cloudinary" | "local";
  /** `ext` comes from the checked file type, never from the uploaded name. */
  upload(buf: Buffer, opts: { filename: string; mimetype: string; ext: string }): Promise<StoredFile>;
  remove(publicId: string, resourceType: string): Promise<void>;
};

function safeBaseName(filename: string) {
  const base = path.basename(filename, path.extname(filename));
  return (
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "file"
  );
}

function cloudinaryAdapter(): StorageAdapter {
  const c = config.cloudinary!;
  cloudinary.config({ cloud_name: c.cloudName, api_key: c.apiKey, api_secret: c.apiSecret, secure: true });
  return {
    kind: "cloudinary",
    upload(buf, { filename, mimetype }) {
      const resourceType = mimetype === "application/pdf" ? "image" : mimetype.startsWith("video/") ? "video" : "image";
      return new Promise<StoredFile>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: c.folder,
            resource_type: resourceType,
            public_id: `${safeBaseName(filename)}-${randomUUID().slice(0, 8)}`,
            overwrite: false,
          },
          (err, result) => {
            if (err || !result) return reject(err ?? new Error("Cloudinary upload failed"));
            resolve({
              url: result.secure_url,
              publicId: result.public_id,
              resourceType: result.resource_type,
              format: result.format,
              bytes: result.bytes,
              width: result.width,
              height: result.height,
            });
          },
        );
        stream.end(buf);
      });
    },
    async remove(publicId, resourceType) {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true });
    },
  };
}

/** Development fallback when Cloudinary credentials are not configured. */
function localAdapter(): StorageAdapter {
  return {
    kind: "local",
    async upload(buf, { filename, mimetype, ext }) {
      await fs.mkdir(config.uploadsDir, { recursive: true });
      const name = `${safeBaseName(filename)}-${randomUUID().slice(0, 8)}${ext}`;
      await fs.writeFile(path.join(config.uploadsDir, name), buf);
      let width: number | undefined;
      let height: number | undefined;
      if (mimetype.startsWith("image/")) {
        try {
          const dim = imageSize(buf);
          width = dim.width;
          height = dim.height;
        } catch {
          /* not measurable (e.g. some SVGs) */
        }
      }
      return {
        url: `${config.publicUrl}/uploads/${name}`,
        publicId: name,
        resourceType: mimetype.startsWith("video/") ? "video" : mimetype.startsWith("image/") ? "image" : "raw",
        format: ext.replace(".", "") || undefined,
        bytes: buf.length,
        width,
        height,
      };
    },
    async remove(publicId) {
      await fs.rm(path.join(config.uploadsDir, path.basename(publicId)), { force: true });
    },
  };
}

let adapter: StorageAdapter | undefined;
export function getStorage(): StorageAdapter {
  adapter ??= config.cloudinary ? cloudinaryAdapter() : localAdapter();
  return adapter;
}
