import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
	title: "TopKey · Postventa por WhatsApp",
	description: "Demo del agente de postventa TopKey, de JS Chile (Hack 2026 CChC).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="es">
			<body className="min-h-dvh bg-gradient-to-br from-navy via-[#14204d] to-[#1d3a6b] text-white antialiased">{children}</body>
		</html>
	);
}
