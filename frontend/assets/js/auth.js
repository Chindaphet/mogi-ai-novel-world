
"use strict";

/* ========================================
   MOGI AUTHENTICATION
======================================== */

const API_BASE_URL =
    window.location.hostname === "127.0.0.1" &&
    window.location.port === "6616"
        ? "http://127.0.0.1:9165/api"
        : "/api";

document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");

    preserveAuthSwitchLinks();

    if (loginForm) {
        initializeLoginForm(loginForm);
    }

    if (registerForm) {
        initializeRegisterForm(registerForm);
    }

    if (document.getElementById("authNav")) {
        initializeHomeAuthState();
    }
});

/* ========================================
   SHARED HELPERS
======================================== */

async function sendAuthRequest(endpoint, payload) {
    let response;

    try {
        response = await fetch(`${API_BASE_URL}/auth/${endpoint}`, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });
    } catch (error) {
        throw new Error(
            "Không thể kết nối đến máy chủ MOGI. Vui lòng thử lại."
        );
    }

    let result;

    try {
        result = await response.json();
    } catch (error) {
        throw new Error("Máy chủ trả về phản hồi không hợp lệ.");
    }

    if (!response.ok || result.success === false) {
        throw new Error(
            result.message || `Yêu cầu thất bại (${response.status}).`
        );
    }

    return result;
}

function showAuthMessage(element, message, type = "error") {
    if (!element) {
        return;
    }

    element.textContent = message;
    element.hidden = false;
    element.classList.toggle("is-success", type === "success");
}

function clearAuthMessage(element) {
    if (!element) {
        return;
    }

    element.textContent = "";
    element.hidden = true;
    element.classList.remove("is-success");
}

function setFormLoading(form, loading, buttonText) {
    const submitButton = form.querySelector('button[type="submit"]');

    if (!submitButton) {
        return;
    }

    if (loading) {
        submitButton.disabled = true;
        submitButton.textContent = "Vui lòng chờ...";
        return;
    }

    submitButton.disabled = false;
    submitButton.textContent = buttonText;
}

function getSafeNextUrl() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");

    if (!next || !next.startsWith("/") || next.startsWith("//")) {
        return "../index.html";
    }

    try {
        const target = new URL(next, window.location.origin);

        if (target.origin !== window.location.origin) {
            return "../index.html";
        }

        return target.href;
    } catch (error) {
        return "../index.html";
    }
}


function preserveAuthSwitchLinks() {
    const next = new URLSearchParams(window.location.search).get("next");

    if (!next) return;

    const links = document.querySelectorAll(
        'a[href="login.html"], a[href="register.html"]'
    );

    links.forEach((link) => {
        const target = new URL(link.href);

        target.searchParams.set("next", next);
        link.href = target.href;
    });
}

/* ========================================
   HOME AUTHENTICATION STATE
======================================== */

