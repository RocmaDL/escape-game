// ESLint (configuration plate) : règles de Next.js (Core Web Vitals) et TypeScript.
// Les exceptions sont justifiées une par une ci-dessous.
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Les textes du jeu sont en français : apostrophes et guillemets typographiques partout.
      "react/no-unescaped-entities": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      // Règles du React Compiler (eslint-plugin-react-hooks 6). Le projet n’active pas le
      // compilateur ; les cas signalés (remise à zéro d’un état quand une prop change, lecture
      // d’une ref pendant une animation, Date.now() dans un rendu d’horloge) sont voulus et
      // testés. Gardées en avertissement : à traiter fichier par fichier, pas en masse.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/globals": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
      // Médias servis tels quels (WebP générés, hors ligne via le service worker) : next/image
      // et son optimiseur ne servent à rien ici.
      "@next/next/no-img-element": "off",
    },
  },
  // media/ : kit de génération des images et vidéos (scripts Node, three.js minifié), hors appli.
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/sw.js", "media/**"]),
]);

export default eslintConfig;
