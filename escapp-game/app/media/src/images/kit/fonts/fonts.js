// Chargement vérifié des polices embarquées (voir fonts.css).
// await FONTS.need(["700 40px Inter", "40px Caveat"]) charge chaque police et lève une erreur si l’une manque :
// render.mjs refuse alors l’image au lieu de la rendre avec une police de repli (constat P0-1 de l’audit).
(function () {
  const FONTS = (window.FONTS = { errors: [] });
  const href = document.currentScript ? new URL("fonts.css", document.currentScript.src).href : new URL("kit/fonts/fonts.css", location.href).href;
  let link = [...document.querySelectorAll("link[rel=stylesheet]")].find((l) => l.href === href);
  const sheet = new Promise((res) => {
    if (link && link.sheet) return res();
    if (!link) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      document.head.appendChild(link);
    }
    link.addEventListener("load", res);
    link.addEventListener("error", res);
  });
  FONTS.need = async (specs) => {
    await sheet;
    for (const s of specs) {
      let faces = [];
      try { faces = await document.fonts.load(s, "Aé1!"); } catch { faces = []; }
      // load() renvoie les FontFace réellement chargées : liste vide = famille non déclarée (repli système).
      if (!faces.length || !document.fonts.check(s, "Aé1!")) FONTS.errors.push(s);
    }
    window.__fontErrors = FONTS.errors;
    if (FONTS.errors.length) throw new Error("Police absente : " + FONTS.errors.join(", "));
  };
})();
