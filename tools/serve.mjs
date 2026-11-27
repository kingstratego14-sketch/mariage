// Petit serveur local pour prévisualiser le site : npm run serve → http://localhost:8080
import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const racine = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), "docs");
const port = Number(process.env.PORT) || 8080;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
};

http.createServer(async (req, res) => {
  try {
    let chemin = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (chemin.endsWith("/")) chemin += "index.html";
    const fichier = path.join(racine, path.normalize(chemin));
    if (!fichier.startsWith(racine)) throw new Error("interdit");
    const contenu = await readFile(fichier);
    res.writeHead(200, { "Content-Type": types[path.extname(fichier)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(contenu);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Introuvable");
  }
}).listen(port, "127.0.0.1", () => console.log(`Aperçu : http://localhost:${port}`));
