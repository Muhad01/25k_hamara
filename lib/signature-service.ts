export type KeyPairJwk = {
  publicKeyJwk: JsonWebKey
  privateKeyJwk: JsonWebKey
}

const STORAGE_PUBLIC = "court_signing_public_jwk"
const STORAGE_PRIVATE = "court_signing_private_jwk"
const ALGORITHM: RsaHashedKeyGenParams = {
  name: "RSA-PSS",
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: "SHA-256",
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ""
  bytes.forEach((b) => (binary += String.fromCharCode(b)))
  return btoa(binary)
}

function fromBase64(base64: string): ArrayBuffer {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

export async function generateKeyPair(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey(ALGORITHM, true, ["sign", "verify"])
}

export async function exportPublicKeyJwk(key: CryptoKey): Promise<JsonWebKey> {
  return crypto.subtle.exportKey("jwk", key)
}

export async function exportPrivateKeyJwk(key: CryptoKey): Promise<JsonWebKey> {
  return crypto.subtle.exportKey("jwk", key)
}

export async function importPublicKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey("jwk", jwk, ALGORITHM, true, ["verify"])
}

export async function importPrivateKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey("jwk", jwk, ALGORITHM, true, ["sign"])
}

export async function getOrCreateLocalKeyPair(): Promise<KeyPairJwk> {
  if (typeof window === "undefined") {
    throw new Error("Web Crypto only available in browser context.")
  }

  const existingPublic = localStorage.getItem(STORAGE_PUBLIC)
  const existingPrivate = localStorage.getItem(STORAGE_PRIVATE)

  if (existingPublic && existingPrivate) {
    return {
      publicKeyJwk: JSON.parse(existingPublic),
      privateKeyJwk: JSON.parse(existingPrivate),
    }
  }

  const keyPair = await generateKeyPair()
  const publicKeyJwk = await exportPublicKeyJwk(keyPair.publicKey)
  const privateKeyJwk = await exportPrivateKeyJwk(keyPair.privateKey)

  localStorage.setItem(STORAGE_PUBLIC, JSON.stringify(publicKeyJwk))
  localStorage.setItem(STORAGE_PRIVATE, JSON.stringify(privateKeyJwk))

  return { publicKeyJwk, privateKeyJwk }
}

export async function hashPayload(payload: string): Promise<string> {
  const encoded = new TextEncoder().encode(payload)
  const hash = await crypto.subtle.digest("SHA-256", encoded)
  return toBase64(hash)
}

export async function signHash(hashBase64: string, privateKey: CryptoKey): Promise<string> {
  const signature = await crypto.subtle.sign(
    { name: "RSA-PSS", saltLength: 32 },
    privateKey,
    fromBase64(hashBase64)
  )
  return toBase64(signature)
}

export async function verifyHashSignature(
  hashBase64: string,
  signatureBase64: string,
  publicKey: CryptoKey
): Promise<boolean> {
  return crypto.subtle.verify(
    { name: "RSA-PSS", saltLength: 32 },
    publicKey,
    fromBase64(signatureBase64),
    fromBase64(hashBase64)
  )
}

export function buildDocumentPayload(doc: {
  id: string
  case_id?: string
  file_name?: string
  file_url?: string
  created_at?: string
}) {
  return JSON.stringify({
    document_id: doc.id,
    case_id: doc.case_id || "",
    file_name: doc.file_name || "",
    file_url: doc.file_url || "",
    created_at: doc.created_at || "",
  })
}

export const SIGN_ALGORITHM_LABEL = "RSA-PSS-SHA256"
