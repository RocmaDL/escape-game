"use client";

// Réglages (parodie de l’appli iOS) : l’accueil (compte, bandeau Nuage+, connexions…) est
// dessiné ici ; toutes les autres pages sont décrites par le serveur (item « settings »,
// extra/system.ts) et rendues par un seul composant. Pages spéciales : Wi-Fi (réseaux captés,
// pièce de l’enquête, useView), Batterie (niveau en direct), Stockage, Temps d’écran, compte.
// Libellés iOS sobres ; l’humour vit dans les noms et les valeurs choisis par Max.
import "./reglages.css";
import { useEffect, useMemo, useState } from "react";
import type { WifiItem } from "@/shared/types";
import type { SettingsItem, SettingsPage, SettingsRow } from "@/shared/perso";
import { battery, useGame, useTicker, useView } from "../game";
import { go } from "../router";
import { sysAlert, sysPrompt } from "../ui/alert";
import { Ico } from "../ui/icons";
import { IosPage, SearchField, SetIcon, Toggle } from "../ui/ios";
import { typo } from "../ui/typo";
import { persoItem } from "./perso-kit";

type Icon = { bg: string; g?: string; char?: string };
interface RootRow { id: string; label: string; icon: Icon; value?: string; toggle?: boolean; badge?: number }

const ROOT: RootRow[][] = [
  [
    { id: "avion", label: "Mode Avion", icon: { bg: "#ff9f0a", g: "plane" }, toggle: false },
    { id: "wifi", label: "Wi-Fi", icon: { bg: "#0a84ff", g: "wifi" }, value: "Non connecté" },
    { id: "bluetooth", label: "Bluetooth", icon: { bg: "#0a84ff", g: "bt" }, value: "Activé" },
    { id: "cellulaire", label: "Réseau cellulaire", icon: { bg: "#30d158", g: "antenna" } },
    { id: "partage", label: "Partage de connexion", icon: { bg: "#30d158", g: "link" }, value: "Non" },
  ],
  [
    { id: "notifications", label: "Notifications", icon: { bg: "#ff3b30", g: "bell" } },
    { id: "sons", label: "Sons et vibrations", icon: { bg: "#ff2d55", g: "sound" } },
    { id: "concentration", label: "Concentration", icon: { bg: "#5e5ce6", g: "moon" } },
    { id: "temps-ecran", label: "Temps d’écran", icon: { bg: "#5e5ce6", g: "hourglass" } },
  ],
  [
    { id: "general", label: "Général", icon: { bg: "#8e8e93", g: "gear" }, badge: 1 },
    { id: "centre-controle", label: "Centre de contrôle", icon: { bg: "#8e8e93", g: "grid" } },
    { id: "luminosite", label: "Luminosité et affichage", icon: { bg: "#0a84ff", g: "sun" } },
    { id: "accueil", label: "Écran d’accueil et bibliothèque d’apps", icon: { bg: "#5e5ce6", g: "grid" } },
    { id: "accessibilite", label: "Accessibilité", icon: { bg: "#0a84ff", g: "access" } },
    { id: "fond", label: "Fond d’écran", icon: { bg: "#32ade6", g: "flower" } },
    { id: "code", label: "Reconnaissance faciale et code", icon: { bg: "#30d158", g: "face" } },
    { id: "sos", label: "Appel d’urgence SOS", icon: { bg: "#ff3b30", char: "SOS" } },
    { id: "batterie", label: "Batterie", icon: { bg: "#30d158", g: "battery" } },
    { id: "confidentialite", label: "Confidentialité et sécurité", icon: { bg: "#0a84ff", g: "hand" } },
  ],
  [
    { id: "jstore-r", label: "jStore", icon: { bg: "#0a84ff", char: "J" } },
    { id: "wallette-r", label: "Wallette et paiements", icon: { bg: "#1c1c1e", char: "▭" } },
  ],
  [{ id: "mdp", label: "Mots de passe", icon: { bg: "#8e8e93", g: "key" } }],
  [{ id: "apps", label: "Applications", icon: { bg: "#5e5ce6", g: "grid" } }],
];

