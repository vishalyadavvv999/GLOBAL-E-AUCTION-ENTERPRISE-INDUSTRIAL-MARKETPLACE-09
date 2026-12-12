import { execFile } from 'node:child_process';
import path from 'node:path';
import { cmsDirectory } from '../db/siteContentStore.ts';
import { InvalidCmsContent } from './cmsValidation.ts';

export const cmsMediaDirectory = path.join(cmsDirectory, 'media');
export function cmsMediaPath(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new InvalidCmsContent('Invalid media ID.');
  return path.join(cmsMediaDirectory, id);
}
const MAX_UPLOAD_SIZE = 8 * 1024 * 1024;
const limits = ['-limit', 'memory', '96MiB', '-limit', 'map', '96MiB', '-limit', 'disk', '0',
  '-limit', 'area', '24MP', '-limit', 'width', '6000', '-limit', 'height', '6000', '-limit', 'thread', '2'];

function imageCommand(args: string[], input: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = execFile(process.env.CMS_IMAGE_COMMAND || 'magick', args, {
      encoding: 'buffer', maxBuffer: MAX_UPLOAD_SIZE, timeout: 15000, windowsHide: true,
    }, (error, stdout) => {
      if (error) {
        if (error.code === 'ENOENT') reject(new InvalidCmsContent('Image optimisation is unavailable on this server.'));
        else reject(new InvalidCmsContent('The image could not be processed. Use a valid PNG, JPEG or WebP up to 6000 pixels per side.'));
      } else resolve(stdout);
    });
    child.stdin?.on('error', () => undefined);
    child.stdin?.end(input);
  });
}

export async function processCmsMedia(input: unknown) {
  const value = typeof input === 'string' ? input : '';
  const match = /^data:(application\/pdf|image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw new InvalidCmsContent('Choose a JPEG, PNG, WebP or PDF file.');
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > MAX_UPLOAD_SIZE || !buffer.length) throw new InvalidCmsContent('Files must be between 1 byte and 8 MB.');
  const matches = (offset: number, signature: Buffer) => buffer.subarray(offset, offset + signature.length).equals(signature);
  const declared = match[1];
  if (declared === 'application/pdf' && matches(0, Buffer.from('%PDF-')) && buffer.subarray(-1024).includes(Buffer.from('%%EOF'))) {
    return { buffer, mime: declared, originalBytes: buffer.length };
  }
  const format = declared === 'image/jpeg' && matches(0, Buffer.from([255, 216, 255])) ? 'JPEG'
    : declared === 'image/png' && matches(0, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'PNG'
    : declared === 'image/webp' && matches(0, Buffer.from('RIFF')) && matches(8, Buffer.from('WEBP')) ? 'WEBP'
    : null;
  if (!format) throw new InvalidCmsContent('The file content does not match the file type.');
  const optimized = await imageCommand([...limits, `${format}:-[0]`, '-auto-orient', '-resize', '1920x1920>',
    '-strip', '-quality', '82', 'WEBP:-'], buffer);
  const dimensions = await imageCommand(['identify', ...limits, '-format', '%w %h', 'WEBP:-'], optimized);
  const [width, height] = dimensions.toString().split(' ').map(Number);
  return { buffer: optimized, mime: 'image/webp', originalBytes: buffer.length, width, height };
}
