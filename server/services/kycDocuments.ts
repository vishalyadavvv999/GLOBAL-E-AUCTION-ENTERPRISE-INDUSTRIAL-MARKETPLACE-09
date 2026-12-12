import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { VerificationRequest } from '../../src/types/index.ts';

const privateDirectory = path.resolve('server/data/private-kyc');
const extensions: Record<string, string> = {
  'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

function ownerKey(userId: string) {
  return crypto.createHash('sha256').update(userId).digest('hex');
}

function privateFile(userId: string, reference: string) {
  const match = /^kyc:([a-f0-9-]{36}\.(?:pdf|jpg|png|webp|docx))$/.exec(reference);
  return match ? path.join(privateDirectory, ownerKey(userId), match[1]) : null;
}

export async function saveKycDocument(userId: string, dataUrl: string) {
  const match = /^data:([^;,]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  const extension = match && extensions[match[1]];
  if (!match || !extension) return null;
  const content = Buffer.from(match[2], 'base64');
  if (!content.length || content.length > 10 * 1024 * 1024) return null;
  const signature = content.subarray(0, 12);
  const matches = {
    pdf: signature.subarray(0, 5).equals(Buffer.from('%PDF-')),
    jpg: signature.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
    png: signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    webp: signature.subarray(0, 4).equals(Buffer.from('RIFF')) && signature.subarray(8, 12).equals(Buffer.from('WEBP')),
    docx: signature.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])),
  };
  if (!matches[extension as keyof typeof matches]) return null;
  const reference = `kyc:${crypto.randomUUID()}.${extension}`;
  const filename = privateFile(userId, reference)!;
  await fs.mkdir(path.dirname(filename), { recursive: true, mode: 0o700 });
  await fs.writeFile(filename, content, { mode: 0o600, flag: 'wx' });
  return reference;
}

export async function ownsKycDocument(userId: string, reference: string) {
  const filename = privateFile(userId, reference);
  return filename ? fs.stat(filename).then((value) => value.isFile(), () => false) : false;
}

export function legacyKycPath(reference: string) {
  if (!reference.startsWith('/uploads/')) return null;
  try {
    const pathname = decodeURIComponent(reference.split(/[?#]/, 1)[0]).replace(/\\/g, '/');
    const normalized = path.posix.normalize(pathname);
    return normalized.startsWith('/uploads/') ? normalized.slice('/uploads/'.length) : null;
  } catch {
    return null;
  }
}

export function kycDocumentFile(uploadDirectory: string, userId: string, reference: string) {
  const legacy = legacyKycPath(reference);
  return privateFile(userId, reference) || (legacy ? path.join(uploadDirectory, legacy) : null);
}

export function presentVerification(record: VerificationRequest) {
  return {
    ...record,
    documentUrls: record.documentUrls.map((item, index) => ({
      label: item.label,
      url: `/api/verification/documents/${encodeURIComponent(record.id)}/${index}`,
    })),
  };
}