const ALIAS: Record<string, string> = { notifs: "notifications" };
const toggles = new Map<string, boolean>();

export function ReglagesApp({ sub }: { sub?: string }) {
  const { state, markSeen } = useGame();
  const data = persoItem(state, "settings", "settings") as SettingsItem | undefined;
  const id = sub ? ALIAS[sub] ?? sub : undefined;
  useView(id === "wifi" ? "wifi" : null);
  // La pastille de l’icône annonce la mise à jour de jOS : elle s’efface quand on l’a vue.
  useEffect(() => {
    if (id === "general" || id === "maj") markSeen("reglages:maj");
  }, [id, markSeen]);
  const parents = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of data?.pages ?? []) for (const g of p.groups) for (const r of g.rows) if (r.to && !m.has(r.to)) m.set(r.to, p.id);
    return m;
  }, [data]);
  if (!id) return <Root data={data} />;
  const parentId = parents.get(id);
  const parent = parentId ? data?.pages.find((p) => p.id === parentId) : undefined;
  const backTo = parent ? `#/reglages/${parent.id}` : "#/reglages";
  const backLabel = parent?.title ?? "Réglages";
  if (id === "wifi") return <Wifi data={data} backTo={backTo} />;
  if (id === "wifi-connus") return <KnownWifi data={data} />;
  const page = data?.pages.find((p) => p.id === id);
  if (!page) {
    return (
      <IosPage title="Réglages" backTo={backTo} backLabel={backLabel} large={false}>
        <p className="empty">Cette page n’est pas disponible.</p>
      </IosPage>
    );
  }
  if (page.special === "battery" && data) return <Battery data={data} page={page} backTo={backTo} backLabel={backLabel} />;
  if (page.special === "storage" && data) return <Storage data={data} page={page} backTo={backTo} backLabel={backLabel} />;
  if (page.special === "screentime" && data) return <ScreenTime data={data} page={page} backTo={backTo} backLabel={backLabel} />;
  return <Page page={page} data={data} backTo={backTo} backLabel={backLabel} />;
}

// ————————————————————————————————— accueil

function Root({ data }: { data?: SettingsItem }) {
  const { seen } = useGame();
  const [q, setQ] = useState("");
  const [, force] = useState(0);
  const needle = q.trim().toLowerCase();
  const hits = useMemo(() => {
    if (!needle) return [];
    const out: { label: string; to: string; where: string }[] = [];
    for (const g of ROOT) for (const r of g) if (r.label.toLowerCase().includes(needle) && r.id !== "avion") out.push({ label: r.label, to: r.id, where: "Réglages" });
    for (const p of data?.pages ?? []) for (const g of p.groups) for (const r of g.rows) if (r.label.toLowerCase().includes(needle)) out.push({ label: r.label, to: r.to ?? p.id, where: p.title });
    return out.slice(0, 30);
  }, [needle, data]);
  const acc = data?.account;
  return (
    <IosPage title="Réglages" className="rg" below={<SearchField value={q} onChange={setQ} placeholder="Rechercher" />}>
      {needle ? (
        hits.length === 0 ? <p className="empty">Aucun résultat</p> : (
          <div className="group">
            {hits.map((h, i) => (
              <button key={`${h.to}-${i}`} className="cell chev" onClick={() => go(`#/reglages/${h.to}`)}>
                <span className="grow"><span className="t">{h.label}</span><span className="s">{h.where}</span></span>
              </button>
            ))}
          </div>
        )
      ) : (
        <>
          <div className="group">
            <button className="cell chev rg-acc" onClick={() => go("#/reglages/compte")}>
              <span className="rg-av" aria-hidden>{acc?.initials ?? "MD"}</span>
              <span className="grow"><span className="t">{acc?.name ?? "Maxime Duroc"}</span><span className="s">{acc?.sub ?? "Identifiant Nuage+"}</span></span>
            </button>
          </div>
          {data?.banner && (
            <div className="group rg-gap">
              <button className="cell chev rg-banner" onClick={() => go(`#/reglages/${data.banner!.to}`)}>
                <span className="grow"><span className="t">{data.banner.title}</span><span className="s wrap">{typo(data.banner.text)}</span></span>
              </button>
            </div>
          )}
          {ROOT.map((g, i) => (
            <div key={i} className="group rg-gap">
              {g.map((r) =>
                r.toggle !== undefined ? (
                  <div key={r.id} className="cell">
                    <SetIcon {...r.icon} />
                    <span className="grow t">{r.label}</span>
                    <Toggle label={r.label} on={toggles.get(r.id) ?? r.toggle} onChange={(v) => { toggles.set(r.id, v); force((n) => n + 1); }} />
                  </div>
                ) : (
                  <button key={r.id} className="cell chev" onClick={() => go(`#/reglages/${r.id}`)}>
                    <SetIcon {...r.icon} />
                    <span className="grow t">{r.label}</span>
                    {r.badge && !seen["reglages:maj"] ? <span className="rg-badge num">{r.badge}</span> : null}
                    {r.id === "avion" ? null : r.value && <span className="muted">{r.id === "wifi" && toggles.get("wifi") === false ? "Désactivé" : r.value}</span>}
                  </button>
                ),
              )}
            </div>
          ))}
        </>
      )}
    </IosPage>
  );
}

