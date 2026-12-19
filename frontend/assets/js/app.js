
/* ========================================
   MOGI - AI NOVEL WORLD
   Main JavaScript
======================================== */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
    initializeNavigation();
    initializeSmoothScroll();
    initializePage();
});

// Navigation active state
function initializeNavigation() {
    const currentPage = window.location.pathname;
    const navLinks = document.querySelectorAll(".nav-links a");

    navLinks.forEach((link) => {
        const linkUrl = new URL(link.href, window.location.origin);

        if (linkUrl.pathname === currentPage) {
            link.classList.add("active");
        }
    });
}

// Smooth scrolling for internal links
function initializeSmoothScroll() {
    const links = document.querySelectorAll('a[href^="#"]');

    links.forEach((link) => {
        link.addEventListener("click", (event) => {
            const targetId = link.getAttribute("href");

            if (!targetId || targetId === "#") return;

            const target = document.querySelector(targetId);

            if (!target) return;

            event.preventDefault();

            target.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        });
    });
}

// Page initialization
function initializePage() {
    console.log("MOGI Frontend Initialized");
    console.log("Version: Prototype 1.0");
    console.log("Status: Ready");
}

/* ========================================
   CHARACTER DISCOVERY
======================================== */

function initializeCharacterDiscovery() {
    const searchInput = document.getElementById("characterSearch");
    const categorySelect = document.getElementById("characterCategory");
    const characterCards = document.querySelectorAll(".character-card");
    const emptyMessage = document.getElementById("emptyMessage");

    // Run only on pages that contain character discovery controls.
    if (!searchInput || !categorySelect || !emptyMessage) {
        return;
    }

    function filterCharacters() {
        const searchText = searchInput.value.trim().toLowerCase();
        const selectedCategory = categorySelect.value;

        let visibleCount = 0;

        characterCards.forEach((card) => {
            const name = card.dataset.name.toLowerCase();
            const category = card.dataset.category.toLowerCase();
            const description = card.querySelector("p").textContent.toLowerCase();

            const matchesSearch =
                name.includes(searchText) ||
                description.includes(searchText);

            const matchesCategory =
                selectedCategory === "all" ||
                category === selectedCategory;

            const shouldShow = matchesSearch && matchesCategory;

            card.hidden = !shouldShow;

            if (shouldShow) {
                visibleCount++;
            }
        });

        emptyMessage.hidden = visibleCount !== 0;
    }

    searchInput.addEventListener("input", filterCharacters);
    categorySelect.addEventListener("change", filterCharacters);

    // Display all characters when the page first loads.
    filterCharacters();

    console.log("Character Discovery Initialized");
}

// Initialize character discovery when the page is ready.
document.addEventListener("DOMContentLoaded", () => {
    initializeCharacterDiscovery();
});

/* ========================================
   CHARACTER PROFILE
======================================== */

