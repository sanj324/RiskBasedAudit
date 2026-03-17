import { createReadStream } from "node:fs";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { env } from "../../config/env";

export type StoredFile = {
  storedFileName: string;
  storagePath: string;
  storageDriver: string;
};

export interface StorageAdapter {
  save(file: Express.Multer.File): Promise<StoredFile>;
  getReadStream(storagePath: string): NodeJS.ReadableStream;
  delete(storagePath: string): Promise<void>;
}

export class LocalStorageAdapter implements StorageAdapter {
  private readonly root = path.resolve(process.cwd(), env.FILE_STORAGE_LOCAL_ROOT);

  async save(file: Express.Multer.File): Promise<StoredFile> {
    await mkdir(this.root, { recursive: true });

    const extension = path.extname(file.originalname);
    const storedFileName = `${Date.now()}-${randomUUID()}${extension}`;
    const absolutePath = path.join(this.root, storedFileName);

    await writeFile(absolutePath, file.buffer);

    return {
      storedFileName,
      storagePath: absolutePath,
      storageDriver: "local"
    };
  }

  getReadStream(storagePath: string) {
    return createReadStream(storagePath);
  }

  async delete(storagePath: string) {
    await unlink(storagePath).catch(() => undefined);
  }
}

export class ObjectStorageAdapter implements StorageAdapter {
  async save(_file: Express.Multer.File): Promise<StoredFile> {
    throw new Error("Object storage adapter is not configured in this environment");
  }

  getReadStream(_storagePath: string): NodeJS.ReadableStream {
    throw new Error("Object storage streaming is not configured in this environment");
  }

  async delete(_storagePath: string): Promise<void> {
    throw new Error("Object storage deletion is not configured in this environment");
  }
}

export function createStorageAdapter(): StorageAdapter {
  return env.FILE_STORAGE_DRIVER === "object" ? new ObjectStorageAdapter() : new LocalStorageAdapter();
}
