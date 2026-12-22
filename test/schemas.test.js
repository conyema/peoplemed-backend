import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    professionalSchema,
    recruiterSchema,
    signInSchema,
    passwordResetSchema,
    confirmPasswordResetSchema,
} from "../src/lib/schemas/schemas.js";
import {
    updateProfessionalSchema,
    updateRecruiterSchema,
} from "../src/lib/schemas/profile.schema.js";

const professional = {
    email: "ada@example.test",
    password: "Str0ng!pass",
    role: "professional",
    firstName: "Ada",
    lastName: "Obi",
};

const recruiter = {
    email: "hr@example.test",
    password: "Str0ng!pass",
    role: "recruiter",
    firstName: "Tunde",
    lastName: "Bello",
    country: "Nigeria",
    city: "Lagos",
    institutionName: "General Hospital",
    institutionType: "hospital",
};

const issuePaths = (result) => result.error.issues.map((i) => i.path.join("."));

describe("password rule", () => {
    const cases = [
        ["Sh0rt!", "Be at least 8 characters long"],
        ["12345678!", "Contain at least one letter."],
        ["NoDigits!!", "Contain at least one number."],
        ["NoSpecial12", "Contain at least one special character."],
    ];

    for (const [password, message] of cases) {
        it(`rejects "${password}" with "${message}"`, () => {
            for (const schema of [
                professionalSchema.body,
                recruiterSchema.body,
            ]) {
                const base = schema === recruiterSchema.body ? recruiter : professional;
                const result = schema.safeParse({ ...base, password });
                assert.equal(result.success, false);
                const messages = result.error.issues.map((i) => i.message);
                assert.ok(messages.includes(message), messages.join(" | "));
            }

            const reset = confirmPasswordResetSchema.body.safeParse({
                email: "ada@example.test",
                token: "abc",
                password,
            });
            assert.equal(reset.success, false);
            assert.ok(reset.error.issues.some((i) => i.message === message));
        });
    }

    it("accepts a strong password", () => {
        assert.equal(professionalSchema.body.safeParse(professional).success, true);
        assert.equal(
            confirmPasswordResetSchema.body.safeParse({
                email: "ada@example.test",
                token: "abc",
                password: "Str0ng!pass",
            }).success,
            true,
        );
    });
});

describe("registration schemas", () => {
    it("pin the role per endpoint", () => {
        const asRecruiter = professionalSchema.body.safeParse({
            ...professional,
            role: "recruiter",
        });
        assert.equal(asRecruiter.success, false);
        assert.deepEqual(issuePaths(asRecruiter), ["role"]);

        const asAdmin = recruiterSchema.body.safeParse({ ...recruiter, role: "admin" });
        assert.equal(asAdmin.success, false);
        assert.deepEqual(issuePaths(asAdmin), ["role"]);
    });

    it("strip verification fields a client tries to set", () => {
        const parsed = professionalSchema.body.parse({
            ...professional,
            verificationStatus: "verified",
            isVerified: true,
        });
        assert.equal("verificationStatus" in parsed, false);
        assert.equal("isVerified" in parsed, false);
    });

    it("require first and last names of at least 2 characters", () => {
        const missing = professionalSchema.body.safeParse({
            ...professional,
            firstName: undefined,
            lastName: "O",
        });
        assert.equal(missing.success, false);
        assert.deepEqual(issuePaths(missing).sort(), ["firstName", "lastName"]);
    });

    it("require the recruiter institution and location fields", () => {
        const { institutionName, city, ...partial } = recruiter;
        const result = recruiterSchema.body.safeParse(partial);
        assert.equal(result.success, false);
        assert.deepEqual(issuePaths(result).sort(), ["city", "institutionName"]);
    });
});

describe("email-only schemas", () => {
    it("signInSchema rejects a bad email and an empty password", () => {
        const result = signInSchema.body.safeParse({ email: "nope", password: "" });
        assert.equal(result.success, false);
        assert.deepEqual(issuePaths(result).sort(), ["email", "password"]);
    });

    it("passwordResetSchema accepts a valid email and rejects an invalid one", () => {
        assert.equal(
            passwordResetSchema.body.safeParse({ email: "ada@example.test" }).success,
            true,
        );
        const bad = passwordResetSchema.body.safeParse({ email: "ada" });
        assert.equal(bad.success, false);
        assert.equal(bad.error.issues[0].message, "Invalid email format");
    });

    it("confirmPasswordResetSchema requires a token", () => {
        const result = confirmPasswordResetSchema.body.safeParse({
            email: "ada@example.test",
            token: "",
            password: "Str0ng!pass",
        });
        assert.equal(result.success, false);
        assert.equal(result.error.issues[0].message, "Reset token is required");
    });
});

describe("profile update schemas", () => {
    it("accept a partial body and strip verification fields", () => {
        const pro = updateProfessionalSchema.body.parse({
            city: "Abuja",
            verificationStatus: "verified",
        });
        assert.deepEqual(pro, { city: "Abuja" });

        const rec = updateRecruiterSchema.body.parse({
            institutionName: "Clinic",
            isVerified: true,
        });
        assert.deepEqual(rec, { institutionName: "Clinic" });
    });
});
