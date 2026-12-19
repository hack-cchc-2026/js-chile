import Chat from "@/components/Chat";

export default function Page() {
	return (
		<main className="mx-auto flex min-h-dvh max-w-6xl flex-col items-center justify-center gap-6 px-4 py-8">
			<header className="text-center">
				<p className="text-sm font-semibold tracking-widest text-teal-300 uppercase">JS Chile · Hack 2026 CChC</p>
				<h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">TopKey, postventa por WhatsApp</h1>
				<p className="mx-auto mt-2 max-w-xl text-white/70">El propietario escribe, TopKey resuelve la garantía y la inmobiliaria solo aprueba.</p>
			</header>
			<Chat />
		</main>
	);
}
