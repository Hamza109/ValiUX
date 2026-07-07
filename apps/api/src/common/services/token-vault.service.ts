import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { FigmaConnectionRepository } from '../../infrastructure/database/repositories/figma-connection.repository';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

@Injectable()
export class TokenVaultService implements OnModuleInit {
  private encryptionKey!: Buffer;

  constructor(
    private readonly config: ConfigService,
    private readonly figmaConnectionRepository: FigmaConnectionRepository,
  ) {}

  onModuleInit(): void {
    const keyBase64 = this.config.get<string>('FIGMA_TOKEN_ENCRYPTION_KEY');
    if (!keyBase64) {
      throw new Error('FIGMA_TOKEN_ENCRYPTION_KEY is required');
    }

    const key = Buffer.from(keyBase64, 'base64');
    if (key.length !== 32) {
      throw new Error('FIGMA_TOKEN_ENCRYPTION_KEY must decode to 32 bytes');
    }

    this.encryptionKey = key;
  }

  encrypt(plaintext: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.encryptionKey, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
  }

  decrypt(ciphertext: string): string {
    const [ivB64, tagB64, dataB64] = ciphertext.split(':');
    if (!ivB64 || !tagB64 || !dataB64) {
      throw new Error('Invalid encrypted token format');
    }

    const decipher = createDecipheriv(
      ALGORITHM,
      this.encryptionKey,
      Buffer.from(ivB64, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }

  /**
   * Resolves the decrypted Figma PAT for server-side API calls (e.g. US-008 validation pipeline).
   * Never expose the return value in HTTP responses or client payloads.
   */
  async resolveToken(userId: string): Promise<string | null> {
    const connection = await this.figmaConnectionRepository.findByUserId(userId);
    if (!connection || connection.connectionStatus !== 'active') {
      return null;
    }
    return this.decrypt(connection.tokenVaultRef);
  }
}
