import { describe, it, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

import prisma from "../src/lib/prisma.js";
import {
    generateUniqueUsername,
    getApplicationStats,
    generateSecureToken,
    sendSuccess,
    sendError,
} from "../src/lib/util.js";

const makeRes = () => {
    const res = { statusCode: null, body: null };
    res.status = (code) => {
        res.statusCode = code;
        return res;
    };
    res.json = (body) => {
        res.body = body;
        return res;
    };
    return res;
};

describe("getApplicationStats", () => {
    it("counts each status and takes total from _count", () => {
        const job = {
            _count: { applications: 6 },
            applications: [
                { status: "submitted" },
                { status: "submitted" },
                { status: "reviewing" },
                { status: "shortlisted" },
                { status: "hired" },
                { status: "rejected" },
            ],
        };

        assert.deepEqual(getApplicationStats(job), {
            total: 6,
            submitted: 2,
            reviewing: 1,
            shortlisted: 1,
            hired: 1,
            rejected: 1,
        });
    });

    it("ignores unknown statuses and handles no applications", () => {
        const job = { _count: { applications: 1 }, applications: [{ status: "withdrawn" }] };
        const stats = getApplicationStats(job);
        assert.equal(stats.total, 1);
        assert.equal(stats.submitted + stats.reviewing + stats.shortlisted + stats.hired + stats.rejected, 0);

        const empty = getApplicationStats({ _count: { applications: 0 }, applications: [] });
        assert.equal(empty.total, 0);
    });
});

describe("generateSecureToken", () => {
    it("returns a 64-hex plain token and its SHA-256 hash", async () => {
        const { plainToken, hashedToken } = await generateSecureToken();
        assert.match(plainToken, /^[0-9a-f]{64}$/);
        assert.equal(
            hashedToken,
            crypto.createHash("sha256").update(plainToken).digest("hex"),
        );
    });

    it("returns a different token each call", async () => {
        const a = await generateSecureToken();
        const b = await generateSecureToken();
        assert.notEqual(a.plainToken, b.plainToken);
    });
});

describe("sendSuccess and sendError", () => {
    it("sendSuccess defaults to 200 with the standard shape", () => {
        const res = makeRes();
        sendSuccess(res, "Done", { id: 1 });
        assert.equal(res.statusCode, 200);
        assert.deepEqual(res.body, {
            success: true,
            message: "Done",
            data: { id: 1 },
            error: null,
        });
    });

    it("sendSuccess honours a custom status and null data", () => {
        const res = makeRes();
        sendSuccess(res, "Created", undefined, 201);
        assert.equal(res.statusCode, 201);
        assert.equal(res.body.data, null);
    });

    it("sendError puts code and details under error", () => {
        const res = makeRes();
        sendError(res, 404, "Not found", "NOT_FOUND", { id: 9 });
        assert.equal(res.statusCode, 404);
        assert.deepEqual(res.body, {
            success: false,
            message: "Not found",
            data: null,
            error: { code: "NOT_FOUND", details: { id: 9 } },
        });
    });
});

describe("generateUniqueUsername", () => {
    // Prisma 7 model delegates reject mock.method, so assign a fake directly
    // and put the original back after each test.
    const originalFindUnique = prisma.user.findUnique;
    const stubFindUnique = (impl) => {
        const fake = mock.fn(impl);
        prisma.user.findUnique = fake;
        return fake;
    };
    afterEach(() => {
        prisma.user.findUnique = originalFindUnique;
    });

    const freeUsername = () => stubFindUnique(async () => null);

    it("sanitizes names into lowercase underscores", async () => {
        const findUnique = freeUsername();
        assert.equal(await generateUniqueUsername("Dr. Chioma", "Okeke"), "dr_chioma_okeke");
        assert.deepEqual(findUnique.mock.calls[0].arguments[0], {
            where: { username: "dr_chioma_okeke" },
        });
    });

    it("falls back to the email handle when no names are given", async () => {
        freeUsername();
        assert.equal(await generateUniqueUsername("", "", "jane.doe@example.test"), "jane_doe");
    });

    it("falls back to user when nothing usable remains", async () => {
        freeUsername();
        assert.equal(await generateUniqueUsername("!!", "??"), "user");
    });

    it("adds a 3-digit suffix when the name is taken", async () => {
        let calls = 0;
        const findUnique = stubFindUnique(async () =>
            calls++ === 0 ? { id: "taken" } : null,
        );

        const username = await generateUniqueUsername("Ada", "Obi");

        assert.match(username, /^ada_obi_\d{3}$/);
        assert.equal(findUnique.mock.callCount(), 2);
    });
});
