import assert from "node:assert/strict";
import { isPortalRequest } from "../src/auth.ts";

// Node no trae timingSafeEqual en WebCrypto: se simula la API de Workers para el test.
(crypto.subtle as any).timingSafeEqual ??= (a: Uint8Array, b: Uint8Array) => a.every((x, i) => x === b[i]);

assert.equal(isPortalRequest("Bearer abc123", "abc123"), true);
assert.equal(isPortalRequest("Bearer abc124", "abc123"), false, "token distinto");
assert.equal(isPortalRequest("Bearer abc", "abc123"), false, "largo distinto");
assert.equal(isPortalRequest("abc123", "abc123"), false, "sin prefijo Bearer");
assert.equal(isPortalRequest(null, "abc123"), false, "sin header");
assert.equal(isPortalRequest("Bearer ", ""), false, "secret vacío = nadie entra");
assert.equal(isPortalRequest("Bearer undefined", undefined), false, "secret sin configurar = nadie entra");
console.log("auth OK");
