function iniciarSala() {
  const n = Math.min(8, Math.max(1, parseInt(new URLSearchParams(location.search).get("n")) || 1));
  let hora = HORARIOS[0], reales = new Set(), disponible = true, peticion = 0;
  const sel = new Set();
  $("#titulo-sala").textContent = "Sala " + n;
  $("#pelicula").textContent = PELICULAS[n - 1].titulo;
  const poster = $("#poster-img");
  poster.src = PELICULAS[n - 1].img;
  poster.alt = "Póster de " + PELICULAS[n - 1].titulo;
  poster.onerror = () => poster.remove();
  const msg = $("#mensaje"), hDiv = $("#horarios");
  HORARIOS.forEach(h => hDiv.append(crear("button", {
    type: "button", className: "chip", textContent: h,
    onclick: () => { hora = h; sel.clear(); msg.replaceChildren(); cargar(); }
  })));

  // Trae de Supabase los asientos ya reservados para esta sala y horario
  async function cargar() {
    const mia = ++peticion; // si el usuario cambia de horario rápido, se ignora la respuesta vieja
    const { data, error } = await db.from("asientos_reservados").select("asiento").eq("sala", n).eq("hora", hora);
    if (mia !== peticion) return;
    disponible = !error;
    if (error) {
      console.error("Error al cargar asientos:", error);
      msg.className = "mensaje error";
      msg.textContent = "No se pudo cargar la disponibilidad. Intenta de nuevo.";
    }
    reales = new Set((data || []).map(r => r.asiento));
    pintar();
  }

  function pintar() {
    hDiv.querySelectorAll(".chip").forEach(b => b.classList.toggle("activo", b.textContent === hora));
    for (const id of sel) if (reales.has(id)) sel.delete(id);
    const cont = $("#asientos"); cont.replaceChildren();
    for (const f of FILAS) for (let c = 1; c <= COLS; c++) {
      const id = f + c, ocupado = reales.has(id);
      cont.append(crear("button", {
        type: "button", textContent: id, disabled: ocupado || !disponible,
        ariaPressed: String(sel.has(id)),
        ariaLabel: `Asiento ${id}${ocupado ? ", ocupado" : ""}`,
        className: "asiento" + (ocupado ? " ocupado" : "") + (sel.has(id) ? " sel" : ""),
        onclick: () => {
          if (sel.has(id)) sel.delete(id);
          else if (sel.size < MAX) sel.add(id);
          else { msg.className = "mensaje error"; msg.textContent = `Máximo ${MAX} asientos por reserva.`; return; }
          msg.replaceChildren(); pintar();
        }
      }));
    }
    $("#resumen").textContent = sel.size ? "Asientos: " + [...sel].sort().join(", ") : `Elige hasta ${MAX} asientos.`;
    $("#confirmar").disabled = !sel.size || !disponible;
  }

  $("#confirmar").onclick = async () => {
    msg.replaceChildren();
    const u = await usuarioActual();
    if (!u) {
      msg.className = "mensaje error";
      msg.append("Para reservar necesitas ", crear("a", {
        href: "cuenta.html?volver=" + encodeURIComponent("sala.html?n=" + n), textContent: "iniciar sesión"
      }), ".");
      return;
    }
    const asientos = [...sel].sort();
    $("#confirmar").disabled = true;
    const { error } = await db.rpc("reservar", { p_sala: n, p_hora: hora, p_asientos: asientos });
    if (error) {
      await cargar();
      msg.className = "mensaje error";
      msg.textContent = error.message;
      return;
    }
    sel.clear();
    await cargar();
    msg.className = "mensaje ok";
    msg.textContent = `Reserva confirmada: ${asientos.join(", ")} a las ${hora}.`;
  };
  cargar();
}

iniciarSala();
