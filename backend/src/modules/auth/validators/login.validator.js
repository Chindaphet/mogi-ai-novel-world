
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
            errors: ["Thông tin đăng nhập phải ở dạng đối tượng."],
            data: null,
        };
    }

    const { identifier, password } = input;

    // Email or username
    if (typeof identifier !== "string") {
        errors.push("Vui lòng nhập email hoặc tên người dùng.");
    } else {
        const normalizedIdentifier = identifier.trim();

        if (normalizedIdentifier.length === 0) {
            errors.push("Vui lòng nhập email hoặc tên người dùng.");
        }

        if (normalizedIdentifier.length > IDENTIFIER_MAX_LENGTH) {
            errors.push(
                `Email hoặc tên người dùng không được vượt quá ${IDENTIFIER_MAX_LENGTH} ký tự.`
            );
        }
    }

    // Password
    if (typeof password !== "string") {
        errors.push("Vui lòng nhập mật khẩu.");
    } else if (password.length < PASSWORD_MIN_LENGTH) {
        errors.push(
            `Mật khẩu phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự.`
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
