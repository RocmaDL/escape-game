"use client";

// Fichiers (parodie de l’appli iOS) : Récents, Partagés, Parcourir (Nuage Drive+, Sur mon
// jPhone, tags), dossiers, aperçu des documents. Contenu servi par le serveur (item
// « files », extra/perso.ts). Les fichiers sans aperçu ne sont pas téléchargés : Nuage+ est
// saturé. Routes : #/fichiers/<onglet>, #/fichiers/dossier/<nom>, #/fichiers/tag/<nom>,
// #/fichiers/fichier/<id>.
import "./fichiers.css";
import { useState } from "react";
import type { DocItem } from "@/shared/types";
import type { FilesItem } from "@/shared/perso";
import { fmtDetail, fmtList } from "@/shared/fiction-date";
import { useGame } from "../game";
import { back, go } from "../router";
import { actionSheet, sysAlert } from "../ui/alert";
import { Paper } from "../ui/media";
import { IosPage, SearchField, TabBar } from "../ui/ios";
import { persoItem, plural } from "./perso-kit";
import { Sym } from "../ui/sym";

type File = FilesItem["files"][number];
type Tab = "recents" | "partages" | "parcourir";
const TAG_COLOR: Record<string, string> = { Rouge: "#ff453a", Orange: "#ff9f0a", Jaune: "#ffd60a", Vert: "#30d158", Bleu: "#0a84ff", Violet: "#bf5af2", Gris: "#8e8e93" };
const TYPE: Record<File["type"], { label: string; color: string }> = {
  pdf: { label: "PDF", color: "#ff453a" },
  doc: { label: "DOC", color: "#0a84ff" },
  ppt: { label: "PPT", color: "#ff9f0a" },
  xls: { label: "XLS", color: "#30d158" },
  img: { label: "JPG", color: "#64d2ff" },
  zip: { label: "ZIP", color: "#8e8e93" },
  txt: { label: "TXT", color: "#8e8e93" },
};

export function FichiersApp({ args = [] }: { args?: string[] }) {
  const { state } = useGame();
  const data = persoItem(state, "files", "files");
  const [kind, arg] = args;
  if (!data) return <IosPage title="Parcourir"><p className="empty">Aucun fichier</p></IosPage>;
  if (kind === "fichier" && arg) return <Preview data={data} id={arg} />;
  if (kind === "dossier" && arg) return <Folder data={data} name={arg} />;
  if (kind === "tag" && arg) return <Folder data={data} name={arg} tag />;
  const tab: Tab = kind === "recents" || kind === "partages" ? kind : "parcourir";
  const bar = (
    <TabBar<Tab>
      tabs={[
        { id: "recents", label: "Récents", icon: <TabIc d="M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4.5l3 1.8" /> },
        { id: "partages", label: "Partagés", icon: <TabIc d="M4.5 18a4.5 4.5 0 019 0M9 7.5a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6zM15 18a4 4 0 015-3.9M16.5 8a2.4 2.4 0 100 4.8" /> },
        { id: "parcourir", label: "Parcourir", icon: <TabIc d="M3.5 7.5A1.5 1.5 0 015 6h4.5l2 2H19a1.5 1.5 0 011.5 1.5v8A1.5 1.5 0 0119 19H5a1.5 1.5 0 01-1.5-1.5z" /> },
      ]}
      value={tab}
      onChange={(t) => back(`#/fichiers/${t}`)}
    />
  );
  if (tab === "recents") return <Recents data={data} bar={bar} />;
  if (tab === "partages") return <Shared bar={bar} />;
  return <Browse data={data} bar={bar} />;
}

// ————————————————————————————————— onglets

function Recents({ data, bar }: { data: FilesItem; bar: React.ReactNode }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const files = [...data.files].sort((a, b) => b.at.localeCompare(a.at)).filter((f) => !needle || f.name.toLowerCase().includes(needle));
  return (
    <IosPage title="Récents" className="fi" tabbar={bar} below={<SearchField value={q} onChange={setQ} placeholder="Rechercher" />}>
      {files.length === 0 ? <p className="empty">Aucun résultat</p> : <div className="fi-grid">{files.map((f) => <FileTile key={f.id} f={f} />)}</div>}
    </IosPage>
  );
}

function Shared({ bar }: { bar: React.ReactNode }) {
  return (
    <IosPage title="Partagés" className="fi" tabbar={bar}>
      <div className="fi-empty">
        <b>Aucun élément partagé</b>
        <p>Les fichiers que d’autres personnes partagent avec vous dans Nuage Drive+ apparaissent ici.</p>
      </div>
    </IosPage>
  );
}

