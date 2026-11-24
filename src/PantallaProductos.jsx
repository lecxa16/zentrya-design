/**
 * PantallaProductos — la entrada a la suite: los productos a los que se puede
 * ir, con la misma escena del login.
 *
 * v2.11 (Carlos, 2026-10-29: «cuando entremos a la pantalla de los productos,
 * usa algo parecido a la pantalla de login… para que el diseño impacte cuando
 * entren»). Es la continuación del acceso: el símbolo se dibuja, la Z grande
 * grabada queda detrás y se desplaza con el ratón, y los productos suben en
 * cascada justo cuando el punto cian termina de aparecer. Las piezas son las de
 * `PantallaAcceso`, no copias: si cambia la Z, cambian las dos.
 *
 * Igual que en el acceso, todo lo que se mueve solo termina (~2 s) y se queda
 * quieto; con «reducir movimiento» aparece ya puesto.
 *
 * Cada producto es un `Azulejo` (la única pieza donde el color es identidad y
 * no estado). `bloqueado` lo deja visible pero sin acción, con su `nota`.
 */
import React, { useRef } from "react";
import { useAngosto } from "./ancho";
import Azulejo from "./primitivas/Azulejo";
import { CSS_ACCESO, GrabadoZ, SimboloQueSeDibuja, LETRA_SISTEMA } from "./PantallaAcceso";

/* Los productos empiezan a subir cuando el símbolo ya casi termina (la Z se
   traza de 250 a 1750 ms y el punto cae a los 1450): la escena se lee como una
   sola frase, no como dos animaciones encimadas. */
const INICIO_PRODUCTOS = 1250;
const PASO_PRODUCTO = 55;
const TOPE_CASCADA = 600;

const CSS = `
.ds-productos-rejilla { display: grid; gap: var(--ds-3); grid-template-columns: repeat(auto-fill, minmax(208px, 1fr)); }
@media (prefers-reduced-motion: reduce) {
  .ds-productos-rejilla > * { animation-delay: 0ms !important; }
}
`;

export default function PantallaProductos({ marca, acciones, titulo, nota, productos = [], pie }) {
  const angosto = useAngosto();
  const zRef = useRef(null);

  /* La Z de fondo va al revés del puntero, como en el acceso: sólo con ratón y
     sin «reducir movimiento», escrita directo en el estilo (no re-renderiza). */
  const mover = (e) => {
    if (!zRef.current || e.pointerType !== "mouse") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
    zRef.current.style.transform = `translate3d(${(-x * 28).toFixed(1)}px, ${(-y * 20).toFixed(1)}px, 0)`;
  };

  return (
    <main onPointerMove={angosto ? undefined : mover}
      style={{
        position: "relative", isolation: "isolate", overflow: "hidden",
        minHeight: "100dvh", boxSizing: "border-box", display: "grid", gridTemplateRows: "auto 1fr auto",
        fontFamily: LETRA_SISTEMA, color: "var(--ds-ink)",
      }}>
      <style>{CSS_ACCESO}{CSS}</style>

      {/* La Z grande detrás de los productos, abajo a la derecha. Aquí la
          columna es ancha y no queda hueco a su izquierda como en el acceso.
          Empieza debajo del título (encima lo tachaba) y deja margen a la
          derecha para que el punto cian y su onda no se corten en el borde. */}
      {!angosto && (
        <div ref={zRef} aria-hidden className="ds-z-capa" style={{
          position: "absolute", zIndex: -1, pointerEvents: "none",
          top: "34%", bottom: "4%", left: "46%", right: "4%",
        }}>
          <GrabadoZ color="var(--ds-accent-trazo)" />
        </div>
      )}

      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
        padding: angosto ? "18px 20px" : "24px 32px", fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>{marca}</div>
        {acciones && <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>{acciones}</div>}
      </header>

      <div style={{ display: "grid", placeItems: "start center",
        padding: angosto ? "8px 20px 32px" : "32px 32px 56px" }}>
        <div style={{ width: "100%", maxWidth: 980 }}>
          <div className="ds-acceso-columna" style={{ display: "grid", justifyItems: "center", textAlign: "center" }}>
            <SimboloQueSeDibuja tamano={angosto ? 56 : 64} />
            <h1 style={{ margin: angosto ? "22px 0 0" : "28px 0 0", fontFamily: "var(--ds-font-titulo)", fontSize: angosto ? 28 : 34, lineHeight: 1.12,
              fontWeight: 600, letterSpacing: "-0.015em", textWrap: "balance" }}>{titulo}</h1>
            {nota && (
              <p style={{ margin: "10px 0 0", fontSize: 17, lineHeight: 1.45, color: "var(--ds-ink-2)",
                textWrap: "pretty", maxWidth: 440 }}>{nota}</p>
            )}
          </div>

          <div className="ds-productos-rejilla" style={{ marginTop: angosto ? 28 : 44 }}>
            {productos.map((p, i) => (
              <Azulejo key={p.id ?? p.nombre} icono={p.icono} etiqueta={p.nombre}
                nota={p.bloqueado ? (p.notaBloqueado || p.descripcion) : p.descripcion} color={p.color}
                onClick={p.bloqueado ? undefined : p.onClick}
                estilo={{
                  animation: `ds-rise var(--ds-t-scene) var(--ds-ease) ${INICIO_PRODUCTOS + Math.min(i * PASO_PRODUCTO, TOPE_CASCADA)}ms both`,
                  /* La Z pasa por detrás: el desenfoque la convierte en luz y el texto
                     de la tarjeta no queda tachado por sus líneas (en oscuro se notaba). */
                  backdropFilter: "blur(14px) saturate(140%)", WebkitBackdropFilter: "blur(14px) saturate(140%)",
                  ...(p.bloqueado && { opacity: 0.7, cursor: "default" }),
                }} />
            ))}
          </div>
        </div>
      </div>

      {pie && (
        <footer style={{ padding: angosto ? "16px 20px 24px" : "20px 32px 28px", textAlign: "center",
          fontSize: 13, color: "var(--ds-ink-2)" }}>{pie}</footer>
      )}
    </main>
  );
}
