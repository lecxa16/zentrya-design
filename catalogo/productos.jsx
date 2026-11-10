/**
 * Demo de PantallaProductos (`?productos` en el catálogo): la entrada a la
 * suite con la escena del acceso. Los iconos son letras para no traer una
 * librería de iconos al catálogo.
 */
import React from "react";
import { BotonApariencia, PantallaProductos } from "../src/index.js";
import { SimboloZentrya } from "../src/marca/Zentrya.jsx";

const letra = (l) => <span style={{ fontSize: 20, fontWeight: 700 }}>{l}</span>;
const PRODUCTOS = [
  { id: "workos", nombre: "Work OS", descripcion: "Chat, tareas y proyectos", color: "#6D3FD9", icono: letra("W") },
  { id: "rh", nombre: "Recursos Humanos", descripcion: "Personas, vacaciones y solicitudes", color: "#0B7D75", icono: letra("R") },
  { id: "ti", nombre: "TI", descripcion: "Tickets, inventario y compras", color: "#2563EB", icono: letra("T") },
  { id: "pricing", nombre: "Pricing", descripcion: "Precios por cliente y destino", color: "#C2410C", icono: letra("P") },
  { id: "costos", nombre: "Costos", descripcion: "Fletes y costos por producto", color: "#B45309", icono: letra("C") },
  { id: "compras", nombre: "Compras", descripcion: "Próximamente", color: "#64748B", icono: letra("C"), bloqueado: true },
];

export default function DemoProductos() {
  const enlace = { color: "var(--ds-accent-tinta)", fontWeight: 500, textDecoration: "none" };
  return (
    <PantallaProductos
      marca={<><SimboloZentrya tamano={26} /> Zentrya</>}
      acciones={<BotonApariencia texto="Apariencia" />}
      titulo="Hola, Carlos." nota="Selecciona una aplicación para comenzar."
      productos={PRODUCTOS.map((p) => ({ ...p, onClick: () => {} }))}
      pie={<a href="./" style={enlace}>Volver al catálogo</a>} />
  );
}
