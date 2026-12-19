import { createHash } from "node:crypto";
import fs from "node:fs/promises";

export async function calculateChecksum(filePath) {
    const fileContent = await fs.readFile(filePath);

    return createHash("sha256")
        .update(fileContent)
        .digest("hex");
}

export async function verifyChecksum(filePath, expectedChecksum) {
    if (
        typeof expectedChecksum !== "string" ||
        !/^[a-f0-9]{64}$/.test(expectedChecksum)
    ) {
        throw new Error("MIG003: Invalid expected checksum");
    }

    const actualChecksum = await calculateChecksum(filePath);

    return actualChecksum === expectedChecksum;
}
