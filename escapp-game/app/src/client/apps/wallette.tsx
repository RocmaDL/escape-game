"use client";

// Wallette (parodie de Cartes) : pile de cartes, carte ouverte (recto, code, tampons,
// transactions), détails (« … »), cartes expirées. Contenu servi par le serveur
// (item « wallet », extra/perso.ts). Routes : #/wallette, #/wallette/<carte>,
// #/wallette/<carte>/infos, #/wallette/expirees.
import "./wallette.css";
import type { WalletCard, WalletItem } from "@/shared/perso";
import { fmtDetail, fmtList } from "@/shared/fiction-date";
import { useGame } from "../game";
import { go } from "../router";
import { actionSheet, hud, sysAlert } from "../ui/alert";
import { IosPage } from "../ui/ios";
import { typo } from "../ui/typo";
import { persoItem, plural } from "./perso-kit";

export function WalletteApp({ args = [] }: { args?: string[] }) {
  const { state } = useGame();
  const w = persoItem(state, "wallet", "wallet");
  const [id, sub] = args;
  if (!w) return <IosPage title="Wallette"><p className="empty">Aucune carte</p></IosPage>;
  if (id === "expirees") return <Expired w={w} />;
  const card = id ? w.cards.find((c) => c.id === id) : undefined;
  if (card && sub === "infos") return <CardInfo card={card} w={w} />;
  if (card && sub === "transactions") return <Payments card={card} w={w} />;
  if (card) return <CardPage card={card} w={w} />;
  return <Stack w={w} />;
}

// ————————————————————————————————— pile

function Stack({ w }: { w: WalletItem }) {
  const live = w.cards.filter((c) => !c.expired);
  const expired = w.cards.length - live.length;
  const add = async () => {
    const r = await actionSheet({
      title: "Ajouter à Wallette",
      actions: [
        { id: "card", label: "Carte bancaire" },
        { id: "transit", label: "Carte de transport" },
        { id: "id", label: "Pièce d’identité" },
      ],
    });
    if (r) await sysAlert({ title: "Impossible d’ajouter la carte", message: "Une connexion Internet est nécessaire pour vérifier cette carte auprès de son émetteur." });
  };
  return (
    <IosPage title="Wallette" className="wl" end={<button className="ios-icbtn" onClick={() => void add()} aria-label="Ajouter une carte"><PlusIc /></button>}>
      <div className="wl-stack">
        {live.map((c, i) => (
          <button key={c.id} className="wl-peek" style={{ zIndex: i + 1 }} onClick={() => go(`#/wallette/${c.id}`)} aria-label={c.name}>
            <Face card={c} compact />
          </button>
        ))}
      </div>
      {expired > 0 && (
        <div className="group wl-gap">
          <button className="cell chev" onClick={() => go("#/wallette/expirees")}>
            <span className="grow t">Cartes expirées</span>
            <span className="muted num">{expired}</span>
          </button>
        </div>
      )}
    </IosPage>
  );
}

function Expired({ w }: { w: WalletItem }) {
  const list = w.cards.filter((c) => c.expired);
  return (
    <IosPage title="Cartes expirées" large={false} backTo="#/wallette" backLabel="Wallette" className="wl">
      <p className="wl-f wl-intro">Les cartes expirées restent ici. Touchez une carte pour la consulter.</p>
      <div className="wl-grid">
        {list.map((c) => (
          <button key={c.id} onClick={() => go(`#/wallette/${c.id}`)} aria-label={c.name}>
            <Face card={c} compact />
          </button>
        ))}
      </div>
    </IosPage>
  );
}

// ————————————————————————————————— carte

function Face({ card, compact }: { card: WalletCard; compact?: boolean }) {
  return (
    <div className={`wl-card${compact ? " compact" : ""}${card.expired ? " expired" : ""}`} style={{ background: card.bg, color: card.fg ?? "#fff" }}>
      <div className="wl-top">
        <b>{card.name}</b>
        {card.label && <small>{card.label}</small>}
      </div>
      {!compact && (
        <>
          {card.type === "payment" ? (
            <div className="wl-pay">
              <span className="wl-chip" aria-hidden />
              <span className="num">{card.number}</span>
              <i className="wl-brand">VIZZA</i>
            </div>
          ) : (
            <div className="wl-fields">
              {(card.fields ?? []).slice(0, 3).map((f) => (
                <span key={f.label}><small>{f.label}</small><b>{f.value}</b></span>
              ))}
            </div>
          )}
          {card.status && <div className="wl-status">{card.status}</div>}
        </>
      )}
    </div>
  );
}