// ————————————————————————————————— page générique

function Rows({ rows, pageId }: { rows: SettingsRow[]; pageId: string }) {
  const { seen } = useGame();
  const [, force] = useState(0);
  return (
    <>
      {rows.map((r, i) => {
        const key = `${pageId}:${r.label}`;
        const icon = r.icon ? <SetIcon {...r.icon} /> : null;
        const text = <span className="grow"><span className={`t${r.action ? ` rg-${r.action}` : ""}`}>{r.label}</span>{r.sub && <span className="s">{r.sub}</span>}</span>;
        if (r.toggle !== undefined) {
          return (
            <div key={i} className="cell">
              {icon}{text}
              <Toggle label={r.label} on={toggles.get(key) ?? r.toggle} onChange={(v) => { toggles.set(key, v); force((n) => n + 1); }} />
            </div>
          );
        }
        if (r.check !== undefined) {
          const checked = toggles.get(`${pageId}:check`) === undefined ? r.check : toggles.get(`${pageId}:check:${r.label}`) ?? false;
          return (
            <button
              key={i}
              className="cell"
              role="radio"
              aria-checked={checked}
              onClick={() => {
                for (const x of rows) toggles.set(`${pageId}:check:${x.label}`, x.label === r.label);
                toggles.set(`${pageId}:check`, true);
                force((n) => n + 1);
              }}
            >
              {icon}{text}
              {checked && <span className="rg-tick" aria-hidden>✓</span>}
            </button>
          );
        }
        if (r.to) {
          return (
            <button key={i} className="cell chev" onClick={() => go(`#/reglages/${r.to}`)}>
              {icon}{text}
              {r.badge && !(r.to === "maj" && seen["reglages:maj"] && pageId !== "general") ? <span className="rg-badge num">{r.badge}</span> : null}
              {r.value && <span className="muted rg-val">{typo(r.value)}</span>}
            </button>
          );
        }
        if (r.action) {
          return (
            <button key={i} className="cell" onClick={() => void sysAlert(actionAlert(r.label))}>
              {icon}{text}
              {r.value && <span className="muted rg-val">{typo(r.value)}</span>}
            </button>
          );
        }
        return (
          <div key={i} className="cell">
            {icon}{text}
            {r.value && <span className="muted rg-val">{typo(r.value)}</span>}
          </div>
        );
      })}
    </>
  );
}

