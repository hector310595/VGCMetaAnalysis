/* Qué diálogo está abierto. El de grupo puede quedar debajo del de equipo (se apilan como en la app vieja). */
export const dlg = $state<{
	/** gc: puesto en el Global Challenge (equipo fuera del Top 32) */
	equipo: { tid: string; gc?: string } | null;
	jugador: string | null;
	grupo: number | null;
	glosario: boolean;
}>({ equipo: null, jugador: null, grupo: null, glosario: false });
