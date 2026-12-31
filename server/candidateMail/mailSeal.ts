import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto';
import { SealedText } from '../data/sealedText';

const IV_BYTES = 12;
const TAG_BYTES = 16;

/** Ключи писем выводятся из общего: отпечатки и шифрование друг другу не служат. */
export class MailSeal {
  private readonly fingerprintKey: Buffer;
  private readonly fileKey: Buffer;
  private readonly texts: SealedText;

  constructor(dataEncryptionKey: Buffer) {
    const derive = (purpose: string) => Buffer.from(hkdfSync('sha256', dataEncryptionKey, '', `openqareer-mail:${purpose}:v1`, 32));
    this.fingerprintKey = derive('fingerprint');
    this.fileKey = derive('raw');
    this.texts = new SealedText(derive('text'));
  }

  fingerprint(scope: string, value: string): string {
    return createHmac('sha256', this.fingerprintKey).update(`${scope}\0${value}`, 'utf8').digest('hex');
  }

  seal(value: string, owner: string): string {
    return this.texts.seal(value, owner);
  }

  open(sealed: string, owner: string): string {
    return this.texts.open(sealed, owner);
  }

  sealBytes(value: Buffer, owner: string): Buffer {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv('aes-256-gcm', this.fileKey, iv, { authTagLength: TAG_BYTES });
    cipher.setAAD(Buffer.from(owner, 'utf8'));
    const body = Buffer.concat([cipher.update(value), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]);
  }

  openBytes(sealed: Buffer, owner: string): Buffer {
    const decipher = createDecipheriv('aes-256-gcm', this.fileKey, sealed.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES });
    decipher.setAAD(Buffer.from(owner, 'utf8'));
    decipher.setAuthTag(sealed.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    return Buffer.concat([decipher.update(sealed.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]);
  }
}