function initializeCharacterProfile() {
    const profileName = document.getElementById("profileName");

    if (!profileName) return;

    const characters = {
        aria: {
            name: "Aria",
            category: "NHÂN VẬT GIẢ TƯỞNG",
            tagline: "Người bảo vệ vương quốc cổ đại",
            symbol: "✦",
            description: "Aria là một nữ pháp sư bí ẩn, người bảo vệ những bí mật của một vương quốc cổ đại.",
            personality: "Thông minh, bí ẩn, tốt bụng và luôn hết lòng bảo vệ những người mà cô tin tưởng.",
            background: "Sinh ra tại một vương quốc phép thuật cổ xưa, Aria đã dành nhiều năm để bảo vệ những bí mật của nơi này.",
            theme: "aria-art", image: "../assets/images/Aria.jpg"
        },
        leon: {
            name: "Leon",
            category: "NHÂN VẬT LÃNG MẠN",
            tagline: "Hoàng tử ẩn sau vẻ ngoài lạnh lùng",
            symbol: "♛",
            description: "Leon là một hoàng tử trầm lặng, hiếm khi thể hiện cảm xúc của mình với người khác.",
            personality: "Kiệm lời, thông minh, trung thành, chu đáo và âm thầm dịu dàng.",
            background: "Là thái tử của vương quốc, Leon đã dành cả cuộc đời để thực hiện những kỳ vọng hoàng gia, đồng thời che giấu cảm xúc thật của mình.",
            theme: "leon-art", image: "../assets/images/Leon.jpg"
        },
        ethan: {
            name: "Ethan",
            category: "NHÂN VẬT BÍ ẨN",
            tagline: "Thám tử truy tìm sự thật",
            symbol: "☾",
            description: "Ethan là một thám tử đang điều tra một vụ án bí ẩn xảy ra trong quá khứ.",
            personality: "Tinh ý, có óc phân tích, điềm tĩnh, tò mò và quyết đoán.",
            background: "Sau khi phát hiện một sự kiện không thể lý giải, Ethan đã dành cả cuộc đời để tìm ra sự thật.",
            theme: "ethan-art", image: "../assets/images/Ethan.jpg"
        }
    };

    const params = new URLSearchParams(window.location.search);
    const characterId = params.get("id") || "aria";
    const character = characters[characterId];

    if (!character) {
        profileName.textContent = "Không tìm thấy nhân vật";
        document.getElementById("profileDescription").textContent =
            "Không tìm thấy nhân vật mà bạn yêu cầu.";
        document.getElementById("profileTagline").textContent = "";
        document.getElementById("profilePersonality").textContent = "";
        document.getElementById("profileBackground").textContent = "";
        document.getElementById("startConversation").disabled = true;
        return;
    }

    document.title = `${character.name} - MOGI`;

    document.getElementById("profileCategory").textContent = character.category;
    document.getElementById("profileName").textContent = character.name;
    document.getElementById("profileTagline").textContent = character.tagline;
    const profileImage = document.getElementById("profileImage");
    profileImage.src = character.image;
    profileImage.alt = `Ảnh chân dung nhân vật ${character.name}`;
    document.getElementById("profileDescription").textContent = character.description;
    document.getElementById("profilePersonality").textContent = character.personality;
    document.getElementById("profileBackground").textContent = character.background;

    const profileArt = document.getElementById("profileArt");
    profileArt.classList.remove("aria-art", "leon-art", "ethan-art");
    profileArt.classList.add(character.theme);

    document.getElementById("startConversation").addEventListener("click", async (event) => {
        event.preventDefault();

        const startButton = event.currentTarget;
        startButton.disabled = true;

        try {
            const chatUrl = getChatRoomUrl(characterId);
            const authenticated = await checkCharacterAccessSession();

            if (authenticated) {
                window.location.assign(chatUrl.href);
                return;
            }

            const loginUrl = getRegisterUrlForDestination(chatUrl);
            window.location.assign(loginUrl.href);
        } catch (error) {
            console.error("Unable to start conversation:", error);

            window.alert(
                "Không thể xác minh phiên đăng nhập của bạn. Vui lòng kiểm tra xem máy chủ MOGI có đang hoạt động hay không và thử lại."
            );

            startButton.disabled = false;
        }
    });
}

/* Character profile page initialization */
document.addEventListener("DOMContentLoaded", () => {
    initializeCharacterProfile();
});

/* ========================================
   CHARACTER PROFILE NAVIGATION
======================================== */

const MOGI_AUTH_API =
    window.location.hostname === "127.0.0.1" &&
    window.location.port === "6616"
        ? "http://127.0.0.1:9165/api"
        : "/api";

function getCharacterDetailUrl(characterId) {
    const allowedCharacters = ["aria", "leon", "ethan"];

    if (!allowedCharacters.includes(characterId)) {
        throw new Error("Invalid character ID");
    }

    const onPagesDirectory =
        window.location.pathname.includes("/pages/");

    const pagesUrl = new URL(
        onPagesDirectory ? "./" : "./pages/",
        window.location.href
    );

    return new URL(
        `character-detail.html?id=${encodeURIComponent(characterId)}`,
        pagesUrl
    );
}

async function checkCharacterAccessSession() {
    const response = await fetch(`${MOGI_AUTH_API}/auth/me`, {
        method: "GET",
        credentials: "include",
        headers: {
            Accept: "application/json"
        }
    });

    if (response.status === 401) {
        return false;
    }

    if (!response.ok) {
        throw new Error(
            `Session verification failed: HTTP ${response.status}`
        );
    }

    return true;
}

function getChatRoomUrl(characterId) {
    const allowedCharacters = ["aria", "leon", "ethan"];

    if (!allowedCharacters.includes(characterId)) {
        throw new Error("Invalid character ID");
    }

    const pagesUrl = new URL("./", window.location.href);

    const chatUrl = new URL("chat.html", pagesUrl);
    chatUrl.searchParams.set("character", characterId);

    return chatUrl;
}

function getRegisterUrlForDestination(destinationUrl) {
    const pagesUrl = new URL("./", destinationUrl);
    const registerUrl = new URL("register.html", pagesUrl);

    registerUrl.searchParams.set(
        "next",
        destinationUrl.pathname + destinationUrl.search
    );

    return registerUrl;
}

function closeJoinMogiModal() {
    const modal = document.getElementById("joinMogiModal");

    if (!modal) return;

    modal.hidden = true;

    if (modal.previousFocus instanceof HTMLElement) {
        modal.previousFocus.focus();
    }
}

