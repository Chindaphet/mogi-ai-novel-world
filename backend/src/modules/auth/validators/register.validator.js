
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
            errors: ["Dữ liệu đăng ký phải ở dạng đối tượng."],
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
        errors.push("Vui lòng nhập tên người dùng.");
    } else {
        const normalizedUsername = username.trim();

        if (normalizedUsername.length < USERNAME_MIN_LENGTH) {
            errors.push(
                `Tên người dùng phải có ít nhất ${USERNAME_MIN_LENGTH} ký tự.`
            );
        }

        if (normalizedUsername.length > USERNAME_MAX_LENGTH) {
            errors.push(
                `Tên người dùng không được vượt quá ${USERNAME_MAX_LENGTH} ký tự.`
            );
        }
    }

    // Email
    if (typeof email !== "string") {
        errors.push("Vui lòng nhập email.");
    } else {
        const normalizedEmail = email.trim();

        if (
            normalizedEmail.length === 0 ||
            normalizedEmail.length > EMAIL_MAX_LENGTH ||
            !EMAIL_PATTERN.test(normalizedEmail)
        ) {
            errors.push("Vui lòng nhập địa chỉ email hợp lệ.");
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

    // Optional display name
    if (displayName !== undefined && displayName !== null) {
        if (typeof displayName !== "string") {
            errors.push("Tên hiển thị phải là một chuỗi ký tự.");
        } else if (
            displayName.trim().length > DISPLAY_NAME_MAX_LENGTH
        ) {
            errors.push(
                `Tên hiển thị không được vượt quá ${DISPLAY_NAME_MAX_LENGTH} ký tự.`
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
