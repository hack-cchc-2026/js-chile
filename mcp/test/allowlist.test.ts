import assert from "node:assert/strict";
import { isEmailAllowed } from "../src/utils.ts";

const list = "ana@gmail.com, Beto@Gmail.com";
assert.equal(isEmailAllowed("ana@gmail.com", true, list), true);
assert.equal(isEmailAllowed("beto@gmail.com", true, list), true, "ignora mayúsculas y espacios");
assert.equal(isEmailAllowed("ana@gmail.com", false, list), false, "correo no verificado");
assert.equal(isEmailAllowed("otro@gmail.com", true, list), false, "no está en la lista");
assert.equal(isEmailAllowed("ana@gmail.com", true, ""), false, "lista vacía = nadie");
assert.equal(isEmailAllowed("", true, "a@b.com,,"), false, "correo vacío");
console.log("allowlist OK");