function openJoinMogiModal(detailUrl, errorMessage = "") {
    const modal = document.getElementById("joinMogiModal");

    if (!modal) {
        console.error("Join MOGI modal has not been added to this page.");
        window.alert(
            errorMessage ||
            "Vui lòng thử lại sau khi trang được cập nhật."
        );
        return;
    }

    const registerLink = document.getElementById("joinMogiRegister");
    const loginLink = document.getElementById("joinMogiLogin");
    const errorElement = document.getElementById("joinMogiError");

    modal.previousFocus = document.activeElement;

    if (errorMessage) {
        if (registerLink) registerLink.hidden = true;
        if (loginLink) loginLink.hidden = true;

        if (errorElement) {
            errorElement.textContent = errorMessage;
            errorElement.hidden = false;
        }
    } else {
        const next = detailUrl.pathname + detailUrl.search;
        const isPagesPath = detailUrl.pathname
            .split("/")
            .includes("pages");

        const pagesUrl = isPagesPath
            ? new URL("./", detailUrl)
            : new URL("./pages/", detailUrl);

        const registerUrl = new URL("register.html", pagesUrl);
        const loginUrl = new URL("login.html", pagesUrl);

        registerUrl.searchParams.set("next", next);
        loginUrl.searchParams.set("next", next);

        if (registerLink) {
            registerLink.href = registerUrl.href;
            registerLink.hidden = false;
        }

        if (loginLink) {
            loginLink.href = loginUrl.href;
            loginLink.hidden = false;
        }

        if (errorElement) {
            errorElement.textContent = "";
            errorElement.hidden = true;
        }
    }

    modal.hidden = false;

    const closeButton = document.getElementById("joinMogiClose");

    if (closeButton) {
        closeButton.focus();
    }
}

async function handleCharacterAccess(characterId, event) {
    if (event) {
        event.preventDefault();
    }

    let detailUrl;

    try {
        detailUrl = getCharacterDetailUrl(characterId);
    } catch (error) {
        console.error(error.message);
        return;
    }

    try {
        const authenticated = await checkCharacterAccessSession();

        if (authenticated) {
            window.location.assign(detailUrl.href);
            return;
        }

        openJoinMogiModal(detailUrl);
    } catch (error) {
        console.error("Unable to verify authentication:", error);

        openJoinMogiModal(
            null,
            "Không thể xác minh phiên đăng nhập của bạn. Vui lòng kiểm tra xem máy chủ MOGI có đang hoạt động hay không và thử lại."
        );
    }
}

function initializeJoinMogiModal() {
    const modal = document.getElementById("joinMogiModal");

    if (!modal) return;

    const closeButton = document.getElementById("joinMogiClose");
    const laterButton = document.getElementById("joinMogiLater");

    [closeButton, laterButton].forEach((button) => {
        if (button) {
            button.addEventListener("click", closeJoinMogiModal);
        }
    });

    modal.addEventListener("click", (event) => {
        if (event.target === modal ||
            event.target.hasAttribute("data-close-join-modal")) {
            closeJoinMogiModal();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !modal.hidden) {
            closeJoinMogiModal();
        }
    });
}

function initializeCharacterNavigation() {
    const characterButtons = document.querySelectorAll(
        ".character-button[data-character]"
    );

    const characterLinks = document.querySelectorAll(
        "[data-character-access]"
    );

    characterButtons.forEach((button) => {
        button.addEventListener("click", (event) => {
            handleCharacterAccess(button.dataset.character, event);
        });
    });

    characterLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            handleCharacterAccess(link.dataset.characterAccess, event);
        });
    });
}