/** Réponse d’une ligne d’action (« Éteindre », « Déconnexion »…) : refus sobre façon iOS. */
function actionAlert(label: string) {
  if (/nuage\+ 50/i.test(label)) return { title: "Impossible de finaliser l’achat", message: "Vérifiez votre connexion au réseau et réessayez." };
  if (/déconnexion|désactiver|réinitialiser|modifier le code/i.test(label)) return { title: "Code requis", message: "Cette action n’est pas disponible tant que le jPhone est en mode économie d’énergie." };
  if (/éteindre/i.test(label)) return { title: "Glisser pour éteindre", message: "Le jPhone est en charge. Gardez-le allumé : des messages arrivent encore." };
  return { title: label, message: "Cette option n’est pas disponible pour le moment." };
}

function Groups({ page }: { page: SettingsPage }) {
  return (
    <>
      {page.groups.map((g, i) => (
        <section key={i} className="rg-sec">
          {g.header && <h3 className="rg-h">{g.header}</h3>}
          <div className="group"><Rows rows={g.rows} pageId={page.id} /></div>
          {g.footer && <p className="rg-f">{typo(g.footer)}</p>}
        </section>
      ))}
    </>
  );
}

function Page({ page, data, backTo, backLabel }: { page: SettingsPage; data?: SettingsItem; backTo: string; backLabel: string }) {
  const acc = data?.account;
  return (
    <IosPage title={page.title} large={false} backTo={backTo} backLabel={backLabel} className="rg">
      {page.special === "account" && (
        <div className="rg-me">
          <span className="rg-av big" aria-hidden>{acc?.initials ?? "MD"}</span>
          <b>{acc?.name}</b>
          <small>{acc?.email}</small>
        </div>
      )}
      {page.intro && (
        <div className="rg-intro">
          {page.intro.icon && <span className="rg-introic"><SetIcon {...page.intro.icon} /></span>}
          <b>{page.intro.title}</b>
          <p>{typo(page.intro.text)}</p>
        </div>
      )}
      <Groups page={page} />
    </IosPage>
  );
}

// ————————————————————————————————— Wi-Fi

const Bars = ({ n }: { n: number }) => <span className="rg-wifi" style={{ opacity: [0.45, 0.75, 1][n - 1] ?? 1 }}><Ico name="wifi" size={17} /></span>;

async function join(name: string, locked: boolean) {
  if (locked) {
    const r = await sysPrompt({ title: `Saisissez le mot de passe de « ${name} »`, input: { placeholder: "Mot de passe", secure: true }, actions: [{ id: "x", label: "Annuler", style: "cancel" }, { id: "ok", label: "Rejoindre", bold: true }] });
    if (r.id !== "ok") return;
  }
  await sysAlert({ title: `Impossible de se connecter à « ${name} »`, message: "Ce réseau n’est pas à portée." });
}

function Wifi({ data, backTo }: { data?: SettingsItem; backTo: string }) {
  const { state } = useGame();
  const [, force] = useState(0);
  const wifi = state.items.wifi as WifiItem | undefined;
  const on = toggles.get("wifi") ?? true;
  return (
    <IosPage title="Wi-Fi" large={false} backTo={backTo} backLabel="Réglages" className="rg">
      <div className="rg-intro small">
        <span className="rg-introic"><SetIcon bg="#0a84ff" g="wifi" /></span>
        <b>Wi-Fi</b>
        <p>Connectez-vous au Wi-Fi, consultez les réseaux disponibles et gérez les réglages de connexion.</p>
      </div>
      <div className="group">
        <div className="cell"><span className="grow t">Wi-Fi</span><Toggle label="Wi-Fi" on={on} onChange={(v) => { toggles.set("wifi", v); force((n) => n + 1); }} /></div>
      </div>
      {on && (
        <>
          <h3 className="rg-h">Réseaux</h3>
          <div className="group">
            <button className="cell" onClick={() => void join("Commissariat-Invités", true)}><span className="grow t">Commissariat-Invités</span><Ico name="lock" size={14} /><Bars n={2} /></button>
          </div>
          {wifi && (
            <>
              <h3 className="rg-h rg-wrap">{wifi.where}</h3>
              <div className="group">
                {wifi.networks.map((n) => (
                  <button key={n.name} className="cell" onClick={() => void join(n.name, n.locked)}>
                    <span className="grow t">{n.name}</span>
                    {n.locked && <Ico name="lock" size={14} />}
                    <Bars n={n.strength} />
                  </button>
                ))}
              </div>
              <p className="rg-f">Liste enregistrée par le jPhone à sa dernière position connue.</p>
            </>
          )}
        </>
      )}
      <div className="group rg-gap">
        <button className="cell chev" onClick={() => go("#/reglages/wifi-connus")}><span className="grow t">Réseaux connus</span><span className="muted num">{data?.wifiKnown.length ?? 0}</span></button>
        <div className="cell"><span className="grow t">Demander à rejoindre les réseaux</span><span className="muted">Notifier</span></div>
        <div className="cell"><span className="grow t">Partage de connexion auto.</span><span className="muted">Demander</span></div>
      </div>
    </IosPage>
  );
}

