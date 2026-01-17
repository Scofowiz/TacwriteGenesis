/**
 * Encrypted key storage (Key Vault).
 * T095: Implement encrypted key storage
 * Securely stores API keys using Web Crypto API.
 */

const STORAGE_KEY = 'tacwrite_key_vault';
const SALT_KEY = 'tacwrite_vault_salt';
const IV_LENGTH = 12;
const SALT_LENGTH = 16;
const KEY_ITERATIONS = 100000;

/**
 * Stored key entry.
 */
interface StoredKey {
  provider: string;
  encryptedKey: string;
  iv: string;
  createdAt: string;
  lastUsed: string;
}

/**
 * Vault storage structure.
 */
interface VaultStorage {
  version: number;
  keys: StoredKey[];
  salt: string;
}

/**
 * Key Vault for secure API key storage.
 */
export class KeyVault {
  private masterKey: CryptoKey | null = null;
  private isUnlocked: boolean = false;

  /**
   * Check if the vault is unlocked.
   */
  get unlocked(): boolean {
    return this.isUnlocked;
  }

  /**
   * Derive encryption key from master password.
   */
  private async deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: KEY_ITERATIONS,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Get or create salt for key derivation.
   */
  private getSalt(): Uint8Array {
    const storedSalt = localStorage.getItem(SALT_KEY);
    
    if (storedSalt) {
      return this.base64ToBytes(storedSalt);
    }

    const newSalt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    localStorage.setItem(SALT_KEY, this.bytesToBase64(newSalt));
    return newSalt;
  }

  /**
   * Initialize the vault with a master password.
   * Creates a new vault if none exists.
   */
  async initialize(masterPassword: string): Promise<void> {
    const salt = this.getSalt();
    this.masterKey = await this.deriveKey(masterPassword, salt);
    
    // Check if vault exists
    const existing = localStorage.getItem(STORAGE_KEY);
    if (!existing) {
      // Create new vault
      const vault: VaultStorage = {
        version: 1,
        keys: [],
        salt: this.bytesToBase64(salt),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(vault));
    }
    
    this.isUnlocked = true;
  }

  /**
   * Unlock the vault with master password.
   */
  async unlock(masterPassword: string): Promise<boolean> {
    const salt = this.getSalt();
    this.masterKey = await this.deriveKey(masterPassword, salt);

    // Try to decrypt something to verify password
    try {
      const vault = this.getVaultStorage();
      if (vault.keys.length > 0) {
        // Try to decrypt first key to verify
        const firstKey = vault.keys[0];
        await this.decryptValue(
          this.base64ToBytes(firstKey.encryptedKey),
          this.base64ToBytes(firstKey.iv)
        );
      }
      this.isUnlocked = true;
      return true;
    } catch {
      this.masterKey = null;
      this.isUnlocked = false;
      return false;
    }
  }

  /**
   * Lock the vault.
   */
  lock(): void {
    this.masterKey = null;
    this.isUnlocked = false;
  }

  /**
   * Check if vault exists.
   */
  exists(): boolean {
    return localStorage.getItem(STORAGE_KEY) !== null;
  }

