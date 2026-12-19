// Solo el MCP Server Portal conoce PORTAL_TOKEN: sin él, la URL directa del Worker queda cerrada.
// El login de usuarios (lista de correos) lo hace Cloudflare Access en el portal, no aquí.

/** true si el header es exactamente `Bearer <token>`. Sin token configurado, nadie entra. */
export function isPortalRequest(authorization: string | null, token: string | undefined): boolean {
	if (!token || !authorization) return false;
	const enc = new TextEncoder();
	const a = enc.encode(authorization);
	const b = enc.encode(`Bearer ${token}`);
	// Comparación en tiempo constante; las longitudes distintas se descartan antes.
	return a.byteLength === b.byteLength && crypto.subtle.timingSafeEqual(a, b);
}
