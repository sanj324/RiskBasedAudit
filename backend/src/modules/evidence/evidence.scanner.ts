import { MalwareScanStatus } from "@prisma/client";

export type MalwareScanResult = {
  status: MalwareScanStatus;
  reference?: string;
};

export interface MalwareScanner {
  scan(file: Express.Multer.File): Promise<MalwareScanResult>;
}

export class NoopMalwareScanner implements MalwareScanner {
  async scan(_file: Express.Multer.File): Promise<MalwareScanResult> {
    return {
      status: MalwareScanStatus.SKIPPED
    };
  }
}
