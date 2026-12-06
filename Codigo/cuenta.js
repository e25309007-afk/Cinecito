function iniciarCuenta() {
  const forms = $("#form-cuenta"), mi = $("#mi-cuenta");

  function aviso(m, texto, ok) {
    m.className = "mensaje " + (ok ? "ok" : "error");
    m.textContent = texto;
  }

  function mostrar(t) {
    // "recuperar" no tiene pestaña propia: se deja activa "Iniciar sesión"
    const activa = t === "recuperar" ? "login" : t;
    document.querySelectorAll(".pestaña").forEach(b => b.classList.toggle("activa", b.dataset.tab === activa));
    document.querySelectorAll(".panel").forEach(p => p.classList.toggle("activo", p.id === "panel-" + t));
  }
  document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => mostrar(b.dataset.tab));
  mostrar("login");

  async function cancelar(r, boton) {
    const m = $("#msg-reservas");
    m.textContent = "";
    if (!confirm(`¿Cancelar la reserva de la sala ${r.sala} a las ${r.hora}?`)) return;
    boton.disabled = true;
    // .select() devuelve las filas borradas: si viene vacío, no se borró nada (p. ej. por RLS)
    const { data, error } = await db.from("reservas").delete().eq("id", r.id).select();
    if (error || !data?.length) {
      if (error) console.error("Error al cancelar:", error);
      boton.disabled = false;
      aviso(m, "No se pudo cancelar la reserva. Intenta de nuevo.", false);
      return;
    }
    await vista();
    aviso($("#msg-reservas"), "Reserva cancelada.", true);
  }

  async function vista() {
    const u = await usuarioActual();
    forms.hidden = !!u; mi.hidden = !u; actualizarMenu();
    if (!u) return;
    $("#saludo").textContent = "Hola, " + u.nombre;
    $("#ed-nombre").value = u.nombre;
    $("#msg-reservas").textContent = "";
    const lista = $("#reservas");
    lista.textContent = "Cargando…";
    const { data, error } = await db.from("reservas")
      .select("id, sala, hora, asientos_reservados(asiento)")
      .order("created_at", { ascending: false });
    lista.replaceChildren();
    if (error) {
      console.error("Error al cargar reservas:", error);
      lista.textContent = "No se pudieron cargar las reservas: " + error.message;
      return;
    }
    if (!data.length) lista.textContent = "Aún no tienes reservas.";
    data.forEach(r => {
      const asientos = r.asientos_reservados.map(a => a.asiento).sort().join(", ");
      const titulo = PELICULAS[r.sala - 1]?.titulo ?? "Película";
      const fila = crear("div", { className: "reserva" });
      const boton = crear("button", { type: "button", className: "chip", textContent: "Cancelar" });
      boton.onclick = () => cancelar(r, boton);
      fila.append(crear("span", { textContent: `Sala ${r.sala} · ${titulo} · ${r.hora} · ${asientos}` }), boton);
      lista.append(fila);
    });
  }

  async function terminar() {
    const v = new URLSearchParams(location.search).get("volver");
    if (v && /^[\w.?=&-]+$/.test(v)) location.href = v; else await vista();
  }

  // accion() puede devolver un texto: se muestra como aviso positivo y no se cambia de vista
  function enviar(id, accion) {
    $(id).onsubmit = async e => {
      e.preventDefault();
      const f = e.target, m = $(".mensaje", f), b = $("button[type=submit]", f);
      b.disabled = true; m.textContent = "";
      try {
        const info = await accion(f);
        f.reset();
        if (info) aviso(m, info, true); else await terminar();
      } catch (x) {
        aviso(m, typeof x === "string" ? x : "Error inesperado.", false);
      } finally {
        b.disabled = false;
      }
    };
  }
  enviar("#panel-login", f => entrar(f.correo.value, f.clave.value));
  enviar("#panel-registro", async f => {
    const r = await registrar(f.nombre.value, f.correo.value, f.clave.value, f.clave2.value);
    return r === "confirmar" ? "Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión." : null;
  });
  enviar("#panel-recuperar", async f => {
    await recuperarClave(f.correo.value);
    return "Si el correo está registrado, te enviamos un enlace para restablecer la contraseña.";
  });

  $("#form-editar").onsubmit = async e => {
    e.preventDefault();
    const f = e.target, m = $(".mensaje", f), b = $("button[type=submit]", f);
    b.disabled = true;
    try {
      await actualizarPerfil(f.nombre.value, f.clave.value, f.clave2.value);
      f.clave.value = f.clave2.value = "";
      await vista();
      aviso(m, "Datos actualizados.", true);
    } catch (x) {
      aviso(m, typeof x === "string" ? x : "Error inesperado.", false);
    } finally {
      b.disabled = false;
    }
  };
  $("#salir").onclick = async () => { await db.auth.signOut(); vista(); };

  // Al abrir el enlace del correo de recuperación, llevar al usuario a cambiar la contraseña
  db.auth.onAuthStateChange(evento => {
    if (evento !== "PASSWORD_RECOVERY") return;
    setTimeout(async () => {
      await vista();
      aviso($(".mensaje", $("#form-editar")), "Escribe tu nueva contraseña y guarda los cambios.", true);
      $("#ed-clave").focus();
    }, 0);
  });

  vista();
}

iniciarCuenta();
