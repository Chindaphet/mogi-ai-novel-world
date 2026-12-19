import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);

const MIGRATIONS_DIRECTORY = path.resolve(
    currentDirectory,
    "../migrations"
);

const FILE_PATTERN = /^(\d{3,})_([a-z0-9_]+)\.(up|down)\.sql$/;

export async function discoverMigrations() {
    const entries = await fs.readdir(MIGRATIONS_DIRECTORY, {
        withFileTypes: true,
    });

    const files = entries
        .filter((entry) => entry.isFile())
        .map((entry) => entry.name);

    const migrations = new Map();
    const numericVersions = new Set();

    for (const filename of files) {
        const match = filename.match(FILE_PATTERN);

        if (!match) {
            throw new Error(
                `MIG001: Invalid migration filename: ${filename}`
            );
        }

        const [, version, description, direction] = match;

        const numericVersion = BigInt(version).toString();
        const canonicalVersion = numericVersion.padStart(3, "0");

        if (version !== canonicalVersion) {
            throw new Error(
                `MIG001: Non-canonical migration version: ${version}`
            );
        }

        if (!migrations.has(version)) {
            if (numericVersions.has(numericVersion)) {
                throw new Error(
                    `MIG002: Duplicate numeric migration version: ${version}`
                );
            }

            numericVersions.add(numericVersion);

            migrations.set(version, {
                version,
                description,
                upFile: null,
                downFile: null,
            });
        }

        const migration = migrations.get(version);

        if (migration.description !== description) {
            throw new Error(
                `MIG002: Conflicting descriptions for version ${version}`
            );
        }

        const property = direction === "up" ? "upFile" : "downFile";

        if (migration[property] !== null) {
            throw new Error(
                `MIG002: Duplicate ${direction} migration version ${version}`
            );
        }

        migration[property] = filename;
    }

    const result = Array.from(migrations.values())
        .sort((a, b) => {
            const versionA = BigInt(a.version);
            const versionB = BigInt(b.version);

            if (versionA < versionB) return -1;
            if (versionA > versionB) return 1;
            return 0;
        });

    for (const migration of result) {
        if (!migration.upFile) {
            throw new Error(
                `MIG001: Missing UP migration for version ${migration.version}`
            );
        }

        if (!migration.downFile) {
            throw new Error(
                `MIG001: Missing DOWN migration for version ${migration.version}`
            );
        }
    }

    return result;
}
