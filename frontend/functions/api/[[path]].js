export async function onRequest(context) {
    const { request, env } = context;
    const backendOrigin = env.MOGI_API_ORIGIN?.trim();

    if (!backendOrigin) {
        return Response.json(
            {
                success: false,
                message: "API proxy is not configured.",
            },
            { status: 500 }
        );
    }

    let targetUrl;

    try {
        const backendUrl = new URL(backendOrigin);

        if (
            !["https:", "http:"].includes(backendUrl.protocol) ||
            backendUrl.pathname !== "/" ||
            backendUrl.search ||
            backendUrl.hash
        ) {
            throw new Error("Invalid backend origin.");
        }

        const incomingUrl = new URL(request.url);

        targetUrl = new URL(
            `${incomingUrl.pathname}${incomingUrl.search}`,
            backendUrl.origin
        );
    } catch {
        return Response.json(
            {
                success: false,
                message: "Invalid API proxy configuration.",
            },
            { status: 500 }
        );
    }

    try {
        const proxyRequest = new Request(
            targetUrl.toString(),
            request
        );

        return await fetch(proxyRequest);
    } catch (error) {
        console.error("MOGI API proxy error:", error);

        return Response.json(
            {
                success: false,
                message: "Unable to connect to MOGI API.",
            },
            { status: 502 }
        );
    }
}