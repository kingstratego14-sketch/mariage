// Génère le QR code du carton réponse, puis le relit pour vérifier qu'il mène bien à la bonne adresse.
//   Utilisation : npm run qr -- https://<utilisateur>.github.io/mariage/
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import QRCode from "qrcode";
import { PNG } from "pngjs";
import jsQR from "jsqr";

const url = process.argv[2];
if (!url || !/^https:\/\/\S+$/.test(url)) {
  console.error("Indiquez l'adresse complète du site, ex. : npm run qr -- https://exemple.github.io/mariage/");
  process.exit(1);
}

const racine = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dossier = path.join(racine, "qr");
await mkdir(dossier, { recursive: true });

const options = {
  errorCorrectionLevel: "Q", // résiste ~25 % de dégâts (impression, pli, poussière)
  margin: 4,                 // zone blanche réglementaire autour du code
  color: { dark: "#000000", light: "#ffffff" },
};

const svgPath = path.join(dossier, "qr-reponse.svg");
const pngPath = path.join(dossier, "qr-reponse.png");

await writeFile(svgPath, await QRCode.toString(url, { ...options, type: "svg" }));
await QRCode.toFile(pngPath, url, { ...options, type: "png", width: 1500 });

// Vérification : on relit le PNG produit
const png = PNG.sync.read(await readFile(pngPath));
const lu = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
if (!lu || lu.data !== url) {
  console.error("ÉCHEC : le QR code relu ne correspond pas à l'adresse.", lu && lu.data);
  process.exit(2);
}

const version = QRCode.create(url, options).version;
console.log(`QR code créé et vérifié → ${url}`);
console.log(`  ${path.relative(racine, svgPath)}  (vectoriel, pour l'imprimeur)`);
console.log(`  ${path.relative(racine, pngPath)}  (1500 × 1500 px, ≈ 12 cm à 300 dpi)`);
console.log(`  Version ${version} (${17 + 4 * version} modules + marge). Taille d'impression conseillée : 2,5 cm minimum.`);
