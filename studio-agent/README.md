# Studio for the Content Agent

A second Sanity Studio, on v6, hosted by Sanity at `https://annas-secrets.sanity.studio`.
The store assistant (Content Agent) only works when a Studio on v5.1 or later is
connected to the project. The Studio embedded in the Next.js app at `/studio`
stays on v4 because Sanity 5+ needs React 19, and the app is on React 18.

- Same project (`9b3y1it8`) and dataset (`production`) as `/studio`.
- Uses the shared schema in `../schemaTypes`. Change the schema there; both Studios pick it up.
- Has its own dependencies and lockfile. It is not part of the Next.js build.

## First-time setup (Node 22.12 or later)

```bash
cd studio-agent
pnpm install
pnpm exec sanity login     # if not signed in already
pnpm run deploy:studio      # builds, hosts the Studio and deploys the schema
```

Then open the URL it prints, sign in, and wait for it to load once. That connects it
to the Content Agent.

## After a schema change

Run `pnpm run deploy:studio` here again so the hosted Studio and the agent see the new fields.
