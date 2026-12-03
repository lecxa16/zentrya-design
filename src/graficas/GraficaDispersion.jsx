/**
 * GraficaDispersion — dónde caen muchos casos sobre dos medidas.
 *
 * Responde «¿cómo se reparten?»: cada punto es un caso (un pago, un proveedor,
 * una unidad) con una medida en cada eje. Sirve para ver nubes, huecos y casos
 * que se salen del resto; no para leer una tendencia (eso es GraficaLinea) ni
 * para comparar totales (eso es GraficaBarras).
 *
 * Decisiones que sostiene:
 *   · Tres series como mucho, con los tres primeros colores de serie
 *     (tokens.css: «Dispersión y mapas: sólo las tres primeras»). En un punto
 *     chico un cuarto color ya no se distingue: lo que pase de tres se junta en
 *     «Otros», en gris, porque «Otros» no es una categoría con identidad.
 *   · El eje X puede ser fecha (`formatoX="fecha"`, valores AAAA-MM-DD). Se
 *     cuenta por día de calendario, no por hora: un cambio de horario no corre
 *     los puntos, y el eje marca días enteros.
 *   · Puntos semitransparentes y con borde: donde se apilan se nota que hay
 *     más de uno. Con muchos puntos se encogen.
 *   · `referencias` traza una meta o un promedio en cualquiera de los dos ejes,
 *     punteada y con su texto: la línea dice contra qué se mira la nube.
 *   · Se recorre con el ratón o el dedo (el punto más cercano) y con las
 *     flechas, de izquierda a derecha. La tabla trae cada punto con su valor.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  MarcoGrafica, Globo, useMedida, marcasBonitas, escala, TEXTO_EJE, colorSerie, SinDatos, fmt,
} from "./base";
import { fecha } from "../formato";

const MAX_SERIES = 3;
const ANCHO_CARACTER = 6.6;
const DIA = 86400000;
const OTROS = "var(--ds-ink-3)";
/* A más de esta distancia (px) del cursor no se elige ningún punto: el globo no
   salta a un punto lejano cuando el cursor está en un hueco de la nube. */
const ALCANCE = 28;

const dos = (n) => String(n).padStart(2, "0");
/** «2026-11-14» → número de día (UTC). Acepta también un Date. */
const aDia = (v) => {
  if (v instanceof Date) return Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()) / DIA;
  const [a, m, d] = String(v ?? "").slice(0, 10).split("-").map(Number);
  return Number.isFinite(a) && Number.isFinite(m) && Number.isFinite(d) ? Date.UTC(a, m - 1, d) / DIA : NaN;
};
const deDia = (n) => {
  const d = new Date(Math.round(n) * DIA);
  return `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`;
};

/** Pasos de un eje de fechas: días enteros que se leen («cada semana», «cada quincena»). */
const PASOS_DIA = [1, 2, 3, 7, 14, 30, 61, 91, 182, 365];

