# MuPol Repository Instructions

## Project

MuPol is a mobile-first web service where individual musicians record
cross-project activities and naturally build a public portfolio.

The initial product is individual-centered.
Public Team hubs, Team co-management, and native mobile apps are not MVP scope.

## Sources of truth

Before planning or editing code, read the relevant documents:

- `docs/PRODUCT_SPEC.md`
- `docs/DOMAIN_MODEL.md`
- `docs/ARCHITECTURE.md`
- `docs/STACK_POC.md` when working on the stack PoC

If documents conflict, do not choose silently.
Report the conflict and ask which source should be updated.

Do not treat old prototypes, comments, or previous implementation details as
requirements when they conflict with the current documents.

## Durable domain rules

- One Account represents one human user.
- The personal artist identity and Team/Group Artist are separate domain concepts.
- A Team is created by an Account and can later invite member Accounts.
- Team Membership and Team management permission are separate concepts.
- One Activity must not be duplicated for each related person or Team.
- Participation links one Activity to its related individual and Team identities.
- Saving an Activity requires an explicit `PUBLIC` or `PRIVATE` visibility value.
- A Draft is not an Activity and may have visibility unset.
- MVP allows at most one active Draft per Account.
- A PUBLIC Activity must appear in the public portfolio immediately after a
  successful transaction.
- A PRIVATE Activity must never appear in public portfolio responses or metadata.
- Original images are private. Only processed derivatives may use public URLs.

## Architecture direction

Current PoC candidates:

- Web: Next.js App Router
- API: NestJS REST
- Contract: OpenAPI and Orval-generated clients
- Database: PostgreSQL on Neon
- ORM and migrations: Prisma
- Authentication candidate: Clerk
- Object storage: Cloudflare R2
- Deployment candidate: Railway
- Future mobile client: React Native, after the Web MVP stabilizes

These are candidates until the stack PoC and owner review are complete.
Do not describe them as final decisions before approval.

## URL and localization rules

- Korean UI uses `/ko`.
- Japanese UI uses `/ja`.
- Public portfolio URLs use the language-neutral form `/@slug`.
- Public portfolio content must be present in server-rendered HTML.
- Do not create `/ko/@slug` or `/ja/@slug` as canonical portfolio URLs.
- User-entered content does not require translation.
- When a translation is missing, display the original text.

## Implementation boundaries

- Prefer the smallest implementation that satisfies the current task.
- Do not implement excluded or future features without explicit approval.
- Do not introduce queues, event buses, microservices, or distributed
  infrastructure for hypothetical scale.
- Do not finalize repository or module structure based only on PoC convenience.
- Do not hand-write duplicate frontend DTOs when they can be generated from
  OpenAPI.
- Do not use an authentication-provider user ID as the primary domain foreign
  key. Map it to the internal Account ID.
- Do not expose credentials, session tokens, signed URLs, or original image URLs
  in logs or public responses.

## Working procedure

Before changing code:

1. Read this file and the relevant document under `docs/`.
2. Inspect the existing code and Git working tree.
3. State the intended scope, affected files, and verification method.
4. Identify requirement conflicts or missing decisions.
5. Wait for owner confirmation when the change would alter architecture,
   dependencies, data models, public API contracts, cost, or security policy.

While changing code:

- Keep changes limited to the requested task.
- Preserve unrelated owner changes.
- Add or update tests for changed behavior.
- Use existing repository scripts and conventions.
- Do not commit, push, deploy, create paid resources, or run destructive database
  operations without explicit authorization.

Before completing:

1. Run relevant lint, typecheck, tests, and build.
2. Report commands executed and their results.
3. List changed files.
4. Report unresolved risks and follow-up work.
5. Do not claim success based only on visual inspection.

## Current phase

The current phase is the minimal stack vertical-slice PoC.

The PoC should verify only:

- Next.js SSR and `/ko`, `/ja`, `/@slug`
- NestJS REST and OpenAPI
- Orval client generation
- minimal Clerk token verification in NestJS
- Neon/PostgreSQL and Prisma migration
- R2 private original and public derivative separation
- Railway Web/API deployment

Do not implement the complete MuPol MVP during the PoC.