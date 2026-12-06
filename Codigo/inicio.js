function iniciarInicio() {
  const g = $("#salas");
  PELICULAS.forEach((p, i) => g.append(crear("a", { href: `sala.html?n=${i + 1}`, textContent: i + 1, title: p.titulo })));
}

iniciarInicio();
