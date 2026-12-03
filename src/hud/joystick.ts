// Joystick de toque (canto inferior esquerdo). Devolve x e y entre -1 e 1.
export function criarJoystick(pai: HTMLElement, aoMudar: (x: number, y: number) => void): () => void {
  const base = document.createElement("div");
  base.className = "joystick";
  const pino = document.createElement("div");
  pino.className = "joystick-pino";
  base.appendChild(pino);
  pai.appendChild(base);
  let id: number | null = null;
  const raio = 44;
  const mover = (e: PointerEvent) => {
    const r = base.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2);
    let y = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(x, y);
    if (d > raio) {
      x = (x / d) * raio;
      y = (y / d) * raio;
    }
    pino.style.transform = `translate(${x}px, ${y}px)`;
    aoMudar(x / raio, y / raio);
  };
  base.addEventListener("pointerdown", (e) => {
    id = e.pointerId;
    base.setPointerCapture(e.pointerId);
    mover(e);
  });
  base.addEventListener("pointermove", (e) => e.pointerId === id && mover(e));
  const soltar = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = null;
    pino.style.transform = "";
    aoMudar(0, 0);
  };
  base.addEventListener("pointerup", soltar);
  base.addEventListener("pointercancel", soltar);
  return () => base.remove();
}