function initializeChatListNavigation() {
    const chatListLink = document.querySelector(
        "[data-chat-list-access]"
    );

    if (!chatListLink) return;

    chatListLink.addEventListener("click", async (event) => {
        event.preventDefault();

        const chatListUrl = new URL(
            chatListLink.href,
            window.location.href
        );

        try {
            const authenticated = await checkCharacterAccessSession();

            if (authenticated) {
                window.location.assign(chatListUrl.href);
                return;
            }

            openJoinMogiModal(chatListUrl);
        } catch (error) {
            console.error(
                "Unable to verify Chat List access:",
                error
            );

            openJoinMogiModal(
                null,
                "Không thể xác minh phiên đăng nhập của bạn. Vui lòng thử lại."
            );
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    initializeJoinMogiModal();
    initializeCharacterNavigation();
    initializeChatListNavigation();
});
/* ========================================
   STEP 4.3 - CHAT CHARACTER INTEGRATION
======================================== */

function initializeChatRoom() {
    const chatMessages = document.getElementById("chatMessages");

    if (!chatMessages) return;

    const characters = {
        aria: {
            name: "Aria",
            category: "Pháp sư giả tưởng",
            description: "Một nữ pháp sư bí ẩn nắm giữ những bí mật của thế giới phép thuật cổ xưa.",
            personality: "Thông minh, bí ẩn, tốt bụng và luôn bảo vệ những người mà cô tin tưởng.",
            symbol: "✦",
            greeting: "Chào mừng bạn, lữ khách. Ta đã chờ bạn từ lâu. Điều gì đưa bạn đến thế giới phép thuật này?"
        },

        leon: {
            name: "Leon",
            category: "Hoàng tử lãng mạn",
            description: "Một hoàng tử có vẻ ngoài điềm tĩnh nhưng ẩn chứa một trái tim phức tạp.",
            personality: "Kiệm lời, thông minh, trung thành, chu đáo và âm thầm dịu dàng.",
            symbol: "♛",
            greeting: "Cuối cùng em cũng đến. Ta đã bắt đầu tự hỏi khi nào mới được gặp lại em."
        },

        ethan: {
            name: "Ethan",
            category: "Thám tử bí ẩn",
            description: "Một thám tử luôn chú ý đến những chi tiết mà người khác thường bỏ qua.",
            personality: "Tinh ý, có óc phân tích, điềm tĩnh, tò mò và quyết đoán.",
            symbol: "⌕",
            greeting: "Thú vị thật. Tôi không ngờ bạn sẽ đến. Có lẽ bạn có thể giúp tôi giải quyết một bí ẩn."
        }
    };

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("character") || "aria";

    const characterId = characters[requestedId] ? requestedId : "aria";
    const character = characters[characterId];

    // Chat Header
    const nameElement = document.getElementById("chatCharacterName");
    const symbolElement = document.getElementById("chatCharacterSymbol");

    if (nameElement) nameElement.textContent = character.name;
    if (symbolElement) symbolElement.textContent = character.symbol;

    // Character Sidebar
    const sidebarName = document.getElementById("sidebarCharacterName");
    const sidebarDescription = document.getElementById("sidebarCharacterDescription");
    const sidebarPersonality = document.getElementById("sidebarCharacterPersonality");
    const sidebarSymbol = document.getElementById("sidebarCharacterSymbol");
    const toggleName = document.getElementById("sidebarToggleCharacterName");

    if (sidebarName) sidebarName.textContent = character.name;
    if (sidebarDescription) sidebarDescription.textContent = character.description;
    if (sidebarPersonality) sidebarPersonality.textContent = character.personality;
    if (sidebarSymbol) sidebarSymbol.textContent = character.symbol;
    if (toggleName) toggleName.textContent = character.name;

    // Browser title and character identity
    document.title = `${character.name} - Trò chuyện trên MOGI`;

    document.body.dataset.character = characterId;

    console.log(`Chat Character Initialized: ${character.name}`);
}




/* ========================================
   STEP 4.4 - CHAT MESSAGE SYSTEM
======================================== */

function initializeChatMessaging() {
    const messages = document.getElementById("chatMessages");
    const input = document.getElementById("chatInput");
    const form = document.getElementById("chatForm");

    const clearButton = document.getElementById("clearConversationButton");
    const modal = document.getElementById("clearConfirmModal");
    const cancelButton = document.getElementById("cancelClearButton");
    const confirmButton = document.getElementById("confirmClearButton");

    if (!messages || !input || !form) return;

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("character") || "aria";
    const allowedCharacters = ["aria", "leon", "ethan"];

    const characterId = allowedCharacters.includes(requestedId)
        ? requestedId
        : "aria";

    let conversationId = params.get("conversationId");

    const characterName =
        document.getElementById("chatCharacterName")?.textContent.trim() || "Character";

    const sendButton = form.querySelector('button[type="submit"]');

    let typingIndicator = null;
    let isBusy = false;
    let historyReady = false;

    const conversationUrl =
        `${MOGI_AUTH_API}/conversations/${encodeURIComponent(characterId)}`;

    async function requestConversationApi(method, suffix = "", payload = null) {
        const options = {
            method,
            credentials: "include",
            headers: { Accept: "application/json" }
        };

        if (payload !== null) {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(payload);
        }

        const response = await fetch(`${conversationUrl}${suffix}`, options);
        const result = await response.json().catch(() => null);

        if (response.status === 401) {
            const error = new Error("Authentication required.");
            error.status = 401;
            throw error;
        }

        if (!response.ok || !result?.success) {
            const error = new Error(
                result?.message || `Yêu cầu API cuộc trò chuyện thất bại (${response.status}).`
            );
            error.status = response.status;
            throw error;
        }

        return result.data;
    }

    function updateConversationUrl(id) {
        if (!id) return;

        conversationId = id;

        const url = new URL(window.location.href);
        url.searchParams.set("character", characterId);
        url.searchParams.set("conversationId", id);

        window.history.replaceState({}, "", url);
    }

    function setControlsDisabled(disabled) {
        input.disabled = disabled;

        if (sendButton) sendButton.disabled = disabled;

        if (clearButton) {
            clearButton.disabled = disabled || !conversationId;
        }
    }

    function addMessage(sender, text, type) {
        if (typeof text !== "string") return;

        const message = document.createElement("div");
        message.className = `chat-message ${type}`;

        const senderElement = document.createElement("div");
        senderElement.className = "message-sender";
        senderElement.textContent = sender;

        const textElement = document.createElement("p");
        textElement.textContent = text;

        message.append(senderElement, textElement);
        messages.appendChild(message);

        messages.scrollTop = messages.scrollHeight;
    }

    function showWelcomeMessage() {
        addMessage(
            characterName,
            "Xin chào! Rất vui khi bạn có mặt ở đây. Hãy cùng bắt đầu câu chuyện của chúng ta nhé.",
            "ai-message"
        );
    }

    function renderHistory(history) {
        messages.innerHTML = "";

        if (!Array.isArray(history) || history.length === 0) {
            showWelcomeMessage();
            return;
        }

        history.forEach((item) => {
            if (
                !item ||
                typeof item.content !== "string" ||
                !["USER", "CHARACTER"].includes(item.sender)
            ) return;

            if (item.sender === "USER") {
                addMessage("Bạn", item.content, "user-message");
            } else {
                addMessage(characterName, item.content, "ai-message");
            }
        });

        messages.scrollTop = messages.scrollHeight;
    }

    function showTypingIndicator() {
        const indicator = document.createElement("div");
        indicator.className = "typing-indicator";

        const sender = document.createElement("div");
        sender.className = "typing-sender";
        sender.textContent = characterName;

        const dots = document.createElement("div");
        dots.className = "typing-dots";

        for (let i = 0; i < 3; i++) {
            dots.appendChild(document.createElement("span"));
        }

        indicator.append(sender, dots);
        messages.appendChild(indicator);
        messages.scrollTop = messages.scrollHeight;

        return indicator;
    }

    function removeTypingIndicator() {
        typingIndicator?.remove();
        typingIndicator = null;
    }

    function redirectToChatLogin() {
        removeTypingIndicator();
        setControlsDisabled(true);

        const chatUrl = getChatRoomUrl(characterId);

        if (conversationId) {
            chatUrl.searchParams.set("conversationId", conversationId);
        }

        const loginUrl = getRegisterUrlForDestination(chatUrl);
        window.location.assign(loginUrl.href);
    }

    function closeModal() {
        if (!modal) return;

        modal.hidden = true;
        clearButton?.focus();
    }

    function openModal() {
        if (!modal || isBusy || !historyReady || !conversationId) return;

        modal.hidden = false;
        confirmButton?.focus();
    }

    async function loadHistory() {
        setControlsDisabled(true);

        try {
            const suffix = conversationId
                ? `?conversationId=${encodeURIComponent(conversationId)}`
                : "";

            const data = await requestConversationApi("GET", suffix);

            if (data.conversation?.conversation_id) {
                updateConversationUrl(data.conversation.conversation_id);
            }

            renderHistory(data.messages);

            historyReady = true;
            setControlsDisabled(false);
        } catch (error) {
            console.error("Unable to load conversation history:", error);

            if (error.status === 401) {
                redirectToChatLogin();
                return;
            }

            messages.textContent =
                "Không thể tải lịch sử trò chuyện. Vui lòng kiểm tra máy chủ MOGI và tải lại trang này.";

            historyReady = false;
            setControlsDisabled(true);
        }
    }

    async function sendMessage(event) {
        event.preventDefault();

        const text = input.value.trim();

        if (!text || isBusy || !historyReady) return;

        isBusy = true;
        setControlsDisabled(true);

        let optimisticMessage = null;

        try {
            const authenticated = await checkCharacterAccessSession();

            if (!authenticated) {
                redirectToChatLogin();
                return;
            }

            addMessage("Bạn", text, "user-message");
            optimisticMessage = messages.lastElementChild;

            input.value = "";
            typingIndicator = showTypingIndicator();

            const payload = { content: text };

            if (conversationId) {
                payload.conversationId = conversationId;
            }

            const data = await requestConversationApi(
                "POST",
                "/messages",
                payload
            );

            removeTypingIndicator();

            if (data.conversationId) {
                updateConversationUrl(data.conversationId);
            }

            if (!Array.isArray(data.messages)) {
                throw new Error("Phản hồi tin nhắn từ máy chủ không hợp lệ.");
            }

            data.messages.forEach((item) => {
                if (
                    item &&
                    typeof item.content === "string" &&
                    item.sender === "CHARACTER"
                ) {
                    addMessage(characterName, item.content, "ai-message");
                }
            });

            input.focus();

            if (data.replyType === "MOCK") {
                console.info("Conversation reply type: MOCK");
            }
        } catch (error) {
            removeTypingIndicator();
            console.error("Unable to send conversation message:", error);

            if (error.status === 401) {
                redirectToChatLogin();
                return;
            }

            optimisticMessage?.remove();

            if (!input.value) input.value = text;

            input.focus();

            window.alert(
                `Không thể gửi tin nhắn. ${error.message}\nTin nhắn của bạn chưa được xác nhận là đã lưu.`
            );
        } finally {
            isBusy = false;

            if (historyReady) setControlsDisabled(false);
        }
    }

    async function deleteCurrentConversation() {
        if (isBusy || !historyReady || !conversationId) return;

        isBusy = true;
        setControlsDisabled(true);

        if (confirmButton) confirmButton.disabled = true;

        try {
            const authenticated = await checkCharacterAccessSession();

            if (!authenticated) {
                redirectToChatLogin();
                return;
            }

            await requestConversationApi(
                "DELETE",
                `/${encodeURIComponent(conversationId)}`
            );

            window.location.assign("chat-list.html");
        } catch (error) {
            console.error("Unable to delete conversation:", error);

            if (error.status === 401) {
                redirectToChatLogin();
                return;
            }

            window.alert(
                `Không thể xóa cuộc trò chuyện. ${error.message}\nCuộc trò chuyện chưa được xác nhận là đã xóa.`
            );
        } finally {
            isBusy = false;

            if (confirmButton) confirmButton.disabled = false;

            if (historyReady) setControlsDisabled(false);
        }
    }

    if (modal) {
        const title = modal.querySelector("#confirmTitle");
        const message = modal.querySelector("#confirmMessage");

        if (title) title.textContent = "Xóa cuộc trò chuyện?";
        if (message) {
            message.textContent =
                "Bạn có chắc chắn muốn xóa phòng trò chuyện này không?";
        }
    }

    form.addEventListener("submit", sendMessage);

    clearButton?.addEventListener("click", openModal);
    cancelButton?.addEventListener("click", closeModal);
    confirmButton?.addEventListener("click", deleteCurrentConversation);

    modal?.querySelector(".confirm-modal-backdrop")
        ?.addEventListener("click", closeModal);

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && modal && !modal.hidden) {
            closeModal();
        }
    });

    loadHistory();
}