  /**
   * Get vault storage.
   */
  private getVaultStorage(): VaultStorage {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      throw new Error('Vault not initialized');
    }
    return JSON.parse(data);
  }

  /**
   * Save vault storage.
   */
  private saveVaultStorage(vault: VaultStorage): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vault));
  }

  /**
   * Encrypt a value.
   */
  private async encryptValue(value: string): Promise<{ encrypted: Uint8Array; iv: Uint8Array }> {
    if (!this.masterKey) {
      throw new Error('Vault is locked');
    }

    const encoder = new TextEncoder();
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      this.masterKey,
      encoder.encode(value)
    );

    return {
      encrypted: new Uint8Array(encrypted),
      iv,
    };
  }

  /**
   * Decrypt a value.
   */
  private async decryptValue(encrypted: Uint8Array, iv: Uint8Array): Promise<string> {
    if (!this.masterKey) {
      throw new Error('Vault is locked');
    }

    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      this.masterKey,
      encrypted
    );

    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  }

  /**
   * Store an API key.
   */
  async storeKey(provider: string, apiKey: string): Promise<void> {
    if (!this.isUnlocked) {
      throw new Error('Vault is locked');
    }

    const { encrypted, iv } = await this.encryptValue(apiKey);
    const vault = this.getVaultStorage();
    const now = new Date().toISOString();

    // Update or add key
    const existingIndex = vault.keys.findIndex((k) => k.provider === provider);
    const entry: StoredKey = {
      provider,
      encryptedKey: this.bytesToBase64(encrypted),
      iv: this.bytesToBase64(iv),
      createdAt: existingIndex >= 0 ? vault.keys[existingIndex].createdAt : now,
      lastUsed: now,
    };

    if (existingIndex >= 0) {
      vault.keys[existingIndex] = entry;
    } else {
      vault.keys.push(entry);
    }

    this.saveVaultStorage(vault);
  }

  /**
   * Retrieve an API key.
   */
  async getKey(provider: string): Promise<string | null> {
    if (!this.isUnlocked) {
      throw new Error('Vault is locked');
    }

    const vault = this.getVaultStorage();
    const entry = vault.keys.find((k) => k.provider === provider);

    if (!entry) {
      return null;
    }

    // Update last used
    entry.lastUsed = new Date().toISOString();
    this.saveVaultStorage(vault);

    return this.decryptValue(
      this.base64ToBytes(entry.encryptedKey),
      this.base64ToBytes(entry.iv)
    );
  }

  /**
   * Check if a key exists for a provider.
   */
  hasKey(provider: string): boolean {
    try {
      const vault = this.getVaultStorage();
      return vault.keys.some((k) => k.provider === provider);
    } catch {
      return false;
    }
  }

  /**
   * Remove an API key.
   */
  removeKey(provider: string): void {
    const vault = this.getVaultStorage();
    vault.keys = vault.keys.filter((k) => k.provider !== provider);
    this.saveVaultStorage(vault);
  }

  /**
   * List stored providers.
   */
  listProviders(): string[] {
    try {
      const vault = this.getVaultStorage();
      return vault.keys.map((k) => k.provider);
    } catch {
      return [];
    }
  }

  /**
   * Clear all stored keys.
   */
  clearAll(): void {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SALT_KEY);
    this.masterKey = null;
    this.isUnlocked = false;
  }

  /**
   * Change master password.
   */
  async changePassword(oldPassword: string, newPassword: string): Promise<boolean> {
    // First, unlock with old password and get all keys
    const unlocked = await this.unlock(oldPassword);
    if (!unlocked) {
      return false;
    }

    const vault = this.getVaultStorage();
    const decryptedKeys: Array<{ provider: string; key: string }> = [];

    // Decrypt all keys
    for (const entry of vault.keys) {
      const key = await this.decryptValue(
        this.base64ToBytes(entry.encryptedKey),
        this.base64ToBytes(entry.iv)
      );
      decryptedKeys.push({ provider: entry.provider, key });
    }

    // Generate new salt and derive new key
    const newSalt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    localStorage.setItem(SALT_KEY, this.bytesToBase64(newSalt));
    this.masterKey = await this.deriveKey(newPassword, newSalt);

    // Re-encrypt all keys
    vault.keys = [];
    vault.salt = this.bytesToBase64(newSalt);

    for (const { provider, key } of decryptedKeys) {
      await this.storeKey(provider, key);
    }

    return true;
  }

  /**
   * Convert bytes to base64.
   */
  private bytesToBase64(bytes: Uint8Array): string {
    return btoa(String.fromCharCode(...bytes));
  }

  /**
   * Convert base64 to bytes.
   */
  private base64ToBytes(base64: string): Uint8Array {
    return new Uint8Array(atob(base64).split('').map((c) => c.charCodeAt(0)));
  }
}

// Singleton instance
let vaultInstance: KeyVault | null = null;

/**
 * Get the global key vault instance.
 */
export function getKeyVault(): KeyVault {
  if (!vaultInstance) {
    vaultInstance = new KeyVault();
  }
  return vaultInstance;
}

export default KeyVault;
