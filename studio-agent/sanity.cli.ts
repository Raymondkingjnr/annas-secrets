import { defineCliConfig } from "sanity/cli";

/**
 * The shared schema imports icons the @sanity/icons v3 way, which the embedded
 * v4 Studio needs: `import { TrolleyIcon } from "@sanity/icons"`. Icons v5
 * (used by Sanity v6) only exports them from subpaths, so rewrite those
 * imports in ../schemaTypes to `import { TrolleyIcon } from "@sanity/icons/Trolley"`.
 */
const ICON_IMPORT = /import\s*\{([^}]+)\}\s*from\s*["']@sanity\/icons["'];?/g;

function schemaIconSubpaths() {
  return {
    name: "annas-secrets:schema-icon-subpaths",
    enforce: "pre" as const,
    transform(code: string, id: string) {
      if (!id.replace(/\\/g, "/").includes("/schemaTypes/")) return null;
      if (!code.includes("@sanity/icons")) return null;
      return code.replace(ICON_IMPORT, (_match, names: string) =>
        names
          .split(",")
          .map((name) => name.trim())
          .filter(Boolean)
          .map((name) => {
            const [imported, local] = name.split(/\s+as\s+/);
            const file = imported.replace(/Icon$/, "");
            const binding = local ? `${imported} as ${local}` : imported;
            return `import { ${binding} } from "@sanity/icons/${file}";`;
          })
          .join("\n"),
      );
    },
  };
}

export default defineCliConfig({
  api: {
    projectId: "9b3y1it8",
    dataset: "production",
  },
  // Hosted at https://<studioHost>.sanity.studio. If this name is taken,
  // `sanity deploy` asks for another one; put that name here afterwards.
  studioHost: "annas-secrets",
  deployment: {
    // Stay on the installed version; upgrade on purpose with pnpm.
    autoUpdates: false,
  },
  vite: (config) => ({
    ...config,
    plugins: [schemaIconSubpaths(), ...(config.plugins ?? [])],
    resolve: {
      ...config.resolve,
      // ../schemaTypes sits next to the Next.js app, whose node_modules has
      // Sanity v4 + React 18. Force these imports to this folder's copies so
      // the Studio never mixes two Reacts or two Sanity versions.
      dedupe: [
        ...(config.resolve?.dedupe ?? []),
        "react",
        "react-dom",
        "sanity",
        "@sanity/icons",
        "styled-components",
      ],
    },
  }),
});