function initializeChatBackground() {
    const characterId = new URLSearchParams(
        window.location.search
    ).get("character") || "aria";

    const allowedCharacters = ["aria", "leon", "ethan"];

    const selectedCharacter = allowedCharacters.includes(characterId)
        ? characterId
        : "aria";

    const imageFiles = {
    aria: "Aria.jpg",
    leon: "Leon.jpg",
    ethan: "Ethan.jpg"
};

const imagePath = `../assets/images/${imageFiles[selectedCharacter]}`;

    const chatMain = document.querySelector(".chat-main");
    const characterArt = document.getElementById("chatCharacterArt");

    if (chatMain) {
        chatMain.style.backgroundImage = `
            linear-gradient(
                rgba(11, 7, 20, 0.72),
                rgba(11, 7, 20, 0.88)
            ),
            url("${imagePath}")
        `;

        chatMain.style.backgroundSize = "cover";
        chatMain.style.backgroundPosition = "center";
        chatMain.style.backgroundRepeat = "no-repeat";
    }

    if (characterArt) {
        characterArt.style.backgroundImage = `
            linear-gradient(
                rgba(11, 7, 20, 0.25),
                rgba(11, 7, 20, 0.45)
            ),
            url("${imagePath}")
        `;

        characterArt.style.backgroundSize = "cover";
        characterArt.style.backgroundPosition = "center";
    }
}