function KnownWifi({ data }: { data?: SettingsItem }) {
  return (
    <IosPage title="Réseaux connus" large={false} backTo="#/reglages/wifi" backLabel="Wi-Fi" className="rg">
      <div className="group" style={{ marginTop: 12 }}>
        {(data?.wifiKnown ?? []).map((n) => (
          <div key={n.name} className="cell"><span className="grow"><span className="t">{n.name}</span>{n.note && <span className="s">{n.note}</span>}</span><span className="muted small">Hors de portée</span></div>
        ))}
      </div>
      <p className="rg-f">Le jPhone se connecte automatiquement à ces réseaux lorsqu’ils sont à portée.</p>
    </IosPage>
  );
}

// ————————————————————————————————— Batterie

function Battery({ data, page, backTo, backLabel }: { data: SettingsItem; page: SettingsPage; backTo: string; backLabel: string }) {
  const { state, now } = useGame();
  useTicker(15_000);
  const lvl = battery(state, now());
  const [, force] = useState(0);
  const low = toggles.get("lowpower") ?? true;
  const b = data.battery;
  const bars = [...b.hours, lvl];
  const label = (i: number) => (i === 0 ? "7 h" : i === 8 ? "15 h" : i === 16 ? "23 h" : i === bars.length - 1 ? "Maint." : "");
  return (
    <IosPage title={page.title} large={false} backTo={backTo} backLabel={backLabel} className="rg">
      <div className="group">
        <div className="cell"><span className="grow t">Pourcentage de la batterie</span><Toggle label="Pourcentage de la batterie" on={toggles.get("pct") ?? true} onChange={(v) => { toggles.set("pct", v); force((n) => n + 1); }} /></div>
        <div className="cell"><span className="grow t">Mode économie d’énergie</span><Toggle label="Mode économie d’énergie" on={low} onChange={(v) => { toggles.set("lowpower", v); force((n) => n + 1); }} /></div>
      </div>
      <p className="rg-f">{typo(b.note)}</p>
      <div className="group rg-gap">
        <div className="cell"><span className="grow t">Santé et recharge de la batterie</span><span className="muted">{b.health}</span></div>
      </div>
      <h3 className="rg-h">Dernières 24 heures</h3>
      <div className="group rg-chart">
        <div className="rg-now"><b className="num">{lvl} %</b><span>⚡︎ En charge</span></div>
        <div className="rg-bars" role="img" aria-label="Niveau de la batterie sur 24 heures">
          {bars.map((v, i) => (
            <div key={i}>
              <b className={v === null ? "none" : v <= 10 ? "low" : ""} style={{ height: v === null ? undefined : `${Math.max(1.5, v)}%` }} />
              <span>{label(i)}</span>
            </div>
          ))}
        </div>
      </div>
      <h3 className="rg-h">Activité par app</h3>
      <div className="group">
        {b.usage.map((u) => (
          <div key={u.app} className="cell"><span className="grow"><span className="t">{u.app}</span>{u.note && <span className="s">{u.note}</span>}</span><span className="muted num">{u.pct} %</span></div>
        ))}
      </div>
    </IosPage>
  );
}

