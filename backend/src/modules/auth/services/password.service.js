
import {
    randomBytes,
    scrypt as scryptCallback,
    timingSafeEqual,
} from "node:crypto";

import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

const SCRYPT_OPTIONS = {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
};

/**
 * Hash a plain-text password using scrypt.
 */
export async function hashPassword(password) {
    if (typeof password !== "string" || password.length < 8) {
        throw new Error("Password must contain at least 8 characters.");
    }

    const salt = randomBytes(SALT_LENGTH);

    const derivedKey = await scrypt(
        password,
        salt,
        KEY_LENGTH,
        SCRYPT_OPTIONS
    );

    return [
        "scrypt",
        salt.toString("hex"),
        derivedKey.toString("hex"),
    ].join("$");
}

/**
 * Verify a plain-text password against a stored password hash.
 */
export async function verifyPassword(password, storedHash) {
    if (
        typeof password !== "string" ||
        typeof storedHash !== "string"
    ) {
        return false;
    }

    const parts = storedHash.split("$");

    if (parts.length !== 3 || parts[0] !== "scrypt") {
        return false;
    }

    const [, saltHex, hashHex] = parts;

    if (
        !/^[a-f0-9]{32}$/i.test(saltHex) ||
        !/^[a-f0-9]{128}$/i.test(hashHex)
    ) {
        return false;
    }

    try {
        const salt = Buffer.from(saltHex, "hex");
        const expectedHash = Buffer.from(hashHex, "hex");

        const actualHash = await scrypt(
            password,
            salt,
            KEY_LENGTH,
            SCRYPT_OPTIONS
        );

        return timingSafeEqual(actualHash, expectedHash);
    } catch {
        return false;
    }
}
