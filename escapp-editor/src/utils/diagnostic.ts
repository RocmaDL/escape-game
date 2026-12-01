import { DiagnosticIssue, DiagnosticReport, SceneNode } from "@/types/escape-game";
import { Edge } from "@xyflow/react";

export function analyzeEscapeGame(nodes: SceneNode[], edges: Edge[]): DiagnosticReport {
  const issues: DiagnosticIssue[] = [];

  // 1. Détection Départ et Fin
  const startNodes = nodes.filter((n) => n.data.kind === "Start");
  const endNodes = nodes.filter((n) => n.data.kind === "Fin");

  const hasStart = startNodes.length > 0;
  const hasEnd = endNodes.length > 0;

  if (!hasStart) {
    issues.push({
      id: "no-start",
      type: "error",
      title: "Aucun point de départ (Start)",
      message: "Les joueurs ont besoin d'une scène d'introduction pour comprendre la mission et le briefing.",
    });
  } else if (startNodes.length > 1) {
    issues.push({
      id: "multi-start",
      type: "warning",
      title: "Plusieurs points de départ",
      message: "Vous avez plusieurs scènes de départ. Pour des débutants, il est conseillé de commencer au même endroit.",
    });
  }

  if (!hasEnd) {
    issues.push({
      id: "no-end",
      type: "error",
      title: "Aucune scène de fin (Victoire)",
      message: "Définissez une scène finale avec le statut 'Fin' pour que les joueurs sachent quand ils ont gagné !",
    });
  }

  // 2. Détection des nœuds orphelins (aucun lien)
  const connectedNodeIds = new Set<string>();
  edges.forEach((e) => {
    connectedNodeIds.add(e.source);
    connectedNodeIds.add(e.target);
  });

  const orphanNodes = nodes.filter((n) => !connectedNodeIds.has(n.id) && nodes.length > 1);
  orphanNodes.forEach((node) => {
    issues.push({
      id: `orphan-${node.id}`,
      type: "error",
      title: `Scène orpheline : « ${node.data.label} »`,
      message: "Cette scène n'est reliée à aucune autre. Les joueurs ne pourront jamais y accéder !",
      nodeId: node.id,
    });
  });

  // 3. Détection des culs-de-sac (sans sortie et n'étant pas une Fin)
  const nodesWithOutgoing = new Set(edges.map((e) => e.source));
  const deadEndNodes = nodes.filter(
    (n) => n.data.kind !== "Fin" && !nodesWithOutgoing.has(n.id) && connectedNodeIds.has(n.id)
  );

  deadEndNodes.forEach((node) => {
    issues.push({
      id: `deadend-${node.id}`,
      type: "warning",
      title: `Cul-de-sac : « ${node.data.label} »`,
      message: "Cette scène n'a aucun lien de sortie vers la suite. Prévoyez une issue vers une autre scène ou vers la fin.",
      nodeId: node.id,
    });
  });

  // 4. Analyse des énigmes & système d'indices (Pédagogie débutant)
  let puzzlesWithoutHintsCount = 0;
  let puzzlesWithoutCodeCount = 0;

  nodes.forEach((node) => {
    if (node.data.kind === "Enigme" || node.data.puzzle) {
      const puzzle = node.data.puzzle;
      if (!puzzle || !puzzle.answer?.trim()) {
        puzzlesWithoutCodeCount++;
        issues.push({
          id: `no-code-${node.id}`,
          type: "warning",
          title: `Énigme sans réponse : « ${node.data.label} »`,
          message: "Définissez un mot de passe, un code ou une clé pour valider cette étape.",
          nodeId: node.id,
        });
      }

      const hintsCount = puzzle?.hints?.filter((h) => h?.trim().length > 0).length ?? 0;
      if (hintsCount === 0) {
        puzzlesWithoutHintsCount++;
        issues.push({
          id: `no-hints-${node.id}`,
          type: "tip",
          title: `Pas d'indices prévus : « ${node.data.label} »`,
          message: "Règle d'or : prévoyez au moins 1 ou 2 indices progressifs au cas où les joueurs bloquent.",
          nodeId: node.id,
        });
      }
    }
  });

  // 5. Calcul et équilibrage de la durée
  const totalEstimatedMinutes = nodes.reduce((sum, n) => sum + (n.data.durationMinutes || 10), 0);

  if (totalEstimatedMinutes > 75) {
    issues.push({
      id: "too-long",
      type: "warning",
      title: `Durée estimée élevée (${totalEstimatedMinutes} min)`,
      message: "Pour des débutants ou en classe, un escape game dépasse rarement 45 à 60 minutes. Pensez à simplifier.",
    });
  } else if (nodes.length > 2 && totalEstimatedMinutes < 20) {
    issues.push({
      id: "too-short",
      type: "tip",
      title: `Durée estimée courte (${totalEstimatedMinutes} min)`,
      message: "Votre jeu risque d'être plié en moins de 20 minutes. N'hésitez pas à rajouter une étape intermédiaire.",
    });
  }

  // Calcul du score de conception (sur 100)
  let penalty = 0;
  issues.forEach((issue) => {
    if (issue.type === "error") penalty += 25;
    else if (issue.type === "warning") penalty += 12;
    else if (issue.type === "tip") penalty += 5;
  });

  const score = Math.max(10, Math.min(100, 100 - penalty));

  return {
    score,
    totalEstimatedMinutes,
    hasStart,
    hasEnd,
    orphanCount: orphanNodes.length,
    deadEndCount: deadEndNodes.length,
    puzzlesWithoutHintsCount,
    puzzlesWithoutCodeCount,
    issues,
  };
}
