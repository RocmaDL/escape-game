"use client";

// Écran minimal des applis à remplir en phase 2 (applis perso et de décor) : un grand titre
// iOS et un état vide sobre. Chaque appli garde son propre fichier ; elle remplace ce
// gabarit par son vrai contenu (servi par le serveur, voir server/scenario/extra/).
import "./stub.css";
import type { ReactNode } from "react";
import type { AppId } from "@/shared/types";
import { AppIcon } from "../ui/icons";
import { IosPage } from "../ui/ios";

export interface StubProps {
  id: AppId;
  /** Grand titre de l’écran principal (« Alarmes », « Rappels »…). */
  title: string;
  /** Titre de l’état vide (« Aucune alarme »). */
  empty: string;
  /** Ligne d’aide sous l’état vide, au ton d’iOS. */
  hint?: string;
  /** Fond de l’écran (par défaut : noir). */
  bg?: string;
  children?: ReactNode;
}

export function StubScreen({ id, title, empty, hint, bg, children }: StubProps) {
  return (
    <IosPage title={title} bg={bg} className={`stub stub-${id}`}>
      {children ?? (
        <div className="stub-empty">
          <span className="stub-ic" aria-hidden><AppIcon id={id} /></span>
          <b>{empty}</b>
          {hint && <p>{hint}</p>}
        </div>
      )}
    </IosPage>
  );
}
