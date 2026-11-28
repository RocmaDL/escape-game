import { driver } from "driver.js";
import "driver.js/dist/driver.css";

export function startTutorial() {
  const driverObj = driver({
    showProgress: true,
    animate: true,
    allowClose: true,
    doneBtnText: "Terminer",
    nextBtnText: "Suivant ➔",
    prevBtnText: "Précédent",
    progressText: "{{current}} sur {{total}}",
    steps: [
      {
        element: "#brand-header",
        popover: {
          title: "Bienvenue dans Chambre Noire ✨",
          description:
            "Votre studio tout-en-un pour concevoir, tester et faire jouer vos escape games. Simple, cosy et collaboratif.",
          side: "bottom",
          align: "start",
        },
      },
      {
        element: "#dock-modes",
        popover: {
          title: "Modes & Outils essentiels",
          description:
            "Basculez entre le Guide méthodologique, le Diagnostic intelligent, vos Notes d'écriture et le mode Joueur interactif !",
          side: "bottom",
          align: "center",
        },
      },
      {
        element: "#dock-diagnostic",
        popover: {
          title: "Diagnostic en temps réel 🩺",
          description:
            "L'outil analyse votre jeu et calcule un score sur 100. Il repère les culs-de-sac, l'oubli de cadenas, le manque d'indices et l'équilibrage du temps.",
          side: "bottom",
          align: "center",
        },
      },
      {
        element: "#dock-notes",
        popover: {
          title: "Carnet de notes style Notion 📓",
          description:
            "Notez le lore de l'histoire, les répliques des personnages et cochez votre checklist de cadenas et matériel.",
          side: "bottom",
          align: "center",
        },
      },
      {
        element: "#dock-player",
        popover: {
          title: "Le remplaçant de Genially ▶️",
          description:
            "Testez votre jeu comme un vrai joueur ! Les cadenas rotatifs, puzzles de pièces et codes se déverrouillent en direct avec un chronomètre.",
          side: "bottom",
          align: "center",
        },
      },
      {
        element: "#dock-collab",
        popover: {
          title: "Collaboration multi-utilisateurs 👥",
          description:
            "Ouvrez ce lien dans plusieurs fenêtres ou invitez des amis : vous verrez leurs curseurs colorés bouger en temps réel sur la toile !",
          side: "bottom",
          align: "end",
        },
      },
      {
        element: "#bottom-dock",
        popover: {
          title: "Navigation 100% Souris",
          description:
            "Cliquez sur une scène pour l'éditer, double-cliquez n'importe où pour poser une énigme, et tirez les poignées pour relier les salles.",
          side: "top",
          align: "center",
        },
      },
    ],
  });

  driverObj.drive();
}