/* =================================
   MOGI - Character Sidebar Controls
================================= */

/* ========================================
   PHASE 9.4.8 - CHAT SESSION GATE
======================================== */

async function initializeChatWithAuthentication() {
    const chatMessages = document.getElementById("chatMessages");

    if (!chatMessages) return;

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("character") || "aria";
    const allowedCharacters = ["aria", "leon", "ethan"];

    const characterId = allowedCharacters.includes(requestedId)
        ? requestedId
        : "aria";

    try {
        const authenticated = await checkCharacterAccessSession();

        if (!authenticated) {
            const chatUrl = getChatRoomUrl(characterId);
            const loginUrl = getRegisterUrlForDestination(chatUrl);

            window.location.assign(loginUrl.href);
            return;
        }

        initializeChatRoom();
        initializeChatMessaging();
        initializeChatBackground();
        initializeCharacterSidebar();

    } catch (error) {
        console.error("Chat session verification failed:", error);

        chatMessages.textContent =
            "Không thể xác minh phiên đăng nhập của bạn. Vui lòng kiểm tra xem máy chủ MOGI có đang hoạt động hay không và tải lại trang này.";

        const chatForm = document.getElementById("chatForm");
        const chatInput = document.getElementById("chatInput");
        const clearButton = document.getElementById("clearConversationButton");

        if (chatForm) {
            chatForm.querySelectorAll("button").forEach((button) => {
                button.disabled = true;
            });
        }

        if (chatInput) chatInput.disabled = true;
        if (clearButton) clearButton.disabled = true;
    }
}

