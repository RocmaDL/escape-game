"use client";

// Jeu (Candy Crouche) : audit 01 (SYS-30), « Niveau 1 287 · Plus de vies. Prochaine vie dans
// 29 min. » Le compte à rebours part de l’ouverture de l’appli. [Ajout] : Maman joue aussi, bien
// plus loin (niveau 2 341), et envoie des vies (bible §4.1 : elle transfère tout) ; la boutique
// de boosters où Max n’a jamais rien acheté (le paiement refusé fait écho au découvert du
// Crédit Nordique, fin novembre).
import "./candycrouche.css";
import { useEffect, useRef, useState } from "react";
import { actionSheet, hud, sysAlert } from "../../ui/alert";
import { DcScreen, Glyph, euros, t } from "./kit";
import type { DecorProps } from "./index";

const CURRENT = 1287;
const FIRST = 1279;
const LAST = 1298;
const LEVELS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => LAST - i);
const STARS = [3, 1, 2, 1, 1, 3, 2, 1];
const CANDY = ["#ff4f8b", "#ffb020", "#36c5f0", "#7ad151", "#b05cff", "#ff7a2f"];
const REGEN = 29 * 60;
const SHOP: [string, string, number, string][] = [
  ["Marteau-sucette × 3", "Écrase n’importe quel bonbon", 2.99, "#ff4f8b"],
  ["Pack du débutant", "5 boosters et 20 lingots", 4.99, "#36c5f0"],
  ["Lingots × 10", "Pour remplir vos vies", 1.99, "#ffb020"],
  ["Pack « Vendredi soir »", "Vies illimitées pendant 2 h", 9.99, "#b05cff"],
];

const fr = (n: number) => n.toLocaleString("fr-FR");
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

type Sheet = "lives" | "shop" | "inbox" | "level" | null;