async function initializeHomeAuthState() {
    const nav = document.getElementById("authNav");

    if (!nav) {
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/auth/me`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (response.status === 401) {
            renderGuestNavigation(nav);
            return;
        }

        if (!response.ok) {
            throw new Error("Không thể xác minh trạng thái xác thực.");
        }

        const result = await response.json();
        const user = result?.data?.user;

        if (result.success !== true || !user) {
            throw new Error("Phản hồi xác thực không hợp lệ.");
        }

        renderAuthenticatedNavigation(nav, user);
    } catch (error) {
        renderUnavailableNavigation(nav);
        console.error("Home authentication check failed:", error);
    }
}

function createGetStartedButton() {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "nav-button";
    button.textContent = "Bắt đầu";
    button.style.cursor = "pointer";

    button.addEventListener("click", () => {
        if (typeof openJoinMogiModal !== "function") {
            console.error("Join MOGI modal function is unavailable.");
            return;
        }

        openJoinMogiModal(new URL(window.location.href));
    });

    return button;
}

function renderGuestNavigation(nav) {
    nav.replaceChildren(
        createGetStartedButton()
    );
}

function renderAuthenticatedNavigation(nav, user) {
    const displayName =
        user.profile?.displayName || user.username;

    const name = document.createElement("span");
    name.textContent = displayName;
    name.title = user.email || user.username;

    const logoutButton = document.createElement("button");
    logoutButton.type = "button";
    logoutButton.className = "nav-button";
    logoutButton.textContent = "Đăng xuất";
    logoutButton.style.background = "transparent";
    logoutButton.style.color = "inherit";
    logoutButton.style.cursor = "pointer";

    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        logoutButton.textContent = "Đang đăng xuất...";

        try {
            const response = await fetch(
                `${API_BASE_URL}/auth/logout`,
                {
                    method: "POST",
                    credentials: "include"
                }
            );

            if (response.status === 401) {
                renderGuestNavigation(nav);
                return;
            }

            const result = await response.json();

            if (!response.ok || result.success !== true) {
                throw new Error(
                    result.message || "Đăng xuất thất bại."
                );
            }

            renderGuestNavigation(nav);
        } catch (error) {
            logoutButton.disabled = false;
            logoutButton.textContent = "Đăng xuất";

            let status = nav.querySelector("[data-auth-error]");

            if (!status) {
                status = document.createElement("span");
                status.dataset.authError = "true";
                status.setAttribute("role", "status");
                nav.appendChild(status);
            }

            status.textContent = "Đăng xuất thất bại. Vui lòng thử lại.";

            console.error("Home logout failed:", error);
        }
    });

    nav.replaceChildren(name, logoutButton);
}

function renderUnavailableNavigation(nav) {
    const status = document.createElement("span");
    status.textContent = "Không thể xác thực";
    status.setAttribute("role", "status");

    nav.replaceChildren(
        status,
        createGetStartedButton()
    );
}

/* ========================================
   LOGIN
======================================== */

function initializeLoginForm(form) {
    const identifierInput = document.getElementById("loginIdentifier");
    const passwordInput = document.getElementById("loginPassword");
    const message = document.getElementById("loginMessage");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        clearAuthMessage(message);

        const identifier = identifierInput.value.trim();
        const password = passwordInput.value;

        if (!identifier || !password) {
            showAuthMessage(
                message,
                "Vui lòng nhập tên người dùng/email và mật khẩu."
            );
            return;
        }

        if (identifier.length > 255 || password.length < 8) {
            showAuthMessage(
                message,
                "Vui lòng kiểm tra thông tin đăng nhập."
            );
            return;
        }

        setFormLoading(form, true, "Đăng nhập");

        try {
            await sendAuthRequest("login", {
                identifier,
                password
            });

            window.location.assign(getSafeNextUrl());
        } catch (error) {
            showAuthMessage(message, error.message);
            setFormLoading(form, false, "Đăng nhập");
        }
    });
}

/* ========================================
   REGISTER
======================================== */

function initializeRegisterForm(form) {
    const usernameInput = document.getElementById("registerUsername");
    const emailInput = document.getElementById("registerEmail");
    const displayNameInput = document.getElementById("registerDisplayName");
    const passwordInput = document.getElementById("registerPassword");
    const message = document.getElementById("registerMessage");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        clearAuthMessage(message);

        const username = usernameInput.value.trim();
        const email = emailInput.value.trim().toLowerCase();
        const displayName = displayNameInput.value.trim();
        const password = passwordInput.value;

        if (!username || !email || !displayName || !password) {
            showAuthMessage(
                message,
                "Vui lòng điền đầy đủ các trường bắt buộc."
            );
            return;
        }

        if (username.length < 3 || username.length > 30) {
            showAuthMessage(
                message,
                "Tên người dùng phải có từ 3 đến 30 ký tự."
            );
            return;
        }

        if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showAuthMessage(
                message,
                "Vui lòng nhập địa chỉ email hợp lệ."
            );
            return;
        }

        if (displayName.length > 50) {
            showAuthMessage(
                message,
                "Tên hiển thị không được vượt quá 50 ký tự."
            );
            return;
        }

        if (password.length < 8) {
            showAuthMessage(
                message,
                "Mật khẩu phải có ít nhất 8 ký tự."
            );
            return;
        }

        setFormLoading(form, true, "Tạo tài khoản");

        try {
            await sendAuthRequest("register", {
                username,
                email,
                displayName,
                password
            });

            window.location.assign(getSafeNextUrl());
        } catch (error) {
            showAuthMessage(message, error.message);
            setFormLoading(form, false, "Tạo tài khoản");
        }
    });
}