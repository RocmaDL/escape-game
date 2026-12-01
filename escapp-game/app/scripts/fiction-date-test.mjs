// Test de non-régression des dates de la fiction et de la typographie (sans serveur).
// Usage : node scripts/fiction-date-test.mjs   (Node 22.18 ou plus : lit le TypeScript tel quel)
import { dateKey, fmtAgo, fmtDayChip, fmtDetail, fmtList, fmtMail, fmtSeparator, parseFictionDate } from "../src/shared/fiction-date.ts";
import { typo } from "../src/client/ui/typo.ts";

let failures = 0;
const eq = (got, want, label) => {
  if (got === want) console.log(`  ✓ ${label}`);
  else {
    failures++;
    console.log(`  ✗ ${label} : obtenu « ${got} », attendu « ${want} »`);
  }
};

console.log("Lecture");
eq(parseFictionDate("7:02")?.m, 7 * 60 + 2, "« 7:02 » = aujourd’hui 7:02");
eq(Math.floor(parseFictionDate("Lun. 21:10").m / 1440), -5, "« Lun. 21:10 » = lundi 23 (la regex des jours ne rate plus le point)");
eq(dateKey("Mar. 8:02") > dateKey("Lun. 23:41"), true, "mardi 8:02 après lundi 23:41");
eq(dateKey("Hier 7:58") > dateKey("Jeu. 7:30"), true, "hier après jeudi");
eq(dateKey("2:14") > dateKey("Hier 23:58"), true, "2:14 (aujourd’hui) après hier 23:58");
eq(dateKey("2024-09-01 15:42") < dateKey("Dim. 11:18"), true, "un souvenir de 2024 avant la semaine");
eq(dateKey("2023-11-04") < dateKey("2024-09-01 15:42"), true, "2023 avant 2024");
eq(parseFictionDate("Épinglée"), null, "libellé libre : non daté");
eq(parseFictionDate("mars"), null, "« mars » n’est pas « mardi »");
eq(parseFictionDate("Jeudi")?.timed, false, "« Jeudi » sans heure");

console.log("Listes (Messages, Récents)");
eq(fmtList("6:58"), "6:58", "aujourd’hui : l’heure");
eq(fmtList("Hier 19:20"), "Hier", "hier");
eq(fmtList("Lun. 21:10"), "Lundi", "cette semaine : le jour");
eq(fmtList("Dim. 11:18"), "Dimanche", "dimanche 22");
eq(fmtList("2025-03-12 18:00"), "12/03/2025", "plus ancien : la date");
eq(fmtList("Épinglée"), "Épinglée", "libellé libre gardé tel quel");

console.log("Séparateurs et puces");
eq(fmtSeparator("7:02"), "Aujourd’hui 7:02", "iMessage, aujourd’hui");
eq(fmtSeparator("Lun. 21:10"), "Lundi 21:10", "iMessage, cette semaine");
eq(fmtSeparator("2026-03-14 07:00"), "Sam. 14 mars à 7:00", "iMessage, cette année");
eq(fmtSeparator("2024-09-01 15:42"), "1er septembre 2024 à 15:42", "iMessage, année passée");
eq(fmtDayChip("Mar. 8:02"), "Mardi", "WhatsUp, cette semaine");
eq(fmtDayChip("2026-03-14 07:00"), "14 mars", "WhatsUp, cette année");
eq(fmtDayChip("2023-12-31 23:50"), "31 décembre 2023", "WhatsUp, année passée");

console.log("Gmaille, détail, réseaux sociaux");
eq(fmtMail("Mer. 15:44"), "25 nov.", "mail de mercredi");
eq(fmtMail("6:31"), "6:31", "mail du jour");
eq(fmtMail("2025-12-24 10:00"), "24/12/2025", "mail de l’an dernier");
eq(fmtDetail("2024-09-01 15:42"), "dimanche 1er septembre 2024 à 15:42", "détail");
eq(fmtDetail("Hier 18:47"), "vendredi 27 novembre 2026 à 18:47", "détail d’hier");
eq(fmtAgo("0:30", 7 * 60 + 30), "7 h", "story de 0:30 vue à 7:30");
eq(fmtAgo("Hier 19:05", 7 * 60 + 30), "12 h", "story d’hier 19:05");
eq(fmtAgo("7:28", 7 * 60 + 30), "2 min", "il y a deux minutes");
eq(parseFictionDate("1er janvier")?.m, dateKey("2026-01-01"), "« 1er janvier » = 2026");
eq(parseFictionDate("Il y a 6 ans") && fmtList("Il y a 6 ans"), "28/11/2020", "« Il y a 6 ans »");

console.log("Typographie");
eq(typo("Commissariat central de Valmont, 7 h 02."), "Commissariat central de Valmont, 7 h 02.", "« 7 h 02 » insécable");
eq(typo("Réponds stp ?"), "Réponds stp ?", "espace fine avant « ? »");
eq(typo("« Gné ? »"), "« Gné ? »", "guillemets");
eq(typo("Il est 7:02 : debout !"), "Il est 7:02 : debout !", "l’heure « 7:02 » reste intacte");
eq(typo("23 000 pas, 1 %"), "23 000 pas, 1 %", "milliers et pour cent");
eq(typo("06 39 98 14 03"), "06 39 98 14 03", "numéro de téléphone intact");
eq(typo(typo("Allô ? « Oui ! »")), typo("Allô ? « Oui ! »"), "idempotente");

console.log(failures ? `\n${failures} échec(s)` : "\nTout est bon.");
process.exit(failures ? 1 : 0);