function Browse({ data, bar }: { data: FilesItem; bar: React.ReactNode }) {
  const tags = [...new Set(data.files.flatMap((f) => f.tags ?? []))];
  const count = (loc: "nuage" | "local") => data.files.filter((f) => data.folders.find((d) => d.name === f.folder)?.loc === loc).length;
  return (
    <IosPage title="Parcourir" className="fi" tabbar={bar}>
      <h3 className="fi-h">Emplacements</h3>
      <div className="group">
        <button className="cell chev" onClick={() => go(`#/fichiers/dossier/${encodeURIComponent("Nuage Drive+")}`)}>
          <span className="fi-loc" style={{ background: "#0a84ff" }}><Sym name="cloud" size={17} /></span>
          <span className="grow"><span className="t">Nuage Drive+</span><span className="s">{data.quota}</span></span>
          <span className="muted num">{count("nuage")}</span>
        </button>
        <button className="cell chev" onClick={() => go(`#/fichiers/dossier/${encodeURIComponent("Sur mon jPhone")}`)}>
          <span className="fi-loc" style={{ background: "#48484a" }}><Sym name="iphone" size={17} /></span>
          <span className="grow t">Sur mon jPhone</span>
          <span className="muted num">{count("local")}</span>
        </button>
        <button className="cell chev" onClick={() => go(`#/fichiers/dossier/${encodeURIComponent("Supprimés récemment")}`)}>
          <span className="fi-loc" style={{ background: "#48484a" }}><Sym name="trash" size={17} /></span>
          <span className="grow t">Supprimés récemment</span>
        </button>
      </div>
      <h3 className="fi-h">Favoris</h3>
      <div className="group">
        <button className="cell chev" onClick={() => go(`#/fichiers/dossier/${encodeURIComponent("Téléchargements")}`)}>
          <FolderIc color="#8e8e93" small />
          <span className="grow t">Téléchargements</span>
        </button>
      </div>
      {tags.length > 0 && (
        <>
          <h3 className="fi-h">Tags</h3>
          <div className="group">
            {tags.map((t) => (
              <button key={t} className="cell chev" onClick={() => go(`#/fichiers/tag/${encodeURIComponent(t)}`)}>
                <i className="fi-tag" style={{ background: TAG_COLOR[t] ?? "#8e8e93" }} />
                <span className="grow t">{t}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </IosPage>
  );
}

// ————————————————————————————————— dossiers

function Folder({ data, name, tag }: { data: FilesItem; name: string; tag?: boolean }) {
  const isRoot = name === "Nuage Drive+" || name === "Sur mon jPhone";
  const loc = name === "Nuage Drive+" ? "nuage" : "local";
  const sub = isRoot ? data.folders.filter((f) => f.loc === loc) : [];
  const files = tag
    ? data.files.filter((f) => f.tags?.includes(name))
    : isRoot
      ? []
      : data.files.filter((f) => f.folder === name).sort((a, b) => b.at.localeCompare(a.at));
  const parent = data.folders.find((f) => f.name === name);
  const backTo = parent ? `#/fichiers/dossier/${encodeURIComponent(parent.loc === "nuage" ? "Nuage Drive+" : "Sur mon jPhone")}` : "#/fichiers/parcourir";
  const backLabel = parent ? (parent.loc === "nuage" ? "Nuage Drive+" : "Sur mon jPhone") : "Parcourir";
  const n = sub.length + files.length;
  return (
    <IosPage title={name} backTo={backTo} backLabel={backLabel} className="fi">
      {n === 0 ? (
        <div className="fi-empty">
          <b>{name === "Supprimés récemment" ? "Aucun élément" : "Dossier vide"}</b>
          {name === "Supprimés récemment" && <p>Les éléments supprimés restent ici 30 jours.</p>}
        </div>
      ) : (
        <div className="fi-grid">
          {sub.map((f) => (
            <button key={f.name} className="fi-item" onClick={() => go(`#/fichiers/dossier/${encodeURIComponent(f.name)}`)}>
              <FolderIc color={f.color ?? "#0a84ff"} />
              <b>{f.name}</b>
              <small>{plural(data.files.filter((x) => x.folder === f.name).length, "élément")}</small>
            </button>
          ))}
          {files.map((f) => <FileTile key={f.id} f={f} />)}
        </div>
      )}
      {n > 0 && <p className="fi-count">{plural(n, "élément")}{isRoot && loc === "nuage" ? ` · ${data.quota}` : ""}</p>}
    </IosPage>
  );
}

function FileTile({ f }: { f: File }) {
  const { state } = useGame();
  const data = persoItem(state, "files", "files");
  const open = async () => {
    if (f.doc) return go(`#/fichiers/fichier/${f.id}`);
    const local = data?.folders.find((d) => d.name === f.folder)?.loc === "local";
    await sysAlert({
      title: `Impossible d’ouvrir « ${f.name} »`,
      message: local ? "Le format de ce fichier n’est pas pris en charge sur ce jPhone." : "Le fichier n’est pas téléchargé sur ce jPhone et le stockage Nuage+ est saturé.",
    });
  };
  return (
    <button className="fi-item" onClick={() => void open()} onContextMenu={(e) => { e.preventDefault(); void info(f); }}>
      <DocIc type={f.type} />
      <b>{f.name}</b>
      <small className="num">{fmtList(f.at)}</small>
      <small className="num">{f.size}{!f.doc && data?.folders.find((d) => d.name === f.folder)?.loc === "nuage" ? " ☁︎" : ""}</small>
      {f.tags?.map((t) => <i key={t} className="fi-tag sm" style={{ background: TAG_COLOR[t] ?? "#8e8e93" }} />)}
    </button>
  );
}

async function info(f: File) {
  await actionSheet({ title: f.name, message: `${TYPE[f.type].label} · ${f.size}\nModifié le ${fmtDetail(f.at)}`, actions: [{ id: "x", label: "Lire les informations", disabled: true }] });
}

// ————————————————————————————————— aperçu

function Preview({ data, id }: { data: FilesItem; id: string }) {
  const f = data.files.find((x) => x.id === id);
  const folder = f ? data.folders.find((d) => d.name === f.folder) : undefined;
  const backTo = f ? `#/fichiers/dossier/${encodeURIComponent(f.folder)}` : "#/fichiers/parcourir";
  if (!f?.doc) {
    return <IosPage title="Fichiers" large={false} backTo={backTo} backLabel="Retour"><p className="empty">Fichier introuvable.</p></IosPage>;
  }
  const doc = { ...f.doc, kind: "doc", id: `file-${f.id}` } as DocItem;
  const share = <button className="ios-icbtn" aria-label="Partager" onClick={() => void sysAlert({ title: "Partage indisponible", message: "Aucune connexion Internet." })}><ShareIc /></button>;
  return (
    <IosPage title={f.name} large={false} backTo={backTo} backLabel={folder?.name ?? "Retour"} className="fi fi-prev" end={share}>
      <div className="fi-paper"><Paper doc={doc} /></div>
      <p className="fi-count num">{f.size} · modifié le {fmtDetail(f.at)}</p>
    </IosPage>
  );
}

// ————————————————————————————————— icônes

function TabIc({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function FolderIc({ color, small }: { color: string; small?: boolean }) {
  const w = small ? 28 : 74;
  return (
    <svg viewBox="0 0 64 50" width={w} height={(w * 50) / 64} aria-hidden className="fi-folder">
      <path d="M2 8a5 5 0 015-5h15l5 5h30a5 5 0 015 5v30a5 5 0 01-5 5H7a5 5 0 01-5-5z" fill={color} opacity=".75" />
      <path d="M2 16a5 5 0 015-5h50a5 5 0 015 5v27a5 5 0 01-5 5H7a5 5 0 01-5-5z" fill={color} />
    </svg>
  );
}
function DocIc({ type }: { type: File["type"] }) {
  const t = TYPE[type];
  return (
    <svg viewBox="0 0 48 60" width="50" height="62" aria-hidden className="fi-doc">
      <path d="M4 4a3 3 0 013-3h25l12 12v43a3 3 0 01-3 3H7a3 3 0 01-3-3z" fill="#f2f2f7" />
      <path d="M32 1v9a3 3 0 003 3h9" fill="#d1d1d6" />
      <rect x="4" y="36" width="40" height="13" fill={t.color} />
      <text x="24" y="46" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{t.label}</text>
      {type !== "img" && [16, 21, 26, 31].map((y) => <rect key={y} x="10" y={y} width={y === 31 ? 18 : 28} height="2" rx="1" fill="#c7c7cc" />)}
    </svg>
  );
}
function ShareIc() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M12 3.5v11M8 7.5l4-4 4 4M6.5 11H5.5v9.5h13V11h-1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