function CardPage({ card, w }: { card: WalletCard; w: WalletItem }) {
  const pays = w.payments.filter((p) => p.card === card.id);
  const back = card.expired ? "#/wallette/expirees" : "#/wallette";
  const more = (
    <button className="ios-icbtn" onClick={() => go(`#/wallette/${card.id}/infos`)} aria-label="Détails de la carte">
      <MoreIc />
    </button>
  );
  return (
    <IosPage title="" large={false} backTo={back} backLabel={card.expired ? "Expirées" : "Wallette"} className="wl" end={more}>
      <div className="wl-open"><Face card={card} /></div>
      {card.type === "payment" && (
        <>
          <div className="wl-row">
            <button className="wl-btn" onClick={() => void sysAlert({ title: "Paiement sans contact", message: "Approchez le haut du jPhone du terminal. Le paiement par reconnaissance faciale n’est pas disponible." })}>
              Payer
            </button>
          </div>
          <h3 className="wl-h">Dernières transactions</h3>
          <div className="group">
            {pays.slice(0, 5).map((p, i) => <PayRow key={i} p={p} />)}
            <button className="cell chev" onClick={() => go(`#/wallette/${card.id}/transactions`)}><span className="grow t wl-link">Toutes les transactions</span></button>
          </div>
        </>
      )}
      {card.stamps && (
        <div className="wl-stamps" aria-label={`${card.stamps.n} sur ${card.stamps.of}`}>
          {Array.from({ length: card.stamps.of }, (_, i) => <i key={i} className={i < card.stamps!.n ? "on" : ""} />)}
        </div>
      )}
      {card.code && !card.expired && (
        <div className={`wl-code${card.status ? " off" : ""}`}>
          {card.code === "qr" ? <Qr seed={card.id + card.name} /> : <Barcode seed={card.id + card.name} />}
          <small>{card.status ? "Ce badge n’ouvre plus aucune porte." : "Présentez ce code à la borne."}</small>
        </div>
      )}
      {card.expired && <p className="wl-f wl-intro">Cette carte a expiré.</p>}
      {card.type !== "payment" && (card.fields?.length ?? 0) > 3 && (
        <div className="group wl-gap">
          {card.fields!.slice(3).map((f) => <div key={f.label} className="cell"><span className="grow t">{f.label}</span><span className="muted">{f.value}</span></div>)}
        </div>
      )}
    </IosPage>
  );
}

type Pay = WalletItem["payments"][number];

function PayRow({ p }: { p: Pay }) {
  return (
    <button className="cell wl-pay-row" onClick={() => void sysAlert({ title: p.merchant, message: `${p.amount}\n${fmtDetail(p.at)}${p.place ? `\n${p.place}` : ""}\n${p.status ?? "Transaction effectuée"}` })}>
      <span className="wl-ic" aria-hidden>{p.icon ?? "💳"}</span>
      <span className="grow"><span className="t">{p.merchant}</span><span className="s">{p.place ? `${p.place} · ` : ""}{fmtList(p.at)}</span></span>
      <span className="num wl-amt">{p.amount}</span>
    </button>
  );
}

function Payments({ card, w }: { card: WalletCard; w: WalletItem }) {
  const pays = w.payments.filter((p) => p.card === card.id);
  return (
    <IosPage title="Transactions" large={false} backTo={`#/wallette/${card.id}`} backLabel={card.name} className="wl">
      <p className="wl-f wl-intro">{plural(pays.length, "transaction")} sur les 60 derniers jours.</p>
      <div className="group">{pays.map((p, i) => <PayRow key={i} p={p} />)}</div>
    </IosPage>
  );
}

function CardInfo({ card, w }: { card: WalletCard; w: WalletItem }) {
  void w;
  const rows = [...(card.fields ?? []), ...(card.back ?? [])];
  const remove = async () => {
    const r = await actionSheet({ title: `Supprimer « ${card.name} » de Wallette ?`, actions: [{ id: "del", label: "Supprimer la carte", style: "destructive" }] });
    if (r === "del") hud({ icon: "x", text: "Code du jPhone requis" });
  };
  return (
    <IosPage title={card.name} large={false} backTo={`#/wallette/${card.id}`} backLabel="Carte" className="wl">
      <div className="group wl-gap">
        {rows.map((r) => (
          <div key={r.label} className="cell"><span className="grow"><span className="s">{r.label}</span><span className="t wrap">{typo(r.value)}</span></span></div>
        ))}
      </div>
      {card.status && <p className="wl-f">{card.status}</p>}
      <div className="group wl-gap">
        <div className="cell"><span className="grow t">Mises à jour automatiques</span><span className="muted">Activées</span></div>
        <div className="cell"><span className="grow t">Suggérer sur l’écran verrouillé</span><span className="muted">Non</span></div>
      </div>
      <div className="group wl-gap">
        <button className="cell" onClick={() => void remove()}><span className="grow t wl-red">Supprimer la carte</span></button>
      </div>
    </IosPage>
  );
}

// ————————————————————————————————— codes dessinés (décor, aucune donnée lisible)

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0), h / 4294967296);
}

function Qr({ seed }: { seed: string }) {
  const r = hash(seed);
  const n = 25;
  const cells: string[] = [];
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!finder(x, y) && r() > 0.52) cells.push(`M${x} ${y}h1v1h-1z`);
  const eye = (x: number, y: number) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  return (
    <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} width="168" height="168" aria-label="Code QR" role="img">
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
      <path d={`${cells.join("")}${eye(0, 0)}${eye(n - 7, 0)}${eye(0, n - 7)}`} fill="#000" fillRule="evenodd" />
    </svg>
  );
}

function Barcode({ seed }: { seed: string }) {
  const r = hash(seed);
  const bars: { x: number; w: number }[] = [];
  let x = 4;
  while (x < 196) {
    const w = 1 + Math.floor(r() * 3);
    if (r() > 0.4) bars.push({ x, w });
    x += w + 1;
  }
  return (
    <svg viewBox="0 0 200 70" width="240" height="84" aria-label="Code-barres" role="img">
      <rect width="200" height="70" fill="#fff" />
      {bars.map((b) => <rect key={b.x} x={b.x} y="6" width={b.w} height="58" fill="#000" />)}
    </svg>
  );
}

function PlusIc() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M12 7.5v9M7.5 12h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
}
function MoreIc() {
  return <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.7" /><circle cx="7.6" cy="12" r="1.4" fill="currentColor" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /><circle cx="16.4" cy="12" r="1.4" fill="currentColor" /></svg>;
}