// ————————————————————————————————— Stockage

function Storage({ data, page, backTo, backLabel }: { data: SettingsItem; page: SettingsPage; backTo: string; backLabel: string }) {
  const s = data.storage;
  const total = Number(s.total.replace(/[^\d,]/g, "").replace(",", ".")) || 64;
  return (
    <IosPage title={page.title} large={false} backTo={backTo} backLabel={backLabel} className="rg">
      <div className="group rg-store">
        <div className="rg-storeh"><b>jPhone</b><span className="muted">{s.used}</span></div>
        <div className="rg-sbar" role="img" aria-label={s.used}>
          {s.parts.map((p) => <i key={p.label} style={{ width: `${(p.size / total) * 100}%`, background: p.color }} />)}
        </div>
        <div className="rg-legend">{s.parts.map((p) => <span key={p.label}><i style={{ background: p.color }} />{p.label}</span>)}</div>
      </div>
      <h3 className="rg-h">Recommandations</h3>
      <div className="group">
        <button className="cell" onClick={() => void sysAlert({ title: "Stockage Nuage+ saturé", message: "Passez à une offre supérieure pour activer Photos Nuage+." })}>
          <span className="grow"><span className="t rg-blue">Activer Photos Nuage+</span><span className="s wrap">Économisez jusqu’à {s.parts.find((p) => p.label === "Photos")?.size.toLocaleString("fr-FR") ?? "36"} Go en conservant les originaux dans Nuage+.</span></span>
        </button>
        <div className="cell"><span className="grow"><span className="t">Vérifier les vidéos téléchargées</span><span className="s wrap">Supprimez les vidéos regardées pour libérer de l’espace.</span></span></div>
      </div>
      <h3 className="rg-h">Applications</h3>
      <div className="group">
        {s.apps.map((a) => (
          <div key={a.name} className="cell"><span className="grow"><span className="t">{a.name}</span>{a.note && <span className="s wrap">{typo(a.note)}</span>}</span><span className="muted num">{a.size}</span></div>
        ))}
      </div>
    </IosPage>
  );
}

// ————————————————————————————————— Temps d’écran

function ScreenTime({ data, page, backTo, backLabel }: { data: SettingsItem; page: SettingsPage; backTo: string; backLabel: string }) {
  const st = data.screentime;
  const max = Math.max(1, ...st.byHour);
  return (
    <IosPage title={page.title} large={false} backTo={backTo} backLabel={backLabel} className="rg">
      <h3 className="rg-h">Hier</h3>
      <div className="group rg-chart">
        <div className="rg-now"><b className="num">{st.yesterday}</b><span>Moyenne quotidienne : {st.avg}</span></div>
        <div className="rg-bars st" role="img" aria-label="Temps d’écran par heure, hier">
          {st.byHour.map((v, i) => (
            <div key={i}>
              <b style={{ height: `${v ? Math.max(3, (v / max) * 100) : 0}%` }} />
              <span>{i % 6 === 0 ? `${i} h` : ""}</span>
            </div>
          ))}
        </div>
      </div>
      <h3 className="rg-h">Les plus utilisées</h3>
      <div className="group">
        {st.apps.map((a) => <div key={a.app} className="cell"><span className="grow t">{a.app}</span><span className="muted num">{a.time}</span></div>)}
      </div>
      <div className="group rg-gap">
        <div className="cell"><span className="grow t">Prises en main</span><span className="muted num">{st.pickups}</span></div>
        <div className="cell"><span className="grow"><span className="t">Notifications</span><span className="s">{st.notifTop}</span></span><span className="muted num">{st.notifs}</span></div>
      </div>
      <div className="group rg-gap">
        <div className="cell"><span className="grow t">Temps d’arrêt</span><span className="muted">Désactivé</span></div>
        <div className="cell"><span className="grow t">Limites d’app</span><span className="muted">Instagrim : 1 h</span></div>
      </div>
      <p className="rg-f">La limite d’Instagrim a été ignorée 46 fois cette semaine.</p>
    </IosPage>
  );
}
