import assert from "node:assert/strict";
import { isRepoMember } from "../src/utils.ts";

assert.equal(isRepoMember({ push: true }), true, "con escritura entra");
assert.equal(isRepoMember({ push: false }), false, "solo lectura no entra");
assert.equal(isRepoMember({}), false, "sin campo push no entra");
assert.equal(isRepoMember(undefined), false, "sin permisos (error o 404) no entra");
console.log("repo member OK");
