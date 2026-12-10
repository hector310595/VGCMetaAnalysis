/* Tooltip compartido (#tip de la plantilla). */
const el = () => document.getElementById('tip');
export function mostrarTip(e: MouseEvent, txt: string) {
	const t = el();
	if (!t) return;
	t.style.display = 'block';
	t.textContent = txt;
	t.style.left = Math.min(e.pageX + 12, document.body.clientWidth - 280) + 'px';
	t.style.top = e.pageY + 14 + 'px';
}
export function ocultarTip() {
	const t = el();
	if (t) t.style.display = 'none';
}
