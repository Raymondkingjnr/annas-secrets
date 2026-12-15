import "server-only";
import { createClient } from "next-sanity";

// Server-only Sanity client with the write token. Never import this from a client component.
// useCdn is off so stock and price reads are always fresh before writing.
const backClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_PROJECT_DATASET,
  useCdn: false,
  token: process.env.SANITY_STUDIO_TOKEN,
  apiVersion: "2021-10-21",
});

export default backClient;