document.addEventListener(
    "DOMContentLoaded",
    initializeChatWithAuthentication
);

function initializeCharacterSidebar() {

    const sidebar = document.getElementById("characterSidebar");
    const toggleButton = document.getElementById("characterSidebarToggle");
    const closeButton = document.getElementById("characterSidebarClose");
    const backdrop = document.getElementById("characterSidebarBackdrop");

    const characterName = document.getElementById("chatCharacterName");
    const toggleCharacterName = document.getElementById("sidebarToggleCharacterName");

    if (!sidebar || !toggleButton || !closeButton || !backdrop) {
        return;
    }

    function openSidebar() {
        sidebar.classList.add("is-open");
        backdrop.hidden = false;

        requestAnimationFrame(() => {
            backdrop.classList.add("is-visible");
        });

        sidebar.setAttribute("aria-hidden", "false");
        toggleButton.setAttribute("aria-expanded", "true");

        closeButton.focus();
    }

    function closeSidebar() {
        sidebar.classList.remove("is-open");
        backdrop.classList.remove("is-visible");

        sidebar.setAttribute("aria-hidden", "true");
        toggleButton.setAttribute("aria-expanded", "false");

        window.setTimeout(() => {
            if (!sidebar.classList.contains("is-open")) {
                backdrop.hidden = true;
            }
        }, 350);

        toggleButton.focus();
    }

    toggleButton.addEventListener("click", openSidebar);
    closeButton.addEventListener("click", closeSidebar);
    backdrop.addEventListener("click", closeSidebar);

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && sidebar.classList.contains("is-open")) {
            closeSidebar();
        }
    });

    if (characterName && toggleCharacterName) {
        toggleCharacterName.textContent = characterName.textContent.trim();
    }
}



