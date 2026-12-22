import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";

import validate from "../src/middleware/validator.js";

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

const schema = {
    body: z.object({ name: z.string().min(2, "Name is too short").trim() }),
    query: z.object({ page: z.coerce.number().int().min(1) }),
};

describe("validate middleware", () => {
    it("replaces req.body with parsed data and calls next once", () => {
        const req = { body: { name: "  Ada  ", extra: "dropped" }, query: { page: "2" } };
        const res = makeRes();
        const next = mock.fn();

        validate(schema)(req, res, next);

        assert.equal(next.mock.callCount(), 1);
        assert.deepEqual(next.mock.calls[0].arguments, []);
        assert.deepEqual(req.body, { name: "Ada" });
        assert.equal(res.statusCode, null);
    });

    it("puts parsed query values in req.validatedQuery", () => {
        const req = { body: { name: "Ada" }, query: { page: "3" } };
        const next = mock.fn();

        validate(schema)(req, makeRes(), next);

        assert.deepEqual(req.validatedQuery, { page: 3 });
        assert.deepEqual(req.query, { page: "3" });
        assert.equal(next.mock.callCount(), 1);
    });

    it("returns 400 with field errors and does not call next", () => {
        const req = { body: { name: "A" }, query: { page: "1" } };
        const res = makeRes();
        const next = mock.fn();

        validate(schema)(req, res, next);

        assert.equal(next.mock.callCount(), 0);
        assert.equal(res.statusCode, 400);
        assert.deepEqual(res.body, {
            success: false,
            message: "Validation failed",
            errors: [{ field: "name", message: "Name is too short" }],
        });
    });

    it("reports nested field paths joined with dots", () => {
        const nested = { body: z.object({ address: z.object({ city: z.string() }) }) };
        const res = makeRes();

        validate(nested)({ body: { address: {} } }, res, mock.fn());

        assert.equal(res.statusCode, 400);
        assert.equal(res.body.errors[0].field, "address.city");
    });
});