export default function GraficaDispersion({
  series = [], formatoX = "numero", formatoY = "numero", ejeX, ejeY, referencias = [], alto = 260,
  cero = true, titulo, estilo, onActivo,
}) {
  const [ref, ancho] = useMedida();
  const [activo, setActivo] = useState(null);
  const avisar = useRef(onActivo);
  avisar.current = onActivo;

  const esFecha = formatoX === "fecha";
  const textoX = (v, estiloFecha = "media") => (esFecha ? fecha(v, estiloFecha) : fmt(v, formatoX));

  /* Series normalizadas: a lo más tres con identidad y «Otros». Los puntos sin
     las dos medidas no se pintan: un punto en cero inventaría un valor. */
  const grupos = useMemo(() => {
    const limpias = series.map((s, i) => ({
      nombre: s.nombre, color: colorSerie(s, i),
      puntos: (s.puntos || []).map((p) => ({ ...p, px: esFecha ? aDia(p.x) : Number(p.x), py: Number(p.y) }))
        .filter((p) => Number.isFinite(p.px) && Number.isFinite(p.py)),
    }));
    if (limpias.length <= MAX_SERIES) return limpias;
    const resto = limpias.slice(MAX_SERIES - 1);
    return [...limpias.slice(0, MAX_SERIES - 1),
      { nombre: "Otros", color: OTROS, puntos: resto.flatMap((s) => s.puntos.map((p) => ({ ...p, origen: s.nombre }))) }];
  }, [series, esFecha]);

  /* El orden de recorrido con el teclado: de izquierda a derecha, y de abajo
     hacia arriba cuando dos caen en la misma X. */
  const orden = useMemo(() => grupos
    .flatMap((g, gi) => g.puntos.map((p, pi) => ({ gi, pi, px: p.px, py: p.py })))
    .sort((a, b) => a.px - b.px || a.py - b.py), [grupos]);
  const total = orden.length;
  const hayDatos = total > 0;

  useEffect(() => {
    if (!avisar.current) return;
    if (activo === null) { avisar.current(null); return; }
    const o = orden[activo];
    avisar.current(o ? { serie: o.gi, punto: o.pi } : null);
  }, [activo, orden]);
  // Si cambian los datos, el punto activo deja de existir.
  useEffect(() => { setActivo(null); }, [orden]);

  const refsX = referencias.filter((r) => r.eje === "x")
    .map((r) => ({ ...r, v: esFecha ? aDia(r.valor) : Number(r.valor) })).filter((r) => Number.isFinite(r.v));
  const refsY = referencias.filter((r) => r.eje !== "x")
    .map((r) => ({ ...r, v: Number(r.valor) })).filter((r) => Number.isFinite(r.v));

  const xs = [...orden.map((o) => o.px), ...refsX.map((r) => r.v)];
  const ys = [...orden.map((o) => o.py), ...refsY.map((r) => r.v)];
  const minY = hayDatos ? Math.min(...ys) : 0;
  const maxY = hayDatos ? Math.max(...ys) : 1;
  const ejeVertical = marcasBonitas(cero ? Math.min(0, minY) : minY, cero ? Math.max(0, maxY) : maxY, alto < 200 ? 3 : 4);

  const formatoEjeY = formatoY === "moneda" ? "monedaCompacta" : formatoY === "numero" ? "compacto" : formatoY;
  const izq = Math.max(...ejeVertical.marcas.map((m) => String(fmt(m, formatoEjeY)).length)) * ANCHO_CARACTER + 12;
  const der = 14;
  const arriba = ejeY ? 26 : 12;
  const abajo = ejeX ? 42 : 24;
  const anchoPlot = Math.max(10, ancho - izq - der);
  const altoPlot = alto - arriba - abajo;

  /* Eje horizontal. Con fechas, días enteros con un paso que quepa; con
     números, marcas redondas. Medio día de holgura a cada lado: un punto en el
     primer o el último día no queda partido por el borde. */
  const ejeHorizontal = (() => {
    if (!hayDatos) return { marcas: [0, 1], min: 0, max: 1 };
    const lo = Math.min(...xs);
    const hi = Math.max(...xs);
    /* Un poco de aire a cada lado: si los datos caen justo en una marca redonda, el punto quedaría partido por el
       borde (todos los proveedores en 20 días, con la meta en 15). */
    if (!esFecha) {
      const aire = hi > lo ? (hi - lo) * 0.06 : Math.max(1, Math.abs(hi) * 0.1);
      return marcasBonitas(lo - aire, hi + aire, ancho < 420 ? 3 : 5);
    }
    const largo = 7 * ANCHO_CARACTER + 16;
    const caben = Math.max(2, Math.floor(anchoPlot / largo));
    const paso = PASOS_DIA.find((p) => (hi - lo) / p + 1 <= caben) ?? PASOS_DIA[PASOS_DIA.length - 1];
    const marcas = [];
    for (let d = lo; d <= hi; d += paso) marcas.push(d);
    return { marcas, min: lo - 0.5, max: hi + 0.5 };
  })();

  const x = escala(ejeHorizontal.min, ejeHorizontal.max, izq, izq + anchoPlot);
  const y = escala(ejeVertical.min, ejeVertical.max, arriba + altoPlot, arriba);
  const radio = total > 300 ? 3.5 : total > 80 ? 4.5 : 5.5;

  const punto = (o) => grupos[o.gi].puntos[o.pi];
  const nombreSerie = (o) => punto(o).origen ?? grupos[o.gi].nombre;

  const alMover = (e) => {
    if (!hayDatos) return;
    const r = e.currentTarget.getBoundingClientRect();
    const cx = e.clientX - r.left;
    const cy = e.clientY - r.top;
    let mejor = null;
    let distancia = ALCANCE;
    orden.forEach((o, i) => {
      const d = Math.hypot(x(o.px) - cx, y(o.py) - cy);
      if (d <= distancia) { distancia = d; mejor = i; }
    });
    setActivo(mejor);
  };
  const alTeclear = (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); setActivo((a) => Math.min(total - 1, (a ?? -1) + 1)); }
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); setActivo((a) => Math.max(0, (a ?? total) - 1)); }
    if (e.key === "Home") { e.preventDefault(); setActivo(0); }
    if (e.key === "End") { e.preventDefault(); setActivo(total - 1); }
    if (e.key === "Escape") setActivo(null);
  };

  const varias = grupos.length > 1;
  const tabla = {
    columnas: ["", ...(varias ? ["Serie"] : []), ejeX || "X", ejeY || "Y"],
    filas: orden.map((o, i) => [
      punto(o).etiqueta ?? `Punto ${i + 1}`,
      ...(varias ? [nombreSerie(o)] : []),
      textoX(esFecha ? deDia(o.px) : o.px),
      fmt(o.py, formatoY),
    ]),
  };

  const a = activo === null ? null : orden[activo];

  return (
    <MarcoGrafica titulo={titulo} series={grupos} tabla={hayDatos ? tabla : null} estilo={estilo} alto={alto}
      altoMaxTabla={alto * 1.6}>
      <div ref={ref} style={{ position: "relative", minWidth: 0 }}>
        {!hayDatos ? <SinDatos alto={alto} /> : ancho > 0 && (
          <svg width={ancho} height={alto} role="img" tabIndex={0}
            aria-label={`${titulo ? `${titulo}: ` : ""}${total} punto(s)${varias ? ` en ${grupos.length} series` : ""}. Flechas para recorrer.`}
            style={{ display: "block", overflow: "visible", outline: "none", touchAction: "pan-y" }}
            onPointerDown={alMover} onPointerMove={alMover} onPointerLeave={() => setActivo(null)}
            onFocus={() => setActivo((v) => (v === null ? 0 : v))} onBlur={() => setActivo(null)}
            onKeyDown={alTeclear}>
            {ejeY && (
              <text x={izq} y={12} style={{ ...TEXTO_EJE, fill: "var(--ds-ink-2)" }}>{ejeY}</text>
            )}
            {ejeVertical.marcas.map((m) => (
              <g key={`y${m}`}>
                <line x1={izq} x2={izq + anchoPlot} y1={y(m)} y2={y(m)}
                  stroke={m === 0 ? "var(--ds-eje)" : "var(--ds-grid)"} strokeWidth="1" />
                <text x={izq - 8} y={y(m)} dy="0.32em" textAnchor="end" style={TEXTO_EJE}>
                  {fmt(m, formatoEjeY)}
                </text>
              </g>
            ))}
            {ejeHorizontal.marcas.map((m, i, todas) => {
              const ancla = todas.length > 1 && i === 0 && x(m) - izq < 24 ? "start"
                : todas.length > 1 && i === todas.length - 1 && izq + anchoPlot - x(m) < 24 ? "end" : "middle";
              return (
                <g key={`x${m}`}>
                  <line x1={x(m)} x2={x(m)} y1={arriba} y2={arriba + altoPlot} stroke="var(--ds-grid)" strokeWidth="1" />
                  <text x={x(m)} y={arriba + altoPlot + 16} textAnchor={ancla} style={TEXTO_EJE}>
                    {esFecha ? fecha(deDia(m), "dia") : fmt(m, formatoX === "moneda" ? "monedaCompacta" : formatoX)}
                  </text>
                </g>
              );
            })}
            {ejeX && (
              <text x={izq + anchoPlot} y={alto - 4} textAnchor="end" style={{ ...TEXTO_EJE, fill: "var(--ds-ink-2)" }}>
                {ejeX}
              </text>
            )}

            {refsY.map((r, i) => (
              <g key={`ry${i}`}>
                <line x1={izq} x2={izq + anchoPlot} y1={y(r.v)} y2={y(r.v)}
                  stroke="var(--ds-ink-2)" strokeWidth="1.5" strokeDasharray="5 4" />
                <text x={izq + anchoPlot - 4} y={y(r.v) - 6} textAnchor="end"
                  style={{ ...TEXTO_EJE, fill: "var(--ds-ink-2)" }}>
                  {r.texto ? `${r.texto} · ` : ""}{fmt(r.v, formatoY)}
                </text>
              </g>
            ))}
            {refsX.map((r, i) => {
              /* Dos referencias juntas (meta y promedio) se pisarían: la segunda baja una línea. */
              const yTexto = arriba + 10 + i * 14;
              const derecha = x(r.v) > izq + anchoPlot - 90;
              return (
                <g key={`rx${i}`}>
                  <line x1={x(r.v)} x2={x(r.v)} y1={arriba} y2={arriba + altoPlot}
                    stroke="var(--ds-ink-2)" strokeWidth="1.5" strokeDasharray="5 4" />
                  <text x={x(r.v) + (derecha ? -6 : 6)} y={yTexto} textAnchor={derecha ? "end" : "start"}
                    style={{ ...TEXTO_EJE, fill: "var(--ds-ink-2)" }}>
                    {r.texto ? `${r.texto} · ` : ""}{textoX(esFecha ? deDia(r.v) : r.v, "dia")}
                  </text>
                </g>
              );
            })}

            {grupos.map((g, gi) => (
              <g key={`s${gi}`} fill={g.color} fillOpacity="0.72" stroke="var(--ds-surface-solid)" strokeWidth="1">
                {g.puntos.map((p, pi) => <circle key={pi} cx={x(p.px)} cy={y(p.py)} r={radio} />)}
              </g>
            ))}

            {a && (
              <circle cx={x(a.px)} cy={y(a.py)} r={radio + 3} fill={grupos[a.gi].color}
                stroke="var(--ds-ink)" strokeWidth="2" pointerEvents="none" />
            )}
            <rect x={izq} y={arriba} width={anchoPlot} height={altoPlot} fill="transparent" />
          </svg>
        )}
        <Globo visible={a !== null} x={a ? x(a.px) : 0} y={a ? y(a.py) : 0} ancho={ancho}
          titulo={a ? punto(a).etiqueta ?? nombreSerie(a) : ""}
          renglones={a ? [
            ...(varias ? [{ color: grupos[a.gi].color, nombre: nombreSerie(a), valor: "" }] : []),
            { nombre: ejeX || "X", valor: textoX(esFecha ? deDia(a.px) : a.px) },
            { nombre: ejeY || "Y", valor: fmt(a.py, formatoY) },
            ...(punto(a).detalle || []),
          ] : []} />
      </div>
    </MarcoGrafica>
  );
}
