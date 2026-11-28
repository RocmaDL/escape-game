import { MarkerType } from "@xyflow/react";
import { GameTemplate } from "@/types/escape-game";

const edgeDefaults = {
  type: "smoothstep",
  animated: true,
  style: { stroke: "#b8b2a7", strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: "#b8b2a7" },
};

export const GAME_TEMPLATES: GameTemplate[] = [
  {
    id: "beginner-linear",
    name: "Mon 1er Escape Game (Linéaire)",
    badge: "Idéal débutant",
    duration: 45,
    difficulty: "Débutant",
    description: "La structure la plus simple et efficace pour débuter sans risque : une suite logique étape par étape.",
    project: {
      title: "L'évasion du bureau secret",
      pitch: "Vous êtes enfermés dans le bureau d'un détective disparu. Trouvez la clé de secours avant son retour !",
      targetDuration: 45,
      nodes: [
        {
          id: "step-1",
          type: "scene",
          position: { x: 100, y: 220 },
          data: {
            label: "Entrée & Briefing",
            kind: "Start",
            meta: "Départ",
            color: "#eab308",
            story: "La porte claque derrière vous. Sur le bureau, une lettre déchirée attire votre regard.",
            durationMinutes: 5,
            items: [
              { id: "i1", name: "Lettre du détective", description: "Indique qu'une boîte noire est cachée sous le tapis.", category: "document" }
            ],
            puzzle: {
              id: "p1",
              title: "Reconstituer la lettre",
              prompt: "Remettez les morceaux de la lettre dans l'ordre pour lire le mot de passe du tiroir.",
              answer: "LOUPE",
              type: "fouille",
              hints: [
                "Regardez les bords déchirés pour assembler les morceaux.",
                "Le mot secret est en bas à droite de la lettre en lettres capitales."
              ],
              explanation: "Le joueur reconstitue le puzzle papier et lit 'LOUPE'."
            }
          }
        },
        {
          id: "step-2",
          type: "scene",
          position: { x: 420, y: 220 },
          data: {
            label: "Le Tiroir verrouillé",
            kind: "Enigme",
            meta: "Cadenas à code",
            color: "#3b82f6",
            story: "Le mot de passe 'LOUPE' ouvre le tiroir. À l'intérieur repose une boîte fermée par un cadenas à 3 chiffres.",
            durationMinutes: 15,
            items: [
              { id: "i2", name: "Cadenas 3 chiffres", description: "Verrouille la boîte à indices.", category: "cadenas" },
              { id: "i3", name: "Horloge arrêtée", description: "Affiche 04:25.", category: "objet" }
            ],
            puzzle: {
              id: "p2",
              title: "L'horloge mystère",
              prompt: "Quelle combinaison de 3 chiffres déverrouille le coffret ?",
              answer: "425",
              type: "logique",
              hints: [
                "Une horloge au mur semble bloquée à une heure précise.",
                "Prenez les heures et minutes indiquées : 4h25 = 425."
              ],
              explanation: "L'horloge indique 4h25, ce qui donne la combinaison 425."
            }
          }
        },
        {
          id: "step-3",
          type: "scene",
          position: { x: 740, y: 220 },
          data: {
            label: "La Clé de secours",
            kind: "Fin",
            meta: "Victoire finale",
            color: "#10b981",
            story: "Le cadenas cède ! Vous trouvez la clé dorée qui ouvre la porte d'entrée. Vous êtes libres !",
            durationMinutes: 10,
            items: [
              { id: "i4", name: "Clé dorée", description: "La clé de sortie.", category: "cle" }
            ],
            puzzle: {
              id: "p3",
              title: "Dernière serrure",
              prompt: "Entrez le mot de sortie pour déverrouiller la serrure finale.",
              answer: "LIBERTE",
              type: "code",
              hints: [
                "Le mot est gravé sur le porte-clé doré.",
                "C'est un mot de 7 lettres synonyme d'évasion."
              ],
              explanation: "Le mot final gravé sur la clé est LIBERTE."
            }
          }
        }
      ],
      edges: [
        { id: "e-1-2", source: "step-1", target: "step-2", label: "Tiroir ouvert (LOUPE)", ...edgeDefaults },
        { id: "e-2-3", source: "step-2", target: "step-3", label: "Coffret ouvert (425)", ...edgeDefaults }
      ]
    }
  },
  {
    id: "pedago-genially",
    name: "Mission Pédagogique (Genially Style)",
    badge: "Parfait pour classes & cours",
    duration: 50,
    difficulty: "Débutant",
    description: "3 énigmes indépendantes à résoudre dans n'importe quel ordre pour obtenir le code maître du coffre-fort.",
    project: {
      title: "Sauvetage du laboratoire",
      pitch: "Une réaction chimique instable menace le laboratoire. Désactivez les 3 sécurités pour couper l'alarme !",
      targetDuration: 50,
      nodes: [
        {
          id: "hub",
          type: "scene",
          position: { x: 120, y: 250 },
          data: {
            label: "Salle des commandes",
            kind: "Start",
            meta: "Hub central",
            color: "#eab308",
            story: "L'alarme retentit. Trois terminaux clignotent : Chimie, Physique et Informatique. Vous pouvez attaquer n'importe lequel !",
            durationMinutes: 5,
            items: [],
            puzzle: {
              id: "p-start",
              title: "Activer la console",
              prompt: "Tapez START pour initialiser les trois terminaux.",
              answer: "START",
              type: "code",
              hints: ["Tapez simplement START pour démarrer."],
              explanation: "Activation du hub."
            }
          }
        },
        {
          id: "chem",
          type: "scene",
          position: { x: 440, y: 100 },
          data: {
            label: "Terminal Chimie",
            kind: "Enigme",
            meta: "Chiffre 1",
            color: "#06b6d4",
            story: "Identifiez le liquide neutralisant d'après le tableau périodique.",
            durationMinutes: 12,
            items: [],
            puzzle: {
              id: "p-chem",
              title: "Numéro atomique",
              prompt: "Quel est le numéro atomique de l'Hélium ?",
              answer: "2",
              type: "logique",
              hints: ["C'est le 2e élément du tableau.", "Le chiffre est 2."],
              explanation: "Hélium = 2."
            }
          }
        },
        {
          id: "phys",
          type: "scene",
          position: { x: 440, y: 250 },
          data: {
            label: "Terminal Physique",
            kind: "Enigme",
            meta: "Chiffre 2",
            color: "#8b5cf6",
            story: "Calculez la tension du circuit pour isoler le disjoncteur.",
            durationMinutes: 12,
            items: [],
            puzzle: {
              id: "p-phys",
              title: "Loi d'Ohm",
              prompt: "U = R x I avec R = 4 et I = 2. Quelle est la valeur de U ?",
              answer: "8",
              type: "logique",
              hints: ["Multipliez 4 par 2.", "Le résultat est 8."],
              explanation: "4 x 2 = 8."
            }
          }
        },
        {
          id: "info",
          type: "scene",
          position: { x: 440, y: 400 },
          data: {
            label: "Terminal Informatique",
            kind: "Enigme",
            meta: "Chiffre 3",
            color: "#ec4899",
            story: "Décodez le message binaire 0101.",
            durationMinutes: 12,
            items: [],
            puzzle: {
              id: "p-info",
              title: "Binaire à décimal",
              prompt: "Quelle est la valeur décimale de 0101 ?",
              answer: "5",
              type: "code",
              hints: ["4 + 1 = ?", "La valeur est 5."],
              explanation: "0101 = 5."
            }
          }
        },
        {
          id: "vault",
          type: "scene",
          position: { x: 780, y: 250 },
          data: {
            label: "Désactivation Finale",
            kind: "Fin",
            meta: "Succès",
            color: "#10b981",
            story: "Combinez les trois chiffres trouvés (Chimie, Physique, Informatique) pour couper l'alarme !",
            durationMinutes: 10,
            items: [],
            puzzle: {
              id: "p-vault",
              title: "Code Maître (3 chiffres)",
              prompt: "Entrez les trois chiffres réunis dans l'ordre Chimie-Physique-Info.",
              answer: "285",
              type: "code",
              hints: ["Associez les 3 réponses : 2, 8, et 5.", "Le code est 285."],
              explanation: "Combinaison 285."
            }
          }
        }
      ],
      edges: [
        { id: "e-h-chem", source: "hub", target: "chem", label: "Module Chimie", ...edgeDefaults },
        { id: "e-h-phys", source: "hub", target: "phys", label: "Module Physique", ...edgeDefaults },
        { id: "e-h-info", source: "hub", target: "info", label: "Module Info", ...edgeDefaults },
        { id: "e-chem-v", source: "chem", target: "vault", label: "Chiffre 2 validé", ...edgeDefaults },
        { id: "e-phys-v", source: "phys", target: "vault", label: "Chiffre 8 validé", ...edgeDefaults },
        { id: "e-info-v", source: "info", target: "vault", label: "Chiffre 5 validé", ...edgeDefaults }
      ]
    }
  },
  {
    id: "mansion-hub",
    name: "Le Manoir Mystérieux (En étoile)",
    badge: "Exploration immersive",
    duration: 60,
    difficulty: "Intermédiaire",
    description: "Une exploration libre où les joueurs déverrouillent deux pièces annexes avant de converger vers la crypte.",
    project: {
      title: "La Malédiction de Lord Blackwood",
      pitch: "Explorez le vieux manoir et levez la malédiction avant minuit !",
      targetDuration: 60,
      nodes: [
        {
          id: "hall",
          type: "scene",
          position: { x: 80, y: 250 },
          data: {
            label: "Hall d'entrée",
            kind: "Start",
            meta: "Point de départ",
            color: "#eab308",
            story: "L'horloge comtoise sonne. Deux portes se dressent : la Bibliothèque à gauche et le Salon d'hiver à droite.",
            durationMinutes: 8,
            items: [{ id: "m1", name: "Journal intime", description: "Mentionne un secret dans chaque pièce.", category: "document" }],
            puzzle: {
              id: "p-hall",
              title: "Allumer les chandeliers",
              prompt: "Quel mot magique allume les bougies ?",
              answer: "LUMOS",
              type: "code",
              hints: ["C'est une formule bien connue de magicien.", "Commence par LUM..."],
              explanation: "Mot de passe d'ambiance LUMOS."
            }
          }
        },
        {
          id: "biblio",
          type: "scene",
          position: { x: 380, y: 120 },
          data: {
            label: "Bibliothèque",
            kind: "Enigme",
            meta: "Livre des Runes",
            color: "#3b82f6",
            story: "Des milliers d'ouvrages poussiéreux. Un livre à la tranche dorée dépasse d'une étagère.",
            durationMinutes: 18,
            items: [],
            puzzle: {
              id: "p-biblio",
              title: "Le message chiffré",
              prompt: "Déchiffrez le symbole runique sur la couverture.",
              answer: "SOLEIL",
              type: "logique",
              hints: ["Utilisez le signet pour remplacer chaque symbole par une lettre.", "Le mot représente un astre."],
              explanation: "Le mot décodé est SOLEIL."
            }
          }
        },
        {
          id: "salon",
          type: "scene",
          position: { x: 380, y: 380 },
          data: {
            label: "Salon d'hiver",
            kind: "Enigme",
            meta: "Piano hanté",
            color: "#a855f7",
            story: "Une mélodie mystérieuse semble provenir des touches d'un piano à queue.",
            durationMinutes: 18,
            items: [],
            puzzle: {
              id: "p-salon",
              title: "Partition de musique",
              prompt: "Retrouvez les 4 notes de musique inscrites sur la partition.",
              answer: "FADA",
              type: "manipulation",
              hints: ["Lisez les notes de gauche à droite sur la portée.", "Fa - Do - Ré - La ? Non, regardez bien : F - A - D - A."],
              explanation: "Notes de musique FADA."
            }
          }
        },
        {
          id: "crypt",
          type: "scene",
          position: { x: 720, y: 250 },
          data: {
            label: "La Crypte finale",
            kind: "Fin",
            meta: "Dénouement",
            color: "#10b981",
            story: "Les deux portes réunies mènent à la crypte. Le sarcophage s'ouvre, vous avez vaincu la malédiction !",
            durationMinutes: 16,
            items: [],
            puzzle: {
              id: "p-crypt",
              title: "Le mot de scellement",
              prompt: "Prononcez le mot final qui réunit l'Astre du jour et la Musique.",
              answer: "AURORA",
              type: "code",
              hints: ["Synonyme d'aube lumineuse en latin.", "Commence par AUR..."],
              explanation: "Mot final : AURORA."
            }
          }
        }
      ],
      edges: [
        { id: "e-h-b", source: "hall", target: "biblio", label: "Porte de gauche", ...edgeDefaults },
        { id: "e-h-s", source: "hall", target: "salon", label: "Porte de droite", ...edgeDefaults },
        { id: "e-b-c", source: "biblio", target: "crypt", label: "Symbole SOLEIL", ...edgeDefaults },
        { id: "e-s-c", source: "salon", target: "crypt", label: "Mélodie FADA", ...edgeDefaults }
      ]
    }
  }
];
