const SUPABASE_URL = "https://dvuaazzdvxklobacvhsm.supabase.co";
const SUPABASE_KEY = "sb_publishable_z9ecD1pYAxKaa2Awnmn2Hw_46lyL0CD"; 
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

/* ===== Datos ===== */
const PELICULAS = [
  ["Spider Man", "spiderman1.jpg"], ["Spider Man 2", "spiderman2.jpg"], ["Spider Man 3", "spiderman3.jpg"],
  ["The Amazing Spiderman", "amazing_spiderman1.jpg"], ["The Amazing Spiderman 2", "amazing_spiderman2.jpg"],
  ["Spider Man Homecoming", "spiderman_homecoming.jpeg"], ["Spider Man Far From Home", "spiderman_far_from_home.jpeg"],
  ["Spider Man No Way Home", "spiderman_no_way_home.jpeg"]
].map(([titulo, img]) => ({ titulo, img: "Recursos/" + img }));
const HORARIOS = ["16:00", "19:00", "22:00"];
const FILAS = "ABCDE", COLS = 6, MAX = 6;

/* ===== Utilidades ===== */
const $ = (s, r = document) => r.querySelector(s);
const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);

/* ===== Sesión (Supabase Auth) ===== */
function traducir(error) {
  const m = error.message || "";
  if (/already registered/i.test(m)) return "Ese correo ya está registrado.";
  if (/invalid login credentials/i.test(m)) return "Correo o contraseña incorrectos.";
  if (/email not confirmed/i.test(m)) return "Confirma tu correo antes de entrar.";
  if (/different from the old password/i.test(m)) return "La nueva contraseña debe ser distinta a la actual.";
  return m || "Error inesperado.";
}
async function usuarioActual() {
  const { data: { session } } = await db.auth.getSession();
  const u = session?.user;
  return u ? { id: u.id, correo: u.email, nombre: u.user_metadata?.nombre || u.email } : null;
}
async function registrar(nombre, correo, clave, clave2) {
  nombre = nombre.trim(); correo = correo.trim().toLowerCase();
  if (!nombre || !correo || !clave) throw "Completa todos los campos.";
  if (!/^\S+@\S+\.\S+$/.test(correo)) throw "Correo no válido.";
  if (clave.length < 6) throw "La contraseña debe tener al menos 6 caracteres.";
  if (clave !== clave2) throw "Las contraseñas no coinciden.";
  const { data, error } = await db.auth.signUp({ email: correo, password: clave, options: { data: { nombre }, emailRedirectTo: new URL("cuenta.html", location.href).href } });
  if (error) throw traducir(error);
  return data.session ? "ok" : "confirmar"; // "confirmar" = falta validar el correo
}
async function recuperarClave(correo) {
  correo = correo.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(correo)) throw "Escribe un correo válido.";
  const { error } = await db.auth.resetPasswordForEmail(correo, { redirectTo: new URL("cuenta.html", location.href).href });
  if (error) throw traducir(error);
}
async function entrar(correo, clave) {
  const { error } = await db.auth.signInWithPassword({ email: correo.trim().toLowerCase(), password: clave });
  if (error) throw traducir(error);
}
async function actualizarPerfil(nombre, clave, clave2) {
  nombre = nombre.trim();
  if (!nombre) throw "El nombre no puede estar vacío.";
  if (clave || clave2) {
    if (clave.length < 6) throw "La contraseña debe tener al menos 6 caracteres.";
    if (clave !== clave2) throw "Las contraseñas no coinciden.";
  }
  const cambios = { data: { nombre } };
  if (clave) cambios.password = clave;
  const { error } = await db.auth.updateUser(cambios);
  if (error) throw traducir(error);
}
async function actualizarMenu() {
  const u = await usuarioActual();
  $(".btn-sesion").textContent = u ? u.nombre : "Cuenta";
}

actualizarMenu();
