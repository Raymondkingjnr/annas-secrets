import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
// Same schema as the embedded Studio at /studio, so there is one source of truth.
import { schemaTypes } from "../schemaTypes";

// Document types that exist once, with a fixed id.
const SINGLETONS = new Set(["storeSettings"]);

export default defineConfig({
  name: "default",
  title: "Anna's Secrets",

  projectId: "9b3y1it8",
  dataset: "production",

  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Content")
          .items([
            S.listItem()
              .title("Store settings")
              .id("storeSettings")
              .schemaType("storeSettings")
              .child(
                S.document()
                  .schemaType("storeSettings")
                  .documentId("storeSettings")
                  .title("Store settings"),
              ),
            S.divider(),
            ...S.documentTypeListItems().filter(
              (item) => !SINGLETONS.has(item.getId() ?? ""),
            ),
          ]),
    }),
    visionTool(),
  ],

  schema: {
    types: schemaTypes,
    // Hide singletons from "Create new document".
    templates: (templates) =>
      templates.filter(({ schemaType }) => !SINGLETONS.has(schemaType)),
  },

  document: {
    // Singletons can be edited and published, but not duplicated or deleted.
    actions: (actions, { schemaType }) =>
      SINGLETONS.has(schemaType) ?
        actions.filter(
          ({ action }) =>
            action && ["publish", "discardChanges", "restore"].includes(action),
        )
      : actions,
  },
});
