import CryptoJS from 'crypto-js';
import fs from 'fs';

const packageData = JSON.parse(fs.readFileSync('../backend/sample_cvault_test.json', 'utf-8'));
const { metadata, payload } = packageData;
const key = CryptoJS.PBKDF2('yash@26', CryptoJS.enc.Hex.parse(metadata.pbkdf2_salt), {
  keySize: metadata.aes_key_bits / 32,
  iterations: metadata.pbkdf2_iterations,
  hasher: CryptoJS.algo.SHA256
});
const iv = CryptoJS.enc.Hex.parse(metadata.aes_iv);
const ciphertextWA = CryptoJS.enc.Base64.parse(payload);
const decrypted = CryptoJS.AES.decrypt({ ciphertext: ciphertextWA }, key, { iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 });
const words = decrypted.words;
const sigBytes = decrypted.sigBytes;
const u8 = new Uint8Array(sigBytes);
for (let i = 0; i < sigBytes; i++) {
  u8[i] = (words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
}
const buffer = Buffer.from(u8);
const crypto = await import('node:crypto');
const pythonHash = crypto.createHash('sha256').update(buffer).digest('hex');
const shaDirect = CryptoJS.SHA256(decrypted).toString();
const shaCreate = CryptoJS.SHA256(CryptoJS.lib.WordArray.create(words, sigBytes)).toString();
console.log('byte length:', sigBytes);
console.log('decoded text:', new TextDecoder().decode(u8));
console.log('python hash on bytes:', pythonHash);
console.log('sha direct:', shaDirect);
console.log('sha from create:', shaCreate);
console.log('original sha:', metadata.original_sha256);
console.log('match python:', pythonHash === metadata.original_sha256);
console.log('match direct:', shaDirect === metadata.original_sha256);
console.log('match create:', shaCreate === metadata.original_sha256);