export default function CandyCroucheDecor({ args = [] }: DecorProps) {
  void args;
  const [elapsed, setElapsed] = useState(0);
  const [gift, setGift] = useState(0);
  const [inbox, setInbox] = useState(true);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [loading, setLoading] = useState(false);
  const cur = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);
  // Carte centrée sur le niveau en cours (on ne fait défiler que la zone de l’appli).
  useEffect(() => {
    const el = cur.current;
    const sc = el?.closest<HTMLElement>("[data-scroll]");
    if (el && sc) sc.scrollTop += el.getBoundingClientRect().top - sc.getBoundingClientRect().top - sc.clientHeight / 2;
  }, []);

  // Une vie toutes les 30 min, la première dans 29 min (comme au moment où Max a lâché).
  const regen = elapsed < REGEN ? 0 : 1 + Math.floor((elapsed - REGEN) / 1800);
  const lives = Math.min(5, gift + regen);
  const next = elapsed < REGEN ? REGEN - elapsed : 1800 - ((elapsed - REGEN) % 1800);

  const buy = async (name: string, price: number) => {
    const r = await sysAlert({ title: "Confirmer l’achat", message: t(`${name} pour ${euros(price)} ?`), actions: [{ id: "no", label: "Annuler", style: "cancel" }, { id: "buy", label: "Acheter", bold: true }] });
    if (r === "buy") void sysAlert({ title: "Paiement refusé", message: t("Votre moyen de paiement a été refusé. Mettez à jour vos informations de paiement.") });
  };
  const ask = async () => {
    const r = await actionSheet({ title: "Demander des vies", actions: [{ id: "maman", label: "Maman" }, { id: "jojo", label: "Jojo le Boss" }] });
    if (r) hud({ icon: "send", text: "Demande envoyée" });
  };
  const play = () => {
    setSheet(null);
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      void sysAlert({ title: "Mise à jour requise", message: t("Une nouvelle version de Candy Crouche est disponible. Installez-la depuis le jStore pour continuer.") });
    }, 1300);
  };

  return (
    <DcScreen
      className="cdy"
      dock={
        <nav className="cdy-dock">
          <button onClick={() => setSheet("shop")}><span className="cdy-db" aria-hidden><Glyph name="gift" size={26} color="#fff" /></span>Boutique</button>
          <button className="cdy-play" onClick={() => setSheet(lives > 0 ? "level" : "lives")}>Jouer</button>
          <button onClick={() => setSheet("inbox")}><span className="cdy-db" aria-hidden><Glyph name="chat" size={24} color="#fff" />{inbox && <b>1</b>}</span>Messages</button>
        </nav>
      }
    >
      <div className="cdy-hud">
        <button className="cdy-pill" onClick={() => setSheet("lives")} aria-label={`${lives} vie, prochaine dans ${mmss(next)}`}>
          <span className={`cdy-heart${lives ? "" : " empty"}`} aria-hidden><b>{lives}</b></span>
          <span className="num">{lives >= 5 ? "Plein" : mmss(next)}</span>
        </button>
        <span className="cdy-pill"><span className="cdy-gold" aria-hidden /> <span className="num">0</span></span>
        <span className="cdy-pill"><span className="cdy-star" aria-hidden>★</span> <span className="num">{fr(2964)}</span></span>
      </div>
      <div className="cdy-mom">
        <span className="dc-av" style={{ width: 34, height: 34, fontSize: 14, background: "#c2185b" }}>B</span>
        <span>{t("Maman est au niveau 2 341. Elle a fini l’épisode « Lagon de réglisse ».")}</span>
      </div>

      <div className="cdy-map">
        <span className="cdy-ep top">Épisode 87 · Vallée des guimauves</span>
        {LEVELS.map((n, i) => {
          const x = Math.round(Math.sin(i * 0.9) * 82);
          const st = n < CURRENT ? "done" : n === CURRENT ? "now" : "locked";
          return (
            <div key={n} className="cdy-lv-wrap" ref={n === CURRENT ? cur : undefined} style={{ transform: `translateX(${x}px)` }}>
              {n === 1285 && <span className="cdy-ep">Épisode 86 · Forêt de nougat</span>}
              {n === CURRENT && <span className="cdy-me" aria-hidden>M</span>}
              <button className={`cdy-lv ${st}`} style={st !== "locked" ? { background: CANDY[n % CANDY.length] } : undefined} onClick={st === "now" ? () => setSheet(lives > 0 ? "level" : "lives") : undefined} aria-label={`Niveau ${fr(n)}`} aria-disabled={st === "locked"}>
                <b className="num">{fr(n)}</b>
              </button>
              {st === "done" && <span className="cdy-stars" aria-label={`${STARS[n % STARS.length]} étoiles`}>{"★".repeat(STARS[n % STARS.length])}<i>{"★".repeat(3 - STARS[n % STARS.length])}</i></span>}
            </div>
          );
        })}
      </div>
      <div className="cdy-pad" aria-hidden />

      {sheet && (
        <div className="dc-sheet-bg" onClick={() => setSheet(null)}>
          <div className={`dc-sheet cdy-sheet ${sheet}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={sheet === "shop" ? "Boutique" : sheet === "inbox" ? "Messages" : sheet === "level" ? `Niveau ${fr(CURRENT)}` : "Plus de vies"}>
            <div className="dc-grab" />
            {sheet === "lives" && (
              <>
                <h2>Plus de vies</h2>
                <span className="cdy-bigheart" aria-hidden><b>{lives}</b></span>
                <p className="cdy-next">Prochaine vie dans <b className="num">{mmss(next)}</b></p>
                <button className="cdy-btn pink" onClick={() => void sysAlert({ title: "Pas assez de lingots", message: t("Il faut 12 lingots pour remplir vos vies. Vous en avez 0.") })}>Remplir les vies · 12 lingots</button>
                <button className="cdy-btn blue" onClick={() => void ask()}>Demander à des amis</button>
              </>
            )}
            {sheet === "level" && (
              <>
                <h2>Niveau {fr(CURRENT)}</h2>
                <p className="cdy-goal">{t("Objectif : libérez 4 noisettes en 22 coups.")}</p>
                <p className="cdy-tries">Tentatives : 63</p>
                <button className="cdy-btn pink" onClick={play}>Jouer</button>
              </>
            )}
            {sheet === "shop" && (
              <>
                <h2>Boutique</h2>
                {SHOP.map(([n, d, p, c]) => (
                  <button key={n} className="cdy-shop" onClick={() => void buy(n, p)}>
                    <span className="cdy-shop-ic" style={{ background: c }} aria-hidden><Glyph name="gift" size={24} color="#fff" /></span>
                    <span className="grow"><b>{t(n)}</b><small>{d}</small></span>
                    <span className="cdy-price num">{euros(p)}</span>
                  </button>
                ))}
                <p className="cdy-note">Aucun achat effectué sur ce compte.</p>
              </>
            )}
            {sheet === "inbox" && (
              <>
                <h2>Messages</h2>
                {inbox ? (
                  <div className="cdy-msg">
                    <span className="dc-av" style={{ width: 44, height: 44, fontSize: 17, background: "#c2185b" }}>B</span>
                    <span className="grow"><b>{t("Maman vous a envoyé une vie 🙏")}</b><small>Mardi</small></span>
                    <button className="cdy-btn small" onClick={() => { setGift(1); setInbox(false); hud({ icon: "check", text: "+1 vie" }); }}>Accepter</button>
                  </div>
                ) : (
                  <p className="cdy-note">Aucun nouveau message.</p>
                )}
                <div className="cdy-msg old">
                  <span className="dc-av" style={{ width: 44, height: 44, fontSize: 17, background: "#c2185b" }}>B</span>
                  <span className="grow"><b>{t("Maman a besoin d’un ticket pour débloquer l’épisode 157")}</b><small>Dimanche</small></span>
                  <button className="cdy-btn small blue" onClick={() => hud({ icon: "send", text: "Ticket envoyé" })}>Envoyer</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {loading && (
        <div className="cdy-loading" role="status" aria-label="Chargement">
          <b>Candy Crouche</b>
          <span className="cdy-spin" aria-hidden />
        </div>
      )}
    </DcScreen>
  );
}
