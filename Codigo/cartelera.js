function iniciarCartelera() {
  const c = $("#cartelera");
  PELICULAS.forEach((p, i) => {
    const poster = crear("div", { className: "poster" });
    const img = crear("img", { src: p.img, alt: "Póster de " + p.titulo });
    img.onerror = () => img.remove();
    poster.append(img);
    const fig = crear("figure", { className: "pelicula" });
    fig.append(
      poster,
      crear("figcaption", { textContent: p.titulo }),
      crear("span", { className: "sala-etiqueta", textContent: `Sala ${i + 1} · Reservar` })
    );
    const enlace = crear("a", {
      className: "pelicula-enlace",
      href: `sala.html?n=${i + 1}`,
      title: `Reservar ${p.titulo} (Sala ${i + 1})`
    });
    enlace.append(fig);
    c.append(enlace);
  });
}

iniciarCartelera();
