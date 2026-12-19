
const IDENTIFIER_MAX_LENGTH = 255;
const PASSWORD_MIN_LENGTH = 8;

/**
 * Validate and normalize login input.
 */
export function validateLoginInput(input) {
    const errors = [];

    if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input)
    ) {
        return {
            valid: false,
            errors: ["Login data must be an object."],
            data: null,
        };
    }

    const { identifier, password } = input;

    // Email or username
    if (typeof identifier !== "string") {
        errors.push("Email or username is required.");
    } else {
        const normalizedIdentifier = identifier.trim();

        if (normalizedIdentifier.length === 0) {
            errors.push("Email or username is required.");
        }

        if (normalizedIdentifier.length > IDENTIFIER_MAX_LENGTH) {
            errors.push(
                `Email or username must not exceed ${IDENTIFIER_MAX_LENGTH} characters.`
            );
        }
    }

    // Password
    if (typeof password !== "string") {
        errors.push("Password is required.");
    } else if (password.length < PASSWORD_MIN_LENGTH) {
        errors.push(
            `Password must contain at least ${PASSWORD_MIN_LENGTH} characters.`
        );
    }

    if (errors.length > 0) {
        return {
            valid: false,
            errors,
            data: null,
        };
    }

    return {
        valid: true,
        errors: [],
        data: {
            identifier: identifier.trim(),
            password,
        },
    };
}