function initializeChatList() {
    const list = document.getElementById("conversationList");

    if (!list) return;

    const status = document.getElementById("conversationListStatus");
    const createButtons = document.querySelectorAll("[data-create-conversation]");

    const characters = {
        aria: {
            name: "Aria",
            category: "Pháp sư giả tưởng",
            symbol: "✦",
            image: "../assets/images/Aria.jpg"
        },
        leon: {
            name: "Leon",
            category: "Hoàng tử lãng mạn",
            symbol: "♛",
            image: "../assets/images/Leon.jpg"
        },
        ethan: {
            name: "Ethan",
            category: "Thám tử bí ẩn",
            symbol: "⌕",
            image: "../assets/images/Ethan.jpg"
        }
    };

    function setStatus(message, isError = false) {
        if (!status) return;

        status.textContent = message;
        status.classList.toggle("is-error", isError);
    }

    function redirectToRegister() {
        const destination = new URL(window.location.href);
        const loginUrl = getRegisterUrlForDestination(destination);

        window.location.assign(loginUrl.href);
    }

    async function apiRequest(path, method = "GET", payload = null) {
        const options = {
            method,
            credentials: "include",
            headers: { Accept: "application/json" }
        };

        if (payload !== null) {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(payload);
        }

        const response = await fetch(`${MOGI_AUTH_API}${path}`, options);
        const result = await response.json().catch(() => null);

        if (response.status === 401) {
            const error = new Error("Authentication required.");
            error.status = 401;
            throw error;
        }

        if (!response.ok || !result?.success) {
            const error = new Error(
                result?.message || `Yêu cầu thất bại (${response.status}).`
            );
            error.status = response.status;
            throw error;
        }

        return result.data;
    }

    function formatDate(value) {
        if (!value) return "";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "";

        return date.toLocaleString();
    }

    function openConversation(characterId, conversationId) {
        const url = getChatRoomUrl(characterId);

        url.searchParams.set("conversationId", conversationId);

        window.location.assign(url.href);
    }

    function renderConversations(conversations) {
        list.replaceChildren();

        if (!Array.isArray(conversations) || conversations.length === 0) {
            const empty = document.createElement("div");
            empty.className = "conversation-empty";

            const heading = document.createElement("h3");
            heading.textContent = "Chưa có cuộc trò chuyện nào";

            const description = document.createElement("p");
            description.textContent =
                "Hãy chọn một nhân vật ở phía trên để bắt đầu câu chuyện mới.";

            empty.append(heading, description);
            list.appendChild(empty);
            return;
        }

        conversations.forEach((conversation) => {
            if (!conversation || typeof conversation !== "object") return;

            const character = characters[conversation.character_id];

            if (!character || !conversation.conversation_id) return;

            const card = document.createElement("article");
            card.className = "conversation-card";

            const main = document.createElement("button");
            main.type = "button";
            main.className = "conversation-open";

            const image = document.createElement("img");
            image.className = "conversation-avatar";
            image.src = character.image;
            image.alt = `Ảnh chân dung nhân vật ${character.name}`;

            const details = document.createElement("span");
            details.className = "conversation-details";

            const title = document.createElement("strong");
            title.textContent = character.name;

            const category = document.createElement("span");
            category.className = "conversation-category";
            category.textContent = character.category;

            const preview = document.createElement("span");
            preview.className = "conversation-preview";
            preview.textContent =
                conversation.latest_message || conversation.title || "Cuộc trò chuyện mới";

            const date = document.createElement("span");
            date.className = "conversation-date";
            date.textContent = formatDate(conversation.latest_message_at);

            details.append(title, category, preview, date);
            main.append(image, details);

            main.addEventListener("click", () => {
                openConversation(
                    conversation.character_id,
                    conversation.conversation_id
                );
            });

            const actions = document.createElement("div");
            actions.className = "conversation-actions";

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "conversation-delete";
            deleteButton.textContent = "Xóa";
            deleteButton.setAttribute(
                "aria-label",
                `Xóa cuộc trò chuyện với ${character.name}`
            );

            deleteButton.addEventListener("click", async () => {
                if (!window.confirm("Bạn có chắc chắn muốn xóa phòng trò chuyện này không? Hành động này không thể hoàn tác.")) {
                    return;
                }

                deleteButton.disabled = true;

                try {
                    await apiRequest(
                        `/conversations/${encodeURIComponent(conversation.character_id)}/${encodeURIComponent(conversation.conversation_id)}`,
                        "DELETE"
                    );

                    await loadConversations();
                } catch (error) {
                    console.error("Unable to delete conversation:", error);

                    if (error.status === 401) {
                        redirectToRegister();
                        return;
                    }

                    window.alert(`Không thể xóa cuộc trò chuyện. ${error.message}`);
                    deleteButton.disabled = false;
                }
            });

            actions.appendChild(deleteButton);
            card.append(main, actions);
            list.appendChild(card);
        });
    }

    async function loadConversations() {
        setStatus("Đang tải danh sách cuộc trò chuyện...");

        try {
            const data = await apiRequest("/conversations");

            renderConversations(data.conversations);

            const count = Array.isArray(data.conversations)
                ? data.conversations.length
                : 0;

            setStatus(`${count} cuộc trò chuyện`);
        } catch (error) {
            console.error("Unable to load conversations:", error);

            if (error.status === 401) {
                redirectToRegister();
                return;
            }

            setStatus(
                "Không thể tải danh sách cuộc trò chuyện. Vui lòng kiểm tra máy chủ MOGI và tải lại trang này.",
                true
            );
        }
    }

    createButtons.forEach((button) => {
        button.addEventListener("click", async () => {
            const characterId = button.dataset.createConversation;

            if (!Object.prototype.hasOwnProperty.call(characters, characterId)) {
                return;
            }

            button.disabled = true;
            setStatus(`Đang tạo cuộc trò chuyện mới với ${characters[characterId].name}...`);

            try {
                const data = await apiRequest(
                    `/conversations/${encodeURIComponent(characterId)}`,
                    "POST"
                );

                const conversationId =
                    data.conversation?.conversation_id;

                if (!conversationId) {
                    throw new Error("Máy chủ không trả về ID cuộc trò chuyện.");
                }

                openConversation(characterId, conversationId);
            } catch (error) {
                console.error("Unable to create conversation:", error);

                if (error.status === 401) {
                    redirectToRegister();
                    return;
                }

                setStatus(`Không thể tạo cuộc trò chuyện. ${error.message}`, true);
                button.disabled = false;
            }
        });
    });

    checkCharacterAccessSession()
        .then((authenticated) => {
            if (!authenticated) {
                redirectToRegister();
                return;
            }

            loadConversations();
        })
        .catch((error) => {
            console.error("Chat List session verification failed:", error);
            setStatus("Không thể xác minh phiên đăng nhập của bạn.", true);
        });
}

document.addEventListener("DOMContentLoaded", initializeChatList);