
const USERNAME_MIN_LENGTH = 3;
const USERNAME_MAX_LENGTH = 30;
const EMAIL_MAX_LENGTH = 255;
const PASSWORD_MIN_LENGTH = 8;
const DISPLAY_NAME_MAX_LENGTH = 50;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validate and normalize registration input.
 */
export function validateRegisterInput(input) {
    const errors = [];

    if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input)
    ) {
        return {
            valid: false,
            errors: ["Registration data must be an object."],
            data: null,
        };
    }

    const {
        username,
        email,
        password,
        displayName,
    } = input;

    // Username
    if (typeof username !== "string") {
        errors.push("Username is required.");
    } else {
        const normalizedUsername = username.trim();

        if (normalizedUsername.length < USERNAME_MIN_LENGTH) {
            errors.push(
                `Username must contain at least ${USERNAME_MIN_LENGTH} characters.`
            );
        }

        if (normalizedUsername.length > USERNAME_MAX_LENGTH) {
            errors.push(
                `Username must not exceed ${USERNAME_MAX_LENGTH} characters.`
            );
        }
    }

    // Email
    if (typeof email !== "string") {
        errors.push("Email is required.");
    } else {
        const normalizedEmail = email.trim();

        if (
            normalizedEmail.length === 0 ||
            normalizedEmail.length > EMAIL_MAX_LENGTH ||
            !EMAIL_PATTERN.test(normalizedEmail)
        ) {
            errors.push("A valid email address is required.");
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

    // Optional display name
    if (displayName !== undefined && displayName !== null) {
        if (typeof displayName !== "string") {
            errors.push("Display name must be a string.");
        } else if (
            displayName.trim().length > DISPLAY_NAME_MAX_LENGTH
        ) {
            errors.push(
                `Display name must not exceed ${DISPLAY_NAME_MAX_LENGTH} characters.`
            );
        }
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
            username: username.trim(),
            email: email.trim().toLowerCase(),
            password,
            displayName: displayName?.trim() || null,
        },
    };
}
