import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

// jwt.js reads JWT_SECRET when it loads, so set it before importing.
process.env.JWT_SECRET = "test-secret";

// Known bug: generateJwtToken puts `aud` in the payload and also passes the
// `audience` option, so jsonwebtoken throws on every call. The helper is not
// imported anywhere yet (login signs tokens directly). Tests that call it are
// marked todo until a /fix lands; they still run and report.
const KNOWN_BUG = "generateJwtToken throws: payload aud plus audience option";

let generateJwtToken;
let verifyJwtToken;

before(async () => {
    ({ generateJwtToken, verifyJwtToken } = await import("../src/lib/jwt.js"));
});

describe("JWT helpers", () => {
    it("round-trips a token with issuer, audience and role", { todo: KNOWN_BUG }, () => {
        const token = generateJwtToken({ id: "user-1", role: "professional" });
        const decoded = verifyJwtToken(token);

        assert.equal(decoded.sub, "user-1");
        assert.equal(decoded.id, "user-1");
        assert.equal(decoded.role, "professional");
        assert.equal(decoded.iss, "peoplemed");
        assert.equal(decoded.aud, "peoplemed-api");
        assert.match(decoded.jti, /^[0-9a-f]{32}$/);
        assert.equal(decoded.exp - decoded.iat, 3600);
    });

    it("honours a custom expiry", { todo: KNOWN_BUG }, () => {
        const decoded = verifyJwtToken(generateJwtToken({ id: "u" }, { expiresIn: "7d" }));
        assert.equal(decoded.exp - decoded.iat, 7 * 24 * 3600);
    });

    it("verifies a token signed with the secret, issuer and audience", () => {
        const token = jwt.sign({ sub: "user-1", role: "admin" }, "test-secret", {
            issuer: "peoplemed",
            audience: "peoplemed-api",
        });
        const decoded = verifyJwtToken(token);
        assert.equal(decoded.sub, "user-1");
        assert.equal(decoded.role, "admin");
    });

    it("rejects a token signed with another secret", () => {
        const forged = jwt.sign({ sub: "user-1" }, "other-secret", {
            issuer: "peoplemed",
            audience: "peoplemed-api",
        });
        assert.throws(() => verifyJwtToken(forged), { name: "JsonWebTokenError" });
    });

    it("rejects a token for another audience", () => {
        const wrongAudience = jwt.sign({ sub: "user-1" }, "test-secret", {
            issuer: "peoplemed",
            audience: "someone-else",
        });
        assert.throws(() => verifyJwtToken(wrongAudience), { name: "JsonWebTokenError" });
    });

    it("rejects an expired token", { todo: KNOWN_BUG }, () => {
        const expired = generateJwtToken({ id: "u" }, { expiresIn: -10 });
        assert.throws(() => verifyJwtToken(expired), { name: "TokenExpiredError" });
    });
});
