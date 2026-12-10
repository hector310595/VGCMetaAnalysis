/** Copia texto al portapapeles (con respaldo para navegadores sin clipboard). */
export function copiarTexto(t: string, ok: () => void) {
	const fb = () => {
		const ta = document.createElement('textarea');
		ta.value = t;
		ta.style.position = 'fixed';
		ta.style.opacity = '0';
		document.body.appendChild(ta);
		ta.select();
		try {
			document.execCommand('copy');
			ok();
		} catch {
			/* nada */
		}
		ta.remove();
	};
	if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(ok, fb);
	else fb();
}
