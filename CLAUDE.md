# Local Business Site Template — Project Memory

This is the **template repo** — the shared source for every client site
built with `site-structure-planner-supabase`, `webpage-copywriter`, and
`frontend-site-builder-supabase`. Each client gets its own repo created
from this one (`gh repo create --template=...`, see README.md) plus its own
Supabase project. This file exists so the standards and hard-won fixes
below carry into every future client build, not just the first one
(Counselor Marketing Co.) they were learned on.

**Working discipline**: generic, reusable work happens here. Anything
specific to one client (their actual copy, their palette, their business
facts) happens in that client's own repo, never here. When a fix belongs in
both (a real bug, not a client preference), fix it here first, then sync
outward — never patch a client repo and forget to bring the fix back.

**Where client-specific decisions get written down**: each client repo
keeps its own `NOTES.md` at the repo root — SEO/keyword research findings
and category decisions, business-fact gaps (missing address, no custom
domain yet, etc.), brand-voice/positioning calls, and anything else that's
true of *that* client but would be noise (or actively wrong) in every other
client's repo. `NOTES.md` is never synced in either direction — the template
repo doesn't have one, and a client repo's `NOTES.md` never gets copied back
here. If you're about to write a client-specific fact into this file, it
belongs in that client's `NOTES.md` instead; if you're documenting a real
bug or a reusable pattern, it belongs here, illustrated with a real example
if one helps (plenty of sections below use a real CMC anecdote to make a
generic lesson concrete — that's fine, the line is "specific facts, kept
out" not "specific examples, kept out").

## Non-negotiable standards for every client build

These aren't aspirational — they're the direct output of an actual design
+ SEO + schema audit pass done on the first real client site. Treat all of
these as "done" criteria, not nice-to-haves, for every future client.

### Content depth & keywords

- Hit the word-count range for the page's `page_type` — see
  `webpage-copywriter/references/page-types.md`. Don't pad to hit a number
  and don't skip the range to save time.
- Use the page's `focus_keyword` naturally — exact-match phrase 2-7 times
  in normal-length copy, bolded on first use, plus natural variants
  throughout. **Never chase a fixed repetition count on a long keyword
  phrase** — a 4+ word phrase repeated 6-10 times verbatim in ~600-900
  words reads as spam and risks a Google helpful-content penalty. See
  `webpage-copywriter/references/keyword-usage-rules.md` — it's explicit
  about this.
- Contact pages, legal/utility pages, and any placeholder/stub page (no
  real content yet) are **not** keyword-optimization targets. Keyword-
  stuffing a Privacy Policy or a Contact page isn't good SEO practice.
- A `Content Pillar` page type that's actually a single-client case study
  (not a genuine broad-topic-cluster piece) doesn't need to hit the full
  1,800-3,500 word pillar range — right-size it with real, specific detail
  instead of padding toward a word count with content that isn't there yet
  (e.g. don't invent traffic/ranking numbers that don't exist).

### Schema markup

- Every page gets JSON-LD via `buildPageSchemas()` (`src/lib/schema.ts`) —
  this is already wired through `BaseLayout.astro`, don't hand-write
  JSON-LD inline in a template.
- **Before calling any client build done**: validate real pages through
  both [Google's Rich Results
  Test](https://search.google.com/test/rich-results) and the [Schema.org
  Validator](https://validator.schema.org/) — not just eyeballing the
  generated JSON. Rich Results Test only surfaces types currently eligible
  for a visual search result (Breadcrumbs, etc.) — a clean 0-errors/
  0-warnings result on the Schema.org Validator is what actually confirms
  `Service`/`Organization`/`FAQPage`/etc. are structurally valid.
- **`FAQPage` schema**: only from genuine, visible Q&A already on the page.
  The pattern is `pages.faqs` (`[{question, answer}]`) → `FAQ.astro` (a
  real `<details>/<summary>` accordion) → `buildFAQSchema()`, appended
  whenever `faqs` is non-empty, independent of `page_type`. Never invent
  questions just to get the schema type on a page — see
  `frontend-site-builder-supabase/references/schema-markup.md` rule 6.
- **`Organization`/`LocalBusiness` should have `logo` and `same_as` set**
  when the business has them. If there's no real logo file yet and the
  brand is wordmark-only (text, no icon mark), generate one from the real
  CSS wordmark rather than leaving `logo` empty or inventing a new mark —
  see "Generating a logo from a CSS wordmark" below.
- **Never** generate `Review`/`AggregateRating` schema from a site's own
  `testimonial_quote`/`testimonial_author` columns — that's a Google
  structured-data policy violation, even though the testimonial itself is
  fine to render visibly.

### Images

- `ImageSlot.alt` is a required field at the type level, but that only
  catches a *missing* alt, not a lazy one (`"photo"`, `"headshot"`). Every
  image needs a real, specific description of what's actually in the
  frame — see `frontend-site-builder-supabase/references/
  supabase-technical-setup.md` for the standard and an example.
- Work the page's focus keyword into at least one image's alt text when it
  fits naturally (per `keyword-usage-rules.md`'s placement checklist) —
  never force it, never at the cost of accuracy.

### Domain

- **A client site left on its raw `<username>.github.io/<repo>` GitHub
  Pages subdomain has a real, structural SEO ceiling, independent of how
  good the content is.** Confirmed via Mangools SiteProfiler on CMC's own
  site: Domain Authority 1. Get a custom domain configured as basic
  infrastructure for every client, ideally *before* investing heavily in
  content/SEO work — content built up on a shared-subdomain URL loses
  momentum if the domain changes later, so it's cheaper to fix this early
  than to migrate authority after the fact.

### Local SEO — Google Business Profile & citations

- **The website is not what wins the local map pack — the Google Business
  Profile is.** On-page content and schema markup drive organic blue-link
  rankings and reinforce local relevance, but the map pack's own ranking
  (proximity, category match, review count/recency/rating, NAP citation
  consistency) is won mostly *off* the website. Treat a GBP + citation
  audit as a real phase of every client build, not an assumption covered
  by "do they have one claimed and verified" at intake — claimed and
  verified is not the same as optimized.
- **Audit for real, concrete NAP mismatches across directories** (Google
  Business Profile itself, Psychology Today or the industry-relevant
  directory, Yelp, Facebook, Nextdoor, any local award/chamber listing) —
  don't just confirm they exist. Found live on Freedom Counseling
  Services' real citations: their Google Business Profile and website both
  list `(502) 523-2970`, but their Psychology Today listing showed a
  completely different number, `(502) 878-7153` — a real trust-signal
  mismatch on a high-authority directory that was already ranking
  organically. This kind of thing doesn't show up unless you actually
  check each citation directly, not just confirm a directory listing
  exists.
- **Compare the client's review count/rating against the actual "People
  also search for" competitors shown on their own GBP listing**, not
  competitors picked in the abstract — Google surfaces the real
  comparison set directly on the profile page. A client sitting at 10
  reviews next to a direct competitor with 51 is a concrete, prioritized
  gap, not a vague "get more reviews" recommendation.
- **A counseling/therapy client's review strategy needs different handling
  than a typical local business.** Soliciting Google reviews from therapy
  clients raises a real confidentiality/disclosure question that doesn't
  exist for, say, a plumbing company — a public review can itself reveal
  that someone is in therapy. Don't recommend a generic "ask every client
  for a review" tactic for a clinical practice; defer to the client's own
  ethical/professional judgment on how or whether to solicit reviews
  actively.
- **A migrating client's existing domain may carry real authority worth
  protecting, unlike a from-scratch build.** Freedom Counseling Services'
  real domain (`freedomcounselingservices.org` — confirmed via Mangools
  SiteProfiler after the client initially gave a slightly wrong URL,
  worth double-checking against what's actually live and ranking, not just
  what the client remembers) came in at Domain Authority 15 and was
  already ranking position #4 organically for a real target keyword,
  ahead of several lower-DA competitors — a real, non-zero starting
  position, not a blank slate like CMC's own brand-new domain (DA 1).
  **Proper 301 redirects from every existing indexed URL to its new
  equivalent become a hard requirement during migration in this case** —
  losing that position by resetting to a fresh, unindexed site would be a
  real, avoidable regression, not just a missed opportunity.

### Conversion / CTA discipline

- The Hero's CTA button is above the fold — don't remove it or push the
  page's only call-to-action to the bottom.
- **Never let two CTAs compete with mismatched copy on the same view.**
  `Hero.astro`'s `showAside` pattern (suppresses its own CTA button
  whenever a form already occupies the `aside` slot) and
  `LeadGenerator`'s `submitText` prop (so a form's submit button matches
  its heading instead of a generic "Send") both exist specifically to
  prevent this — reuse them, don't reintroduce the mismatch on a future
  client's homepage.
- CTA heading/button text comes from `page.cta_heading`/`cta_button_text`,
  never hardcoded — see `page-templates.md`.
- **A hover-revealed nav dropdown's trigger word is also a real link, but
  most visitors never discover that.** `Header.astro`'s dropdown always
  prepends an explicit, visually set-apart link back to the parent page
  itself as the dropdown's first item — don't remove this trying to
  "declutter" a dropdown; it's the fix for a real, reported point of
  confusion (a "Resources" nav item whose own destination — the blog
  index — was undiscoverable except by clicking the trigger word itself,
  which a hover-dropdown UI hides).

## Real bugs found and fixed here — don't reintroduce these

These were all genuinely live and broken at some point on the first real
client build, several of them past a first "looks done" pass. Read this
before touching the related code on a future client site.

- **`import.meta.env.BASE_URL` doesn't reliably carry a trailing slash.**
  `withBase()` (`src/lib/url.ts`) handles this correctly — strip and
  re-add the slash explicitly. Assuming either way broke every
  non-homepage link on first deploy once. Any new helper that builds a
  URL from `BASE_URL` or `Astro.site` needs the same care — this bit
  `CTA.astro`'s default href and `robots.txt.ts`'s `Sitemap:` line
  separately, months apart, before both were fixed.
- **`page.purpose` is internal planning metadata — it must never reach
  anything public.** It has held things like exact pricing tiers
  (`"$800/mo tier for solo private-practice clinicians"`). This leaked
  into public output **three separate times** on the first client build:
  the Hero subhead, Services Overview card blurbs, and — found during a
  later schema audit — the `Service`/`Person` JSON-LD `description` field
  and a `BaseLayout` meta-description fallback. All fixed by using
  `meta_description` instead, with no fallback to `purpose`. If you're
  adding a new place that needs page-level descriptive text, reach for
  `meta_description`, never `purpose`, as the reflex.
- **Any component that can render more than once per page must use class
  selectors, not `id`.** `LeadGenerator` originally used
  `id="lead-form"`; a second instance (e.g. a compact form embedded in a
  Hero alongside the full form further down) would have silently failed
  to submit, since `getElementById` only wires up the first match. Fixed
  with `.lead-form`/`querySelectorAll`. Check this before giving any new
  component an `id` at all.
- **The `anon` Supabase key has read-only access to `pages` and
  `business`.** A PATCH with the anon key returns `204` (looks
  successful) but silently updates zero rows — there's no RLS UPDATE
  policy for `anon` on either table, by design (see `0001_init.sql`).
  Any content write needs the **service_role key**
  (`supabase projects api-keys --project-ref <ref>`), used only as an
  ephemeral env var in the shell, **never** committed to a repo file or
  written into a script that gets saved.
- **A Supabase content edit does not rebuild the live site.** Content is
  fetched at build time only — after any Supabase edit, trigger a rebuild
  via `gh workflow run "Build and deploy to GitHub Pages" --ref main`
  (the workflow already has `workflow_dispatch` wired up for this).
- **A GitHub Pages deploy can fail by retrying the identical commit SHA**
  — looks like a stuck/timed-out deployment, but is actually
  `deployment_cancelled`. A fresh (even empty) commit fixes it.
- **`@supabase/supabase-js` needs Node ≥22** for native WebSocket support
  to construct its client at all, even though this template never uses
  realtime features. Both the GitHub Actions workflow and local dev need
  Node 22+ (`package.json`'s `engines` field documents this; local dev via
  nvm: `nvm install 22 && nvm use 22`).
- **A `node -e "..."` script's env vars must be set *before* the
  command** (`VAR=x node -e ...`), not after — passed after, they're
  silently treated as script arguments instead of environment variables.
- **PostgREST refuses an unscoped UPDATE** ("UPDATE requires a WHERE
  clause") — always filter by `id` or `slug` on any PATCH.
- **The StoryBrand Plan and any genuine Q&A content are structured data,
  not prose.** `PlanSteps.astro` (`pages.plan_steps`) and `FAQ.astro`
  (`pages.faqs`) both exist so this content gets real visual separation
  instead of being buried in a numbered list or bolded-question
  paragraphs inside `copy`. When either gets written into `copy` instead
  (or in addition), pull it out into the structured column and remove it
  from `copy` so it isn't rendered twice.
- **Never hardcode one client's identity into shared template code.**
  `OptimizedImage.astro`'s Unsplash attribution link had a specific
  client's business slug hardcoded into the `utm_source` UTM parameter —
  every future client site would have silently inherited the wrong
  attribution. Fixed by reading `PUBLIC_UNSPLASH_APP_NAME` instead (falls
  back to a generic name if unset) — this identifies the *Unsplash
  Application* registered on unsplash.com/oauth/applications, not the
  client, and is meant to be the same value across every client site that
  shares one Unsplash API app. If a UTM value, an API app name, or any
  other identifier needs a slug (no spaces/apostrophes), derive one rather
  than passing user-supplied text straight into a query string.
- **A new `PUBLIC_*` env var isn't wired up just because a component reads
  it and `.env.example` documents it.** It also has to be explicitly
  passed through in `.github/workflows/deploy.yml`'s `npm run build`
  step's `env:` block — `PUBLIC_UNSPLASH_APP_NAME` was defined and
  documented for a while before anyone noticed the workflow never actually
  passed it to the build, so setting the GitHub secret alone would have
  done nothing. Check the workflow file, not just `.env.example`, when
  adding any new build-time env var.
- **`rsync -a` (without `--delete`) never removes a file from the client
  repo that was deleted in the template repo.** Deleting
  `src/pages/leads.astro` from the template and re-running the standard
  sync command left the old file sitting untouched in the client repo —
  it kept building a stale `/leads` route silently (no error, just a
  route that should be gone still existing) until it was manually
  deleted there too. Any future page/file *removal* in the template needs
  a manual matching delete in the client repo — the sync command only
  ever adds/updates, never subtracts. (Don't reach for `--delete` either:
  the client repo has its own files the template doesn't know about —
  `.env`, client copy, images — that a blanket `--delete` would wipe.)
- **Tailwind's `hidden` class loses to a responsive display utility like
  `md:flex` on the same element, regardless of JS.** `#admin-content` was
  `class="hidden md:flex"`, toggled via `classList.remove('hidden')` on
  login — but Tailwind generates responsive utilities *after* base
  utilities in the compiled stylesheet, so at `md`+ viewport widths
  `md:flex` always wins in the cascade, whether or not JS has removed
  `hidden`. The admin dashboard and the login form rendered simultaneously
  on any screen ≥768px wide, before login. Fixed by toggling
  `element.style.display` (inline styles always beat classes) instead of
  `classList`, in both `adminAuth.ts`'s view-toggle functions and
  `AdminLayout.astro`'s markup (`style="display: none;"` instead of the
  `hidden` class). Any element that needs both a JS-controlled show/hide
  *and* a responsive display value needs this pattern, not `classList` +
  a `hidden` utility.
- **A form field existing in the admin UI doesn't mean the public template
  renders it.** The blog post form (`admin/blog.astro`) collects
  `author_name`/`credentials` — both real, already-existing `pages`
  columns, already fed into `Person` schema in `schema.ts` — but
  `BlogPost.astro` never actually displayed a byline on the rendered page.
  Caught by publishing a real test post and reading the live HTML rather
  than just checking the admin form saved correctly. When wiring a new
  admin-editable field, verify it end-to-end on the *public* page it's
  supposed to affect, not just that the form round-trips to the database.
- **A Supabase content edit doesn't rebuild the live site on its own —
  every admin screen that edits content needs to trigger a rebuild
  itself.** `admin/blog.astro`'s Publish button always called the
  `publish-site` Edge Function, but Phase 4's `admin/content.astro`
  (business info, testimonials, page copy) never did — saving a change
  there silently never went live until something unrelated happened to
  trigger a rebuild (a blog publish, or a manual `gh workflow run`).
  Found while building Phase 6, not by testing Phase 4 itself. Fixed by
  having every save handler call the shared `triggerRebuild()`
  (`lib/publishFunction.ts`). Any *new* content-editing save action needs
  this too — it's easy to add a save button and forget the site doesn't
  rebuild itself just because Supabase accepted the write.
- **An invite/recovery email's destination silently depends on the
  Supabase dashboard's "Site URL" setting, which has no connection to
  the actual code and goes stale the moment a route changes.** Found in
  production, not testing: a real password-reset link sent the client
  to `/leads` — the pre-Phase-3 route — because Site URL had been set
  once, early on, and never updated when Phase 3 moved that page to
  `/admin/leads`. First click 404'd; the second attempt (after fixing
  Site URL in the dashboard) also failed because the original token had
  since expired, requiring a fresh email. **The real fix isn't "remember
  to keep Site URL updated" — it's not depending on it at all.** Every
  call that sends an invite/recovery email now passes an explicit
  `redirectTo`, computed client-side via `window.location.origin +
  withBase('/admin/leads')` at the moment of the call (see
  `admin/team.astro`'s `inviteRedirectTo` and `adminAuth.ts`'s
  "Forgot password?" handler) — this can never drift out of sync with
  the actual app, unlike a dashboard field nobody remembers to revisit.
  `supabase/functions/publish-site`'s `invite`/`resend` actions forward
  whatever `redirectTo` the caller provides straight into
  `inviteUserByEmail(email, { redirectTo })` rather than guessing at a
  fixed value themselves — the function has no reliable way to know the
  site's own public URL from its own environment anyway. Site URL still
  exists as a fallback for anything that doesn't pass `redirectTo`
  explicitly, but nothing in this app depends on it being correct
  anymore. Also added a real self-service "Forgot password?" link to the
  login form itself (previously the agency had to manually trigger a
  reset via script) — same `redirectTo` pattern, so it was the natural
  place to fix this properly rather than as a one-off patch.
- **Staff invite emails were sending successfully but the "Accept the
  invite" link landed on the homepage instead of the account-setup page
  (reported by the client, 2026-09-10).** The app's own `redirectTo`
  code was already correct (see the fix directly above) — the real
  cause was this project's Supabase Auth "Redirect URLs" allow list
  (`uri_allow_list`) sitting completely empty, so every `redirectTo`
  ever passed was silently rejected and replaced with the bare
  `site_url` (`https://www.freedomcounselingservices.org`, no path).
  Almost certainly dated back to initial project setup, not the later
  custom-domain migration — `uri_allow_list` isn't part of the Postgres
  schema at all, so nothing about that migration would have touched it
  either way. Fixed via the Management API: `PATCH /v1/projects/{ref}
  /config/auth {"uri_allow_list": "https://www.freedomcounselingservices
  .org/**"}`. Verified for real, not just by reading the config back —
  generated a throwaway invite link via `/auth/v1/admin/generate_link`
  and `curl`'d it directly, confirming the redirect landed on
  `/admin/leads` with a working `access_token`/`type=invite` fragment
  — then deleted the test user. See `frontend-site-builder-supabase`'s
  `supabase-technical-setup.md` for the generalized version of this fix
  — every client project needs this checked, not just this one.
- **`ContentPillar.astro` never rendered the `FAQ` component**, even
  though `schema.ts` appends `FAQPage` JSON-LD schema for *any* page with
  a non-empty `faqs` array, independent of `page_type` (`if
  (page.faqs.length > 0) schemas.push(buildFAQSchema(page))`). A Content
  Pillar with `faqs` set was generating structured data for Q&A content
  that was never actually visible on the page — a direct violation of
  this file's own FAQPage rule above, and the kind of gap that only shows
  up once a Content Pillar actually gets real FAQ content, not on a first
  "looks done" pass. Fixed by importing and rendering `<FAQ
  faqs={page.faqs} />` in `ContentPillar.astro`, the same way
  `ServicePage.astro` already did. Any new template that renders a page
  type schema.ts treats as FAQ-eligible needs the same check — don't
  assume a template renders everything schema.ts might describe.
- **`renderCopy()`'s markdown parser had no base-path handling for
  internal links.** A markdown link written directly into `pages.copy`
  (e.g. `[SEO](/seo)`) rendered as a raw `/seo` href — correct in local
  dev, a 404 on GitHub Pages once the site is served under a base path
  (`/<client-repo-name>/`), the same class of bug `withBase()`
  (`src/lib/url.ts`) already exists to prevent everywhere else in this
  app. Nobody had written an inline copy link before, so the gap sat
  unnoticed until the first page that used one. Fixed with a custom
  `marked` `renderer.link` in `lib/markdown.ts` that runs `withBase()` on
  any href starting with a single `/` (external URLs, `mailto:`, `tel:`,
  `#anchors`, and protocol-relative `//` hrefs pass through untouched).
  Any future place that renders markdown from `pages.copy` needs the same
  renderer override, not just `renderCopy()`'s existing call sites.
- **Populating a schema-feeding field without rendering it anywhere is the
  same bug as the FAQ one above, just quieter.** `buildArticleSchema()`
  (`schema.ts`) has always read `author_name`/`date_published`/
  `date_modified` for `Content Pillar` pages and included them in that
  page's JSON-LD (`schema.author`, `schema.datePublished`,
  `schema.dateModified`) — but three of CMC's own Content Pillar pages had
  `author_name`/`date_published` populated with real values while
  `ContentPillar.astro` never rendered a byline anywhere, meaning real,
  live schema was describing a byline no visitor could actually see. Found
  while building the "Reviewed by" byline feature below, not by auditing
  for it directly. Before adding a new field to a `pages` row, check
  whether `schema.ts` already reads it for that `page_type` — if so, either
  render it visibly or don't populate it, never populate-but-hide.
- **A new `page_type` that's meant to stand in for an existing one needs
  every place that switches on the old type updated, not just the
  template file itself.** `Service Hub` was introduced as `ContentPillar
  .astro`'s full feature set plus `PlanSteps`/a CTA button (see below),
  but two other places still only recognized `'Content Pillar'`:
  `BlogPost.astro`'s lookup of a spoke post's owning hub page (`allPages
  .find((p) => p.page_type === 'Content Pillar' && ...)`), and `schema.ts`
  `buildPageSchemas()`'s switch statement, which fell through to the
  generic `WebPageSchema` default for any `Service Hub` page instead of
  `buildArticleSchema()`. Found while starting Freedom Counseling
  Services' real blog posts — every one of their spoke posts would have
  linked back to nothing, and none of their 8 hub pages would have gotten
  Article/BlogPosting schema, despite having real bylines and long-form
  copy identical in shape to a Content Pillar's. `BaseLayout.astro`'s
  `og:type` meta tag had the same `'Content Pillar'`-only check (fixed to
  include `Service Hub` and, since it was an obvious analogous gap once
  spotted, `Blog Post` too — a blog post's own OG type should also be
  `article`, not the `website` default it was silently getting). When
  adding a page type that's explicitly meant to share another type's
  behavior, grep for every literal `page_type === 'Content Pillar'` (or
  whichever type it extends) — a template file being updated doesn't mean
  `schema.ts` or a sibling template's cross-reference logic was.
- **Tailwind Typography's `.prose` class adds its own decorative smart
  quotes around a blockquote's first/last paragraph by default**
  (`content: open-quote`/`close-quote`) — a markdown pull-quote written
  the natural way, with literal quotation marks around a person's actual
  words (`> "..."`, the pattern every `Counselor Profile` bio on Freedom
  Counseling Services uses), rendered as a doubled `""...""` on the live
  page. Not caught on a first "looks done" pass — it only showed up while
  visually verifying a freshly-published page, not from reading the
  markdown source or the component code, since nothing in either one
  looks wrong in isolation. Fixed globally in `global.css` (`.prose
  blockquote p:first-of-type::before, .prose blockquote p:last-of-type
  ::after { content: none; }`) rather than stripping the quote marks out
  of existing/future `copy` content — a global CSS fix means nobody has
  to remember a special "no literal quotes in a blockquote" rule when
  writing copy later. Check any page with a markdown blockquote (`>` in
  `copy`) after this fix lands on a given client site, to confirm the
  double-quote artifact is actually gone, not just that the CSS rule was
  added.
- **`admin/blog.astro`'s hero-image upload/Unsplash picker has existed
  since Lead Magnets (see that section below) — but neither
  `BlogIndex.astro`'s cards nor `BlogPreview.astro`'s related-articles
  cards ever rendered `page.images.hero`, `author_name`, `date_published`,
  or a read-time estimate.** The exact same "populated but nothing
  renders it" shape as the Reviewed-by byline bug and the FAQ-schema bug
  above, just on blog cards instead of a page field — found the same way,
  by actually looking at a real client's live blog index (Freedom
  Counseling Services), not by reading the admin form or the component
  code in isolation. All 10 of Freedom's real posts already had a real
  hero image on file (sourced through the admin's existing Unsplash
  picker) — this was purely a rendering gap, not a missing-content one.
  Fixed by extracting a shared `BlogPostCard.astro` (image, category,
  title, excerpt, author avatar via the new `getAuthorHeadshot()`
  helper, publish date, `estimateReadingTime()`'s "X min read") used by
  both `BlogIndex.astro` (its featured post *and* grid, via a `featured`
  prop that switches to a horizontal image-left layout — was two
  separately hand-rolled card markups before, now one component) and
  `BlogPreview.astro`'s related-articles grid, so a future change to
  what a blog card shows can't land in one place and drift from the
  other two. When adding a new template that lists `Blog Post` pages as
  cards, reuse `BlogPostCard.astro` — don't hand-roll a fourth copy.
  - **A card's own image can't reuse `OptimizedImage.astro` at its
    default settings when the whole card is already an `<a>`** — the
    component's Unsplash-attribution badge is itself an `<a>`, and a
    nested `<a>` inside another `<a>` is invalid HTML with unpredictable
    click behavior across browsers. Caught this before it shipped, not
    after, by tracing through what `OptimizedImage` actually renders
    rather than assuming a component reuse would just work. Fixed with a
    new `showCredit?: boolean` prop (default `true`) on
    `OptimizedImage.astro` — `BlogPostCard.astro` passes `false` for
    both its hero thumbnail and the author-headshot thumbnail, since
    both sit inside the card's own outer link. The full, real attribution
    still shows on the post's own article page (`BlogPost.astro`'s
    `Hero`, which isn't nested inside another link) — this only avoids a
    second, nested one on the card. Any future image placed inside a
    card-as-link needs the same `showCredit={false}`, not a raw `<img>`
    that skips `OptimizedImage`'s compression/dimensions entirely.
  - **`getAuthorHeadshot(authorName, allPages)`** (`src/lib/pages.ts`,
    next to `getCounselorOptions`) matches a Blog Post's `author_name`
    against a live `Counselor Profile` page's `title` — same
    derive-don't-invent discipline as everything else in this project.
    Returns `null` (no avatar rendered, never a broken image) for any
    client with no `Counselor Profile` page type at all, which is the
    normal case for a non-counseling client like Counselor Marketing
    Co.'s own site — the component degrades gracefully rather than
    needing a per-client opt-out.
- **`OptimizedImage.astro`'s own wrapper `<div>` had no height, so a
  percentage-based `h-full`/`object-cover` on the `<img>` inside it had
  nothing definite to resolve against.** CSS only honors `height: 100%`
  when the element's containing block itself has a definite height — a
  plain block `<div>` with no height set falls back to `auto` (sized to
  its content), so `height: 100%` on the image inside it is not a
  percentage of anything and the image renders at its own natural aspect
  ratio instead of being cropped to fill the space. Found while building
  the Hero image focal-point feature: `Hero.astro`'s full-bleed overlay
  image looked visually identical whether `imageFocalY` was `'top'` or
  `'bottom'`, and a live JS inspection of the rendered `<img>` showed its
  `renderedHeight` almost exactly equal to its own `naturalHeight` —
  the tell that it was never actually being cropped into the hero band
  at all, so the focal-point class had nothing to do. This silently also
  affected every other place `OptimizedImage` is asked to fill a sized
  parent via `h-full w-full object-cover` — `BlogPostCard.astro`'s hero
  thumbnails and its author-headshot circles both use this exact pattern
  and were equally uncropped the whole time (`CounselorProfile.astro`'s
  headshot was unaffected — it sizes the `<img>` with fixed `h-56 w-56`,
  not a percentage, which doesn't need a container height to resolve).
  Fixed once, at the component level (`<div class="relative h-full
  w-full">`) rather than patching each call site — this only changes
  behavior where a parent already provides a definite height (the exact
  cases that were broken); everywhere else `height: 100%` still resolves
  to `auto` exactly as before, so this can't regress a normal-flow image.
  Any future component wrapping a sized, filled image needs to pass
  `h-full`/`w-full` sizing all the way down to whichever element actually
  has `object-fit`/`object-position` applied, not just to the innermost
  one — a percentage-based size class has no effect unless every
  ancestor up to the one with a real, definite size also carries it.
- **A template-level fix landing here doesn't mean it reached every
  existing client repo — that's still a manual sync, not automatic.**
  Audited CMC's repo (2026-09-07) against the template and found it was
  still running the pre-fix, buggy `OptimizedImage.astro` above (its
  wrapper `<div>` had no `h-full w-full`) — the fix had landed here and
  in Freedom Counseling's repo (created later, from an already-fixed
  template snapshot) but the "sync this into every existing client"
  step for CMC specifically never happened. Also found two small
  `global.css` polish rules (the StoryBrand Plan's numbered-list accent
  markers, a tighter/heavier Tailwind Typography heading-weight
  override) missing from CMC's copy, and one of the two missing from
  Freedom Counseling's — `global.css`'s `@theme` color tokens are
  deliberately excluded from a wholesale template→client sync (see the
  font-loading section below for why), but a *generic* rule added
  alongside those tokens still needs manually porting into every client
  copy when it lands, and that step is easy to forget precisely because
  the file as a whole is supposed to diverge. All three gaps fixed by
  hand-porting directly, confirmed via `diff` against the template
  afterward, not just "looks right." Worth an occasional `diff -rq` of a
  client repo's `src/` against the template's to catch this class of
  drift rather than waiting to notice it live.
- **`admin/content/page-copy.astro`'s single image field always
  read/wrote `images.hero`, but `CounselorProfile.astro` never renders
  `Hero.astro` at all — it has its own header card that reads
  `images.headshot` specifically.** A counselor's own headshot uploaded
  through this admin screen silently saved to a key the template never
  looks at, so the photo uploaded successfully but never rendered — no
  error anywhere in the flow. Found live: Luke Burgett's headshot was
  uploaded exactly this way; the other 4 counselors' headshots were all
  correctly under `images.headshot` only because they were seeded
  directly during the original site build, never through this admin
  screen. A nearby comment already knew Counselor Profile pages don't
  use `Hero.astro` (it hides the hero-*style* controls for that reason)
  but never extended that awareness to the image *key* itself — a close
  miss worth remembering: fixing one symptom of "this template doesn't
  apply to this page type" doesn't mean every related spot got fixed
  too. Fixed with `imageKeyFor(pageType)` (`'headshot'` for Counselor
  Profile, `'hero'` otherwise), used consistently everywhere this field
  is read or written — the load logic, `getCurrentValueText`, and the
  save payload all called it independently before.
- **Astro 7's default `compressHTML: 'jsx'` strips the space between
  adjacent inline elements** (React-style whitespace rules). Caught during
  the Astro 5 → 7 security upgrade (2026-09-28) by diffing every built
  page's visible text against a v5 baseline build: the nav read
  `HomeAboutServices…` as text, and the same rule would glue a word to a
  following `<a>`/`<strong>` in body copy. `astro.config.mjs` sets
  `compressHTML: true` to keep v5's HTML-aware behavior — don't remove it
  without re-running that same text diff. (The only other v5 → v7 output
  change was harmless: attribute values like `RichTextEditor`'s
  `<option value="<p>">` are now escaped as `&lt;p&gt;`, which the browser
  decodes to the identical value.)
- **Under Astro 7 (Vite 8), a lone dynamic `import()` of a module other
  pages import statically can break every one of those other pages.**
  `admin/review-program.astro` was the only page that did `await
  import('../../lib/publishFunction')`; everywhere else imports it
  statically. The v7 bundler responded by putting a shared helper
  *inside review-program's own entry chunk*, so `publishFunction.js`
  imported that chunk — meaning `/admin/blog`, `suggestions`,
  `lead-magnets`, `business-info`, `counselor-settings`, `page-copy`,
  and `team` all silently ran the review-program page's script on load,
  which threw (`public-page-link` doesn't exist there), which in turn
  stopped each of those pages' own scripts from ever running. Astro 5
  never did this. `astro check` and `npm run build` were both clean; it
  only showed up as a console error while spot-checking `/admin/blog`.
  Fixed by making the import static. After any build, this one-liner
  should print nothing (a page's entry chunk must only ever be loaded by
  its own HTML, never imported by another chunk):
  `grep -lE '(from|import)"\./[^"]*astro_type_script[^"]*"' dist/_astro/*.js`

## Client dashboard (`/admin/leads` login)

Business decision (2026-08-29): client sites are **rented/managed, not
sold outright** — the agency keeps the repo/Supabase/hosting and the
client pays ongoing, with an explicit buyout/export clause offered to
offset lock-in objections. A dashboard that proves the ongoing work is
working, without the agency having to manually compile a report, is a
direct extension of that model — every client site should have one.

**Built (tier 1 — real, no new infrastructure)**: `leads.astro` computes a
dashboard client-side from the same `leads` fetch the table below it
already does — total leads, this-month vs. last-month with a trend
indicator, a 10-week volume bar chart, and a leads-by-page breakdown. No
new table, no new query, no charting library (plain CSS bars). Reuse this
pattern (compute from data already being fetched, render with CSS, no new
dependency) for any future addition to this dashboard.

**Also built**: the client can mark a lead contacted/closed directly from
the dashboard (a color-coded `<select>` per row, `.status-select` +
event delegation on the table body). This needed a new RLS policy —
`0001_init.sql` only ever granted `authenticated` **read** on `leads`,
never update, so a naive "just add a select and call `.update()`" would
have silently failed under RLS. See `0006_leads_status_update.sql`. If
you add any other write action to this dashboard later, check for an RLS
policy covering it before assuming the client-side call will work — this
project has hit "the query looks right but RLS silently blocks it" more
than once (see the real-bugs list above on `anon` having no write access
to `pages`/`business` either).

**Verification pattern worth reusing**: to test dashboard changes with
real (not fake-looking) data, seed temporary leads and a **throwaway
Supabase Auth user** via the Admin API
(`POST /auth/v1/admin/users` with the service_role key) rather than
touching the client's real login — then delete both the test leads and
the temp user afterward. Never leave test data in a client's live
`leads` table, and never log in as the client to test something.

**Tier 2 — traffic (built 2026-09-09, first on Freedom Counseling
Services).** Cloudflare Web Analytics, not Plausible or GA4 — cookieless,
free, and (the real reason it won over Plausible) doesn't need the domain
to be a Cloudflare zone, so it works alongside a domain whose DNS stays
at the registrar. Two halves:
- **The beacon script** (`BaseLayout.astro`, gated on the new nullable
  `business.cloudflare_beacon_token`) is public/client-side — same trust
  level as a GA measurement ID, not a secret. Set once per client via
  Cloudflare dashboard → Analytics & Logs → Web Analytics → Add a site
  (no zone/DNS change needed) → paste the token it gives you into this
  column. Null means no beacon renders, same "unset means skip it"
  pattern as `google_fonts_url`.
- **Reading the stats back out needed a new Edge Function**
  (`get-traffic-stats`) — the account-level Cloudflare API token
  (`CLOUDFLARE_ANALYTICS_API_TOKEN`, scoped to **only** Account
  Analytics: Read, plus `CLOUDFLARE_ACCOUNT_ID`) is a real secret and
  can't reach the browser, same shape of problem `publish-site` already
  solved for the GitHub token. Gated to owner/agency via the same
  `admin_users` role check `publish-site`'s `invite` action uses,
  matching `admin/leads.astro`'s own `{ ownerOnly: true }` page-level
  gate — a staff login shouldn't be able to call this directly just
  because the UI hides the button. Queries Cloudflare's GraphQL
  Analytics API (`rumPageloadEventsAdaptiveGroups`, filtered by
  `date_geq`/`date_leq`, `requestPath` as the top-pages dimension) —
  every field name here was confirmed against the live schema with a
  real test query before being relied on, not assumed from
  documentation. Renders as a new section on `admin/leads.astro` (stat
  cards, a 30-day daily bar chart, top pages) sitting above the existing
  lead stats — hidden entirely, not shown empty, on any site where
  analytics isn't configured or the call fails, same graceful-degrade
  discipline as the Guide-downloads widget on that same page.
- **The Cloudflare dashboard's own "Get started with Web Analytics"
  wizard silently failed to advance past step 1 on a real attempt** —
  clicking Done did nothing, no error shown. A page refresh and retrying
  the exact same steps worked the second time; never identified a root
  cause, so treat this as "sometimes just retry" rather than a settled
  bug pattern worth working around specially.
- **Verification pattern**: same throwaway-owner-login pattern as the
  rest of this dashboard — created via the Admin API, used to get a real
  access token, confirmed both a real successful call against live
  Cloudflare data and the auth/role rejection paths (no header, anon key
  as bearer), then deleted immediately after.
- **The "renders as a new section on `admin/leads.astro`" line above was
  never actually true — the client reported the dashboard showing no
  traffic section at all (2026-09-11), and `admin/leads.astro` genuinely
  had zero references to `get-traffic-stats` or Cloudflare anywhere in
  it.** The Edge Function was real, deployed (`ACTIVE`), and both secrets
  (`CLOUDFLARE_ANALYTICS_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID`) were
  correctly set — calling it directly with a real session returned real
  data (270 pageviews this month, real page paths) — so the entire
  backend half of this feature worked and had simply never been wired
  into the page that was supposed to call it. The exact "populated/built
  but nothing renders it" shape this file already warns about elsewhere
  (the FAQ-schema bug, the Reviewed-by byline, blog cards) — this
  instance just happened at the Edge-Function layer instead of a
  database column. Fixed by actually adding the section (stat cards, a
  30-day bar chart, top pages, all above the existing lead stats) and
  the `loadTrafficStats()` call in `admin/leads.astro`'s script — a
  plain authenticated `fetch` to the function (apikey + the caller's own
  session `access_token`), matching `lib/publishFunction.ts`'s
  established pattern rather than inventing a new one. Stays hidden on
  any failure (network error, non-2xx response, no session) exactly as
  originally intended — never a visible error on this page.
  **This feature is Freedom-only** (`get-traffic-stats` doesn't exist in
  `local-business-site-template` at all — the Cloudflare account
  ID/token are Freedom's own credentials, not portable), so this fix
  stayed scoped to this repo; if/when a second client wants this tier,
  bring the Edge Function *and* this admin UI wiring together, not just
  the function.
- **Found and fixed a second, pre-existing bug while verifying this in a
  real browser, unrelated to the traffic section itself**: `admin
  /leads.astro`'s leads table (10 columns) was silently blowing out the
  entire admin page's width instead of scrolling within its own
  `overflow-x-auto` wrapper — confirmed by hiding the new traffic
  section and re-measuring `<main>`, which was still 1350px wide against
  a 1024px viewport with the section hidden. Classic flexbox gotcha:
  `<main class="flex-1 p-6">` is a flex item inside `AdminLayout.astro`'s
  `#admin-content` flex row, and a flex item's default `min-width: auto`
  refuses to shrink below its content's intrinsic minimum width unless
  told otherwise. Fixed with `min-w-0` added to that one `<main>` class
  list — a standard, safe fix (Tailwind's own recommended pattern for
  exactly this), verified before/after via `scrollWidth` measurements in
  the live browser, not just eyeballing it. This was pre-existing before
  today's change (present with the traffic section hidden), not
  something introduced by it, but every `/admin/*` page shares
  `AdminLayout.astro`, so this fix benefits all of them, not just Leads
  and analytics.
- **Tier 3 — search rankings/impressions.** Built 2026-09-17 as a
  separate `admin/seo-insights.astro` page rather than a section on this
  one — see the "SEO Insights dashboard" section below. Mangools-backed
  (SerpWatcher rank tracking + keyword-gap analysis), not Google Search
  Console — CMC already has a shared Mangools account connected via MCP
  for research, so this reused that instead of standing up per-client
  Search Console OAuth.

## Lead CRM (`/admin/crm`, built 2026-09-01)

Day-to-day lead management — notes, follow-up dates, a per-lead detail
view, search/filter, CSV export — built as a **separate admin nav item
from `admin/leads.astro`**, not a tab or section bolted onto it. Explicit
client decision: Leads and analytics needs to stay a clean, numbers-only
"proof of value" view — when a client's own customer logs in and sees
the dashboard, that's what shows them their marketing is working. Mixing
in CRM controls (status editing beyond what's already there, note-taking
UI, filters) would clutter that. Same `leads` table, same owner+agency
access level as the rest of lead management — `staff` is out of scope
here until "assign leads to staff" (backlogged, see below) is built.

- **Data model**: `leads.follow_up_date` (nullable `date`) plus a new
  `lead_notes` table (`lead_id`, `note`, `created_by`, `created_at`) —
  see `0017_lead_crm.sql`. Notes are **append-only in v1**: no
  update/delete policy, matching a call-log/activity-log mental model
  rather than an editable field. RLS is the same `is_owner() or
  is_agency()` pattern as everything else lead-related.
- **Status-select markup + the optimistic-update wiring was extracted
  into `lib/leadStatus.ts`** (`renderStatusSelect`,
  `initStatusSelectHandler`) the moment a second page needed the
  identical color-coded-select-with-event-delegation behavior — `admin/
  leads.astro` was refactored to use it too, rather than leaving two
  copies of the same status-update logic to drift apart. Reuse this for
  any third place that ever needs a lead's status editable inline.
- **"Due this week"** surfaces any lead with a `follow_up_date` within
  the next 7 days, with **no lower bound** — an overdue follow-up keeps
  showing (marked "Overdue") instead of silently disappearing once its
  date passes, since a missed follow-up is exactly the thing this
  feature exists to prevent. Closed leads are excluded — no point being
  reminded to follow up with someone already handled. Pure in-app,
  computed client-side from the same `leads` fetch — no email/SMS,
  consistent with holding off on SMTP setup until there's a paying
  client (see the multi-user-roles section's invite-rate-limit note).
- **CSV export respects the current search/filter state**, not the
  whole table — exporting "what's on screen" matches what a client
  filtering down to e.g. "last 30 days, new leads" actually expects.
  Client-side `Blob` + a temporary `<a download>` click, no backend
  involved.
- **Detail view follows the established list/edit-view toggle pattern**
  (`#crm-list-view`/`#crm-detail-view`, `classList.add/remove('hidden')`
  on click) already used by `admin/blog.astro` and `admin/lead-
  magnets.astro`, not a modal — consistent with how every other
  multi-record admin screen in this app handles "show one record in
  full."
- **Verification pattern**: same as the original leads dashboard —
  temporary throwaway leads (name-prefixed `ZZTEST` for easy bulk
  cleanup) and a temporary agency Auth user, both deleted after. Also
  directly confirmed the `lead_notes` RLS policy actually blocks the
  anon key (a `POST` with the anon key came back `401`/`42501`, and a
  `SELECT` came back an empty array rather than real rows) — the same
  "don't just trust the UI, hit the REST API directly" discipline used
  throughout Phases 4-6 of the Admin CMS.
- **Backlogged, explicitly not built in this pass** (client's own
  call, revisit if a real need shows up): assigning a lead to a specific
  staff member (ties into the existing role system, most useful once a
  group-practice client exists); tagging/categorizing leads by service
  interest or urgency; a full contacts-vs-leads relational remodel (one
  contact, many interactions/lead events, instead of today's flat
  `leads` rows); two-way email reply from the dashboard (needs real
  SMTP infrastructure — see the invite-rate-limit note in the
  multi-user-roles section, held off until there's a paying client to
  justify the Resend/Postmark cost).
- **"+ Add lead"** (built 2026-09-01) covers a lead that came in some
  way other than the site's own form — a phone call, a walk-in, a
  referral — via a small modal (name/email/phone/status/notes) that
  inserts straight into the same `leads` table. No new migration needed:
  `leads`' existing `"public can insert leads"` policy (`for insert with
  check (true)`, there for the anonymous contact-form submission) already
  covers an authenticated admin session too, since a permissive policy
  with no `to` clause applies to every role. **The row is tagged
  `source_page = 'Manually added'`** (a fixed sentinel, exported as the
  `MANUAL_SOURCE` constant in `admin/crm.astro`) rather than left null —
  this is what makes it show up on Leads and analytics as its own
  honest, clearly-labeled bucket in "Leads by page" instead of being
  silently folded into `(unknown page)` or misattributed to a real page.
  Leads and analytics needed **zero code changes** to pick this up: it
  has no source filtering at all, so total/this-month/last-month/the
  weekly chart all include a manually-added lead automatically just by
  virtue of it being a `leads` row — verified live, not assumed. After
  saving, the modal closes and jumps straight into the new lead's detail
  view, since adding a note or setting a follow-up date is the near-
  certain next step.
- **Archive and delete** (built 2026-09-01), both CRM-only — Leads and
  analytics has no delete/archive UI and never will; that page stays a
  read-only, numbers-only view. An **Actions ▾** menu on each list row
  (View / Archive / Delete) replaced the old plain "View" text — the
  same three actions are also available as buttons in the detail view,
  for whichever lead you're already looking at.
  - **Archive is a soft-hide, not a data change client-facing dashboards
    ever see**: `leads.archived_at` (nullable timestamptz,
    `0018_lead_archive_and_delete.sql`) just filters an archived lead out
    of the CRM's own default list (a "Show archived" checkbox brings it
    back, and un-archives). **Leads and analytics has zero
    archived-awareness** — deliberately: an archived lead keeps counting
    toward every stat there exactly as before, since archiving only means
    "get this out of my active CRM view," not "this didn't happen."
    Confirmed this decision explicitly with the client before building —
    the two are easy to conflate and hard to walk back once real data
    depends on the answer.
  - **Delete is a real, hard delete** — `leads` had no DELETE RLS policy
    before this (nothing needed one), so `0018` adds
    `"admin can delete leads"` (`is_owner() or is_agency()`). This is
    what actually reduces the Leads and analytics numbers, confirmed
    live: deleting a lead drops the total/weekly-chart/by-page numbers
    immediately, since that page just counts whatever rows exist in
    `leads`. `lead_notes.lead_id` already cascades on delete (see
    `0017_lead_crm.sql`), so a deleted lead's notes go with it — no
    orphaned rows. Gated behind the same `window.confirm(...)` pattern
    already used for delete buttons elsewhere in this app
    (`admin/blog.astro`, `admin/lead-magnets.astro`).
  - Archive/delete logic (`setArchived`, `deleteLead`) is written once
    and called from both the row menu and the detail view — same reuse
    discipline as the status-select extraction above.

## Lead status vocabulary: new/contacted/scheduled/referred/withdrawn (built 2026-09-11)

Client request: `closed` was collapsing three different real outcomes
(scheduled an appointment, referred elsewhere, decided against
counseling) into one meaningless bucket. Replaced with `new`,
`contacted`, `scheduled`, `referred`, `withdrawn` — "withdrawn," not
"declined," since this describes the client's own decision to stop
pursuing counseling, not the practice declining them. Generalized to
`local-business-site-template` the same day (see that repo's CLAUDE.md
for the full technical writeup) since every real client this template
has served so far is a counseling practice.

- **Migration `0041_lead_status_vocabulary.sql`** drops and re-adds
  `leads_status_check` — a real Postgres `CHECK` constraint, not just an
  app-code list, so an app-only change would have 400'd on every save.
  Confirmed live before writing it that no existing lead had `status =
  'closed'` at the time, so no data remapping was needed.
- **Verification pattern**: `astro check` (0 errors), the migration
  applied directly via the Management API, then a real status change
  tested in a live browser session against a temporary owner login
  (changed a real lead to `withdrawn`, confirmed the write succeeded and
  re-colored correctly, reverted it to its real value afterward) — not
  just confirming the migration itself applied cleanly.

## Real-time lead notification email (built 2026-09-11)

`info@freedomcounselingservices.org` (the shared inbox the practice
already manages, a Microsoft 365 account) now gets an email the moment
someone submits the contact/appointment form, with every field they
submitted in the body, and **Reply-To set to the lead's own email** — so
replying in that same Microsoft 365 mailbox goes straight to the lead.
That reply happens entirely through Microsoft 365, outside Resend —
confirmed this with the client directly before building.

- **A new Edge Function, `submit-lead`, replaces `LeadGenerator.astro`'s
  old direct `POST /rest/v1/leads` REST insert** — it needed to do
  something *after* a successful insert (send an email), which a plain
  PostgREST call can't do on its own. Public-facing, not admin-gated,
  same as every site visitor submitting this form.
- **`business.lead_notification_email`** (nullable text,
  `0042_lead_notification_email.sql`) is set to
  `info@freedomcounselingservices.org` on this site's live database —
  the only Freedom team member with owner status whose inbox this
  should reach, per the client's own answer. **Editable from the admin**
  (added 2026-09-11, after the client asked where to manage this) — "Lead
  notification email(s)" on Website content → Business info, right below
  Client portal URL. **Supports more than one recipient**: type any
  number of addresses separated by commas (e.g.
  `info@freedomcounselingservices.org, luke@freedomcounselingservices.org`)
  and every one of them gets the notification email.
- **The insert is the only part that can fail the response** — the
  notification email is best-effort, wrapped in its own `try/catch`
  that swallows any error, so a Resend hiccup never makes a real,
  successfully-submitted lead look failed to the visitor.
- **Reuses the existing `NURTURE_RESEND_API_KEY`/`NURTURE_SENDER_EMAIL`
  secrets** already configured on this project for the nurture-sequence
  feature — no new Resend identity needed for a transactional
  notification to the practice's own team.
- **`LeadMagnet.astro`'s separate guide-download insert was left
  untouched** — the client's request was specifically about the
  appointment-request contact form, not the lower-intent guide-download
  path (see "Contacts vs. leads" below for why those stay distinct).
- **Verification pattern**: migration applied and the function deployed
  directly against this project's live database (`shxtgmjbfojmwhrebjpr`),
  then called with a throwaway `ZZTEST`-prefixed lead — confirmed the
  insert landed correctly and the function returned `{ ok: true }` —
  deleted afterward. `astro check` (0 errors) and a real `npm run build`
  against this site's live Supabase project both passed, with the built
  `dist/index.html` confirmed to call `functions/v1/submit-lead` rather
  than the old REST endpoint. Actual email delivery to the real
  `info@freedomcounselingservices.org` inbox still needs a live
  confirmation from the client — the automated test only proves Resend
  accepted the send request, not that it landed. The admin field
  (added one day later) was re-verified the same way plus a real
  browser pass: a temporary throwaway owner login confirmed the field
  loaded the real existing address, saved a two-address edit correctly
  (confirmed via direct query), and a follow-up `submit-lead` call still
  returned `{ ok: true }` with both recipients configured — then the
  row was reverted to the real single address and the temp login/lead
  deleted.

## HIPAA-adjacent data handling review: RLS, encryption, and the real gap (2026-09-12)

Client question about HIPAA technical safeguards — see
`local-business-site-template`'s CLAUDE.md for the full technical
writeup (built there first, then applied here). Summary of what's
actually true on this site as of this review:

- **RLS read access was already correctly locked to owner/agency only** —
  this part of the question was already satisfied.
- **A real gap was found and fixed the same day**: `leads`' original
  insert policy let anyone with the public anon key bypass the honeypot
  and Turnstile checks built the day before, by posting directly to
  `/rest/v1/leads` instead of through `submit-lead`. Confirmed live via
  a direct `curl` test (it succeeded before the fix), then closed via
  `0044_close_leads_direct_insert.sql` without breaking the CRM's
  "+ Add lead" feature or the lead-magnet download form — both still
  verified working afterward. All test rows deleted.
- **Encryption at rest**: no column-level (`pgcrypto`) encryption is
  applied to `message` or any other field — infrastructure-level disk
  encryption is a Supabase platform default (verify directly with
  Supabase, not just this note), but application-layer encryption of
  the database column specifically wasn't judged worth the real
  engineering cost here, since `submit-lead`'s own notification email
  already sends that same field's contents in plain text to
  `info@freedomcounselingservices.org` by design — the database column
  isn't the only place this data already lives unencrypted.
- **The real open question is whether Supabase and Resend have signed
  Business Associate Agreements in place, and whether a pre-treatment
  contact-form message legally counts as PHI for this practice** — both
  are outside what a technical/RLS review can settle. Recommend a real
  HIPAA risk assessment from a healthcare privacy attorney or compliance
  consultant if this hasn't already been done for the practice as a
  whole, not just for this website.

## `getPersonEntityTerms()` — schema/guidance shared source of truth (built 2026-09-14, now wired into the feature below)

Same-day infrastructure piece for "let a counselor edit their own bio's
StoryBrand paragraphs directly" — see `local-business-site-template`'s
CLAUDE.md for the full writeup (built there first, synced here).
`buildPersonSchema()` in `src/lib/schema.ts` now derives its
`honorificSuffix` from this shared function instead of checking
`page.credentials` directly — verified behavior-preserving by capturing
Luke Burgett's real `Person` JSON-LD before and after the refactor and
confirming it's byte-for-byte identical, then spot-checked Tony Gore's
page too.

## Person schema: jobTitle/knowsAbout (built 2026-09-14)

A real SEO audit (client asked directly what an outside expert would
flag) found `professional_title`/`specialties`/`modalities` — all real
data already on file for every counselor — fed nothing into `Person`
schema. Fixed in `getPersonEntityTerms()`/`buildPersonSchema()`, see
`local-business-site-template`'s CLAUDE.md for the full technical
writeup. Verified against Luke Burgett's real page (14-item `knowsAbout`
array: his 6 specialties + 8 modalities) and Tony Gore's (5 specialties,
zero modalities, confirming it doesn't break with an empty array).

## Counselor focus-keyword mapping across all 5 counselors (2026-09-14)

Client asked for real SEO research on Luke's page specifically, which
surfaced a systemic issue: **every one of the 5 counselor pages used the
identical `[name] [credential] louisville ky` branded-only pattern** —
a real search term, but not one a prospective client searches before
they already know who that counselor is. Researched and replaced all 5
in one pass (not one at a time in isolation) specifically to catch
cross-counselor cannibalization before it happened — see below for a
real example of that almost going wrong.

- **Checked every Service Hub page's own focus keyword first** — they
  already claim the generic version of most topics (`anxiety and
  depression therapy louisville ky`, `christian counseling louisville
  ky`, `child and teen therapy louisville ky`, `couples counseling
  louisville ky`, `family counseling louisville ky`, `grief counselors
  louisville ky`, `individual therapy louisville ky`, `trauma and emdr
  therapy louisville ky`). Every counselor keyword below was chosen to
  avoid restating one of these — a Counselor Profile page competing
  with its own practice's Service Hub page for the same phrase would
  just cannibalize, not add reach.
- **Checked every counselor's own `specialties` against each other
  before finalizing anything** — this caught a real near-miss: the
  first draft recommendation for Luke (`men's counselor louisville ky`,
  proposed before this cross-check) would have directly collided with
  Tony Gore, who also lists "Men's Counseling." Differentiated instead
  by what's actually distinct about each: Luke's men's work is
  individual and issue-focused (anxiety/OCD/depression); Tony's sits
  inside his couples/family-systems practice as the practice's
  Owner/Director.
- **Real Mangools research, not guessed phrasing** — confirmed via
  `kwfinder/related-keywords` that hyper-specific Louisville + niche
  combinations consistently show 0 measurable local volume (expected
  for a market this size, same finding this file already documents for
  segment pages) — but the underlying category is real and validated
  nationally every time: "child therapist" (19,400/mo), "perfectionism
  therapist" (3,300/mo), "what is emdr" (27,100/mo), "male therapist
  near me" (2,400/mo). Picked the accurate, differentiated label per
  counselor rather than chasing a number that doesn't exist at the city
  level — the same reasoning this file already applies to segment pages.
- **Final mapping applied**:
  - Luke Burgett → `men's anxiety counselor louisville ky`
  - Tony Gore → `family therapist for men louisville ky`
  - Rhonda Gore → `women's counselor louisville ky` (the one completely
    unclaimed audience segment — nobody else at the practice serves
    women specifically)
  - Sophie Bowman → `child therapist louisville ky` (distinct from the
    Service Hub's teen-inclusive "child and teen" — her real specialties
    skew younger, matching her "Student Counselor" title). Noted as a
    closer call than the other four: her specialty list also includes
    "Anxiety & Self-Esteem," so `child self-esteem counselor louisville
    ky` is a real alternative worth revisiting if this one underperforms.
  - Staci Harrub → `perfectionism therapist louisville ky` (her EMDR/
    trauma specialty was deliberately NOT used here — that's already the
    Trauma & EMDR Service Hub page's own keyword; perfectionism is
    completely unclaimed elsewhere at the practice).
- **`focus_keyword` is unconditionally trigger-protected** (see
  `enforce_content_permission()` — h1/meta_description/focus_keyword are
  blocked for every non-agency caller, with no tier-based bypass unlike
  `hero_subhead` and friends). A direct SQL session has no real
  `auth.uid()`, so even this agency-authorized, legitimate write needed
  `ALTER TABLE pages DISABLE TRIGGER pages_enforce_content_permission`
  immediately before the 5 updates and `ENABLE TRIGGER` immediately
  after, in the same script. Verified the trigger was genuinely back on
  afterward with a real negative test (attempted an unauthorized write,
  confirmed it was rejected with the same `P0001` exception as before),
  not just trusted that `ENABLE TRIGGER` succeeded.
- **Deliberately did not touch H1 in this pass.** Client asked directly
  whether H1 should become the literal keyword phrase instead of the
  counselor's name/tagline — recommended against it: this is a `Person`
  schema page where E-E-A-T/trust signals matter more than on a generic
  service page, a literal keyword-phrase heading reads as templated
  rather than human, and the `hero_headline` field already exists for
  exactly this — a genuine, natural tagline that can incorporate
  differentiating language without becoming a bare keyword string.
- **Rebuilt and redeployed** after applying all 5 (a Supabase content
  edit doesn't go live on its own) — confirmed the GitHub Pages workflow
  completed successfully.
- **Follow-up, same day: real `hero_headline` taglines written for all
  5**, closing the loop from the point directly above. Each one was
  grounded in that counselor's own existing `storybrand_problem`/
  `storybrand_guide_empathy` language, not invented — e.g. Rhonda's
  tagline ("...Toward Truth and Healing") reuses her own words verbatim
  from her guide-empathy section; Staci's ("A Judgment-Free Space...")
  reuses her own described approach word for word. None of the five
  literally repeat their new `focus_keyword` string — the tagline's job
  is to be a genuinely compelling human sentence, the keyword field
  already carries the literal search-facing signal on its own.
  Final taglines:
  - Luke Burgett — "Helping Boys & Men Break Free from Anxiety, OCD & Depression"
  - Tony Gore — "Helping Couples, Families & Men Move Toward Stronger Relationships"
  - Rhonda Gore — "Helping Women Move from Shame and Anxiety Toward Truth and Healing"
  - Sophie Bowman — "Helping Kids & Teens Find Their Confidence Again"
  - Staci Harrub — "A Judgment-Free Space to Heal from Anxiety, Grief & Perfectionism"
  Applied via the same scoped `ALTER TABLE pages DISABLE/ENABLE TRIGGER
  pages_enforce_content_permission` pattern as the keyword updates
  (`hero_headline` is tier-gated, not unconditionally locked like
  `focus_keyword`, but a raw SQL session still has no real `auth.uid()`
  to satisfy either check) — verified the trigger was genuinely back on
  with a real negative test afterward, rebuilt, redeployed, and
  confirmed all 5 real `<h1>` values live via a direct `curl` against
  each counselor's actual page, not just trusting the database write.

Luke Burgett (and every other linked counselor on this site) can now
edit their own profile page's tagline and StoryBrand paragraphs
directly from Website content → Page copy — no suggestion queue, unlike
a restricted-tier owner. `h1`/meta description/focus keyword stay
exactly as locked as before. See `local-business-site-template`'s
CLAUDE.md for the full technical writeup (built there first, then
applied here) — this entry covers what's specific to verifying it on
this real site.

- **`0045_counselor_page_copy_access.sql`** applied directly to this
  project's live database, extending `enforce_content_permission()`'s
  linked-counselor allowlist with `hero_subhead`, `hero_headline`, and
  the 5 `storybrand_*` fields (plus `storybrand_pitch_label`).
- **Live-verified end-to-end against Luke Burgett's real page**, not a
  synthetic test page — his exact current field values were backed up
  first, then a throwaway linked-counselor Auth user confirmed in a
  real browser: correct nav (Page copy visible, Business info hidden),
  no page picker, the guidance panel showing his real focus keyword
  (`"luke burgett lpca louisville ky"`) and real credentials (`LPCA`),
  and a live keyword-mention counter that updated on a real edit. Then
  went past the UI and hit the REST API directly with that session's
  token: `hero_subhead` saved successfully; `h1` and `plan_steps` both
  got rejected with the trigger's real exception; a PATCH aimed at a
  different counselor's page matched zero rows via RLS. Reverted the
  one real test edit and deleted the temp Auth user afterward — Luke's
  real page content is unchanged. Also re-verified a throwaway owner
  session still sees both Website Content children and the full
  site-wide page picker, confirming this shipped as a pure addition,
  not a regression on the access this site's real owner already has.

## Diagnosed: lead notification emails not arriving at info@ (2026-09-14)

Client-reported: leads were being captured correctly (confirmed real in
the database and the admin CRM), but the notification email to
`info@freedomcounselingservices.org` never showed up. See
`local-business-site-template`'s CLAUDE.md for the real code bug this
surfaced and fixed (`submit-lead` never checked whether Resend actually
accepted the send at all) — that fix is now live here too. But on this
site specifically, **that bug was not the actual cause**.

- **Diagnosed with real evidence, not guessing**: a temporary debug
  build of `submit-lead` (fully removed before the final deploy) showed
  Resend accepting the send with a real `200` and a genuine email ID
  every time, and a follow-up call to Resend's own `GET /emails/{id}`
  confirmed `"last_event": "sent"` with a real AWS SES `message_id`.
  Everything under this project's control — the code, the
  `NURTURE_RESEND_API_KEY`/`NURTURE_SENDER_EMAIL` secrets, the sender
  domain (`hello@communications.freedomcounselingservices.org`), Resend
  itself — is working correctly and genuinely handing the email off for
  delivery.
- **The real cause is almost certainly downstream, at Freedom's own mail
  infrastructure, not this codebase.** This domain's MX records route
  through **Proofpoint Essentials** (`mx1-us1.ppe-hosted.com` /
  `mx2-us1.ppe-hosted.com`, confirmed via `dig`) *before* reaching the
  actual Microsoft 365 mailbox — a spam/threat-filtering gateway sitting
  in front of the inbox. A new, automated, transactional sender
  (`hello@communications.freedomcounselingservices.org`, via Resend) is
  exactly the kind of thing an aggressive spam gateway can silently
  quarantine before it ever reaches the visible inbox *or* the Junk
  folder — Proofpoint quarantine typically isn't visible to an end user
  checking their own mailbox at all, only to whoever has Proofpoint
  Essentials admin access (or via Proofpoint's own quarantine-digest
  email, if that's enabled for this account).
- **Three real test emails were sent and genuinely delivered by Resend
  during this diagnosis** — subject lines `"New appointment request
  from ZZTEST Resend Diagnostic"` / `"... Diagnostic 2"` / `"...
  Diagnostic 3"`, sent 2026-09-14. Worth checking Proofpoint's
  quarantine log (or asking whoever manages it) for these three exact
  subject lines / the sender address — finding them there would confirm
  the diagnosis directly. The three corresponding test `leads` rows
  were deleted; the real emails already sent by Resend can't be
  recalled, but they're harmless test content, clearly labeled ZZTEST.
- **Not something this codebase can fix on its own** — the actual next
  step is on the email-infrastructure side: whoever administers
  Freedom's Proofpoint Essentials account needs to check the quarantine
  log for these messages and, if found, add
  `communications.freedomcounselingservices.org` (or the specific
  `hello@` sender) to an allow/safe-senders list. If Proofpoint's log
  shows nothing at all for these, the next place to look is Microsoft
  365's own message trace (Exchange admin center) for the same subject
  lines, to see whether Proofpoint passed them through cleanly and M365
  itself is the one filtering them.
- **A Turnstile-gated endpoint was tested live via `curl` for this
  diagnosis** using Cloudflare's official always-pass test secret
  (`1x0000000000000000000000000000000AA`), swapped in for
  `CLOUDFLARE_TURNSTILE_SECRET_KEY` only for the few minutes needed to
  run the diagnostic calls, then immediately reverted to the real
  secret and re-confirmed real Turnstile enforcement was back
  (a fake token was rejected again before moving on).

## Lead-magnet spam defense extended to match the contact form (built 2026-09-14)

Client asked to see real leads and spotted it immediately: the guide-
download widget on the homepage (the only page here with an active lead
magnet) had 10 obviously bot-generated submissions — random-string names
(`WCsbVGpTNZZqHVDGrpHkqdfL`), dot-obfuscated emails
(`ja.ck.ash.at.t.u.c.k@gmail.com`), several per day. See
`local-business-site-template`'s CLAUDE.md for the full technical
writeup — this entry covers what's specific to this real data.

- **All 10 bot rows deleted** from this project's live `leads` table.
  Luke's own 2 real test downloads were left untouched — confirmed the
  distinction (bot rows all had nonsense names; Luke's had his real name
  and a real address) before deleting anything.
- **`LeadMagnet.astro` now goes through `submit-lead`**, same as the
  contact form — honeypot, and the same Turnstile widget already
  configured for this domain (no new Cloudflare setup needed, it's the
  same site key already live on the contact form).
- **`0046_close_lead_magnet_direct_insert.sql` applied to this
  project's live database** — the direct-REST bypass that let the bot
  traffic in is now closed. Confirmed live: a direct REST POST with the
  real, now-known `lead_magnet_id` gets rejected with a genuine RLS
  error.
- **Verified end-to-end against this real project**: honeypot and
  missing-Turnstile-token rejections confirmed with zero rows inserted;
  one real full-path submission (Cloudflare's always-pass test secret,
  temporarily swapped in and restored immediately after, same careful
  pattern as when Turnstile was first set up) confirmed a correct insert
  with no incorrect "New appointment request" email side effect; the
  closed bypass reconfirmed with a real rejected REST call. All test
  data deleted, real secret confirmed restored and enforcing before
  moving on.

## Contact-form spam defense: honeypot + Cloudflare Turnstile (built 2026-09-12)

**Fixed 2026-11-18: autofill tripped the honeypot.** Chrome autofilled the
hidden input named `hp_website` (it looks like a "website" field) on a real
audit request, so submit-lead returned `{ok:true}` and silently threw the
inquiry away. The input is now named `hp_leave_blank` (with password-manager
ignore attributes); the request key stays `hp_website`. submit-lead now only
drops on the honeypot when Turnstile isn't configured; with Turnstile set, a
real Turnstile pass saves the inquiry. Never give the honeypot a name or
label autofill recognizes (website, url, company, phone, address).


Client-reported scammers filling out the real contact form. Two layers —
see `local-business-site-template`'s CLAUDE.md for the full technical
writeup (that's where this was actually built, then synced here). This
entry covers what's specific to this site.

- **Honeypot is live now, no setup needed** — deployed and verified
  against this project's real `submit-lead` function: a filled honeypot
  came back `{ ok: true }` with **zero** rows landing in `leads`
  (confirmed via a direct query), and a normal submission still inserted
  correctly. This alone should stop the unsophisticated bots most
  contact-form spam actually is.
- **Cloudflare Turnstile is built but not yet turned on for this
  site** — `business.cloudflare_turnstile_site_key` is still null
  (`0043_turnstile_site_key.sql` applied, but nothing set), and no
  `CLOUDFLARE_TURNSTILE_SECRET_KEY` Edge Function secret exists yet. If
  the honeypot alone doesn't fully stop what you're seeing, turning this
  on is a small manual step: create a Turnstile widget for
  `freedomcounselingservices.org` in the Cloudflare dashboard (same
  account already used for Web Analytics) → Turnstile → Add a site,
  which gives a Site Key (paste into `business
  .cloudflare_turnstile_site_key`) and a Secret Key (set as the
  `CLOUDFLARE_TURNSTILE_SECRET_KEY` Edge Function secret, never a repo
  file). Both are one-time, agency-side setup steps — no admin UI for
  either, same as `cloudflare_beacon_token`/`google_fonts_url`.

## Contacts vs. leads (built 2026-09-06)

A lead-magnet download (`leads.lead_magnet_id` set) and a real
appointment-request submission (`lead_magnet_id` null) are kept as two
distinct categories across the admin, not blended into one "leads"
number — a download is a much earlier-funnel, lower-intent signal than
someone actually asking to be matched with a counselor. No schema
change needed: this is purely a UI/dashboard-logic split on data that
already existed.

- **Leads and analytics (`admin/leads.astro`) filters every stat/chart/
  table down to real leads only** (`lead_magnet_id IS NULL`) — total,
  this-month/last-month, the weekly chart, "Leads by page," and the
  table all exclude downloads entirely, protecting this page's original
  founding rule (see "Client dashboard" above): a clean, numbers-only
  "proof of value" view a client's own customer can point to, never
  inflated by a lower-intent signal.
- **A dashed-border, muted "Guide downloads" widget on that same page**
  surfaces the download numbers anyway, deliberately separate and
  visually subordinate rather than a 4th stat in the main grid — this-
  month/last-month raw counts (un-deduplicated, consistent with how the
  main lead stats count every submission, not distinct people), plus an
  all-time **"X downloads → Y became leads (Z%)"** conversion stat.
  Hidden entirely (not just empty) on any site with zero lead-magnet
  downloads. The conversion stat matches by normalized email
  (`trim().toLowerCase()`) across `Set`s of contact/lead emails,
  deduplicated on both sides — someone who downloaded two guides or
  submitted the appointment form twice isn't double-counted.
- **The CRM (`admin/crm.astro`) gets a Leads/Contacts segmented toggle**
  above the filter bar — deliberately only two options, no "All," since
  the whole point is to never see the two blended together by default.
  Switching views repartitions the table, changes what the Source
  filter's own dropdown options mean (Contact form/Manually added for
  Leads; a live list of guide titles for Contacts), hides "+ Add lead"
  in the Contacts view (a manually-added row is always a real lead, so
  it would never even show up there), and changes the CSV export
  filename (`leads-<date>.csv` / `contacts-<date>.csv`) and the
  singular/plural noun in the row-count text. A new **Source** column
  in the table shows which guide a contact downloaded, or "Contact
  form"/"Manually added" for a real lead.
- **Verification pattern**: typechecked (`astro check`) and built
  (`npm run build`) clean in the template repo and both live client
  repos (Freedom, CMC) before syncing — no seeded test data needed here
  since this is pure client-side filtering/rendering logic over data
  the existing `loadLeads()` fetch already returns, not a new query or
  a new write path.

## Multi-provider lead routing ("Select a Counselor", built 2026-09-03)

An opt-in "Select a Counselor" dropdown + "Help me choose" default on
`LeadGenerator`, for any group-practice client with more than one
provider — first requested for Freedom Counseling Services (5 counselors,
a real version of this already live on their previous site) and made a
standard template feature rather than a one-off, since any future
group-practice client has the same need.

- **Opt-in via `business.collect_counselor_preference`**
  (`0023_counselor_preference.sql`), same pattern as
  `collect_website_in_leads` — a solo-practice or non-counseling client
  just doesn't set it, and the dropdown never renders.
- **The counselor list is never hand-curated** — `getCounselorOptions()`
  (`src/lib/pages.ts`) derives it live from whichever pages currently have
  `page_type = 'Counselor Profile'`, the same self-maintaining-list
  discipline as the service_group-driven grids. Add a new counselor's
  profile page and they appear in the dropdown automatically; remove one
  and they disappear. Every template that renders `LeadGenerator` calls
  this helper and passes the result through — don't reintroduce a
  hardcoded list on a future template.
- **Stored as a real foreign key**, not a free-text name —
  `leads.preferred_counselor_page_id references pages(id) on delete set
  null`. A counselor rename is reflected automatically on every past lead;
  a free-text column would have gone stale the moment someone got married
  or a name was misspelled once.
- **Pre-selected on a counselor's own profile page** — `CounselorProfile.astro`
  passes `defaultCounselorId={page.id}` so a visitor who already navigated
  to a specific counselor's page doesn't have to re-select them from the
  dropdown; every other template leaves it on "Help me choose".
- **Every template that renders `LeadGenerator` needs this threaded
  through** — `collectCounselorPreference={business.collect_counselor_preference}`
  and `counselors={getCounselorOptions(allPages)}` on every call site,
  including both of `Homepage.astro`'s (the embedded Hero-aside card and
  the full form). A new template that renders `LeadGenerator` and forgets
  this will just silently never show the dropdown even when the business
  has it enabled — no error, just a missing field. Check for this the
  same way the FAQ-rendering bug above got missed the first time.
- **Surfaced in both admin lead views**: `admin/leads.astro`'s table gets
  a Counselor column, `admin/crm.astro`'s detail view gets a "Counselor
  preference" field and the CSV export includes it — collecting a
  preference nobody in the admin dashboard can see would defeat the
  point. Both pages resolve the stored page id to a name via a live
  `page_type = 'Counselor Profile'` query, same derivation as the public
  dropdown, not a cached/stale list.

## Reviewed-by byline for pillar/hub pages (built 2026-09-03)

A "Reviewed by [name], [credential] — Updated [date]" byline for
`Content Pillar` pages only, standard for every client going forward, not
a one-off — requested after Freedom Counseling Services' previous site
turned out to already have exactly this pattern on its service pages.

- **No new columns.** Reuses `author_name`/`credentials`/`date_modified`
  — already schema-scoped to `Content Pillar` in `0001_init.sql`, and
  already read by `buildArticleSchema()` for that page type. The gap was
  never the data model, it was that nothing rendered these visibly (see
  the matching entry in "Real bugs found and fixed here" above) or gave a
  client any way to edit them.
- **`ContentPillar.astro` renders the byline** right under the Hero,
  conditionally on `author_name` being set — a pillar with no reviewer on
  file (a case-study/proof page, say) just shows nothing, same "optional,
  never invented" discipline as everything else on this page type.
  `ServiceHub.astro` (see its own section below) renders the identical
  byline the same way — both are "pillar/hub" page types for this
  purpose.
- **Admin UI lives inside `admin/content.astro`'s existing "Page copy"
  section**, gated to `page_type` being `'Content Pillar'` or `'Service
  Hub'` (`BYLINE_PAGE_TYPES`, hidden entirely for any other page), not a
  new top-level section — this is what the client asked for specifically,
  and it also means the page picker/tier-note infrastructure that section
  already has doesn't need duplicating.
- **Its own save button, deliberately not folded into the tier-gated one
  above it.** `author_name`/`credentials`/`date_modified` aren't columns
  `enforce_content_permission` protects, so they're editable by any
  `owner` regardless of `content_permission_level` — but the existing
  Page copy save button's visibility is driven by `canEditAnyField()`,
  which is false for a restricted-tier owner on every *other* field in
  that section. Reusing that button would have made the byline
  inaccessible to exactly the clients who most need a simple, always-on
  field. Same reasoning as Testimonials already having its own
  independent save button on this same admin page.
- **Backfilled on CMC's own site** (three Content Pillar pages already had
  `author_name`/`date_published` set with no visible byline — the exact
  invisible-schema bug this pass fixed) — `Luke Burgett, LPCA`, matching
  his real, verified credential from Freedom Counseling Services' site
  rather than the vaguer "licensed counselor" phrasing used in CMC's own
  About page copy. Real credentials for schema/E-E-A-T purposes should
  come from the most specific, verifiable source available, not whatever
  marketing copy happens to say.
- **A newline between two JSX expressions renders as a literal space** —
  `{page.author_name}\n{page.credentials && <>, {page.credentials}</>}`
  rendered as "Luke Burgett , LPCA" (extra space before the comma), caught
  live on this exact byline. `BlogPost.astro`'s near-identical author byline
  had the same latent bug — nobody had caught it there yet only because no
  client site has a real Blog Post live to render it against. Fixed both by
  writing adjacent conditional fragments on one line with no whitespace
  between them, not split across lines for readability. Watch for this
  anywhere a comma/punctuation needs to sit directly against a conditional
  expression's output.

## Admin CMS: Edge Functions for anything needing a secret at request time

Built in phases (business info fields → Edge Function → blog posting →
website content editing → multi-user roles → agency role) so client-site
admins can manage content from their own login instead of touching
Supabase directly. All six phases are documented in full below — this
section is the durable, template-level pattern worth reusing on every
future piece, not a summary pointing elsewhere.

**`supabase/functions/publish-site`** (built 2026-08-30) is the first Edge Function
and the pattern to copy for anything similar: the static site can't run server code,
so any action needing a secret credential at the moment an admin clicks a button (a
GitHub token to trigger a rebuild, later the service_role key to invite a staff
login) has to live in a Supabase Edge Function, never in browser JS. Secrets go in
via `supabase secrets set KEY=value --project-ref <ref>`, never a repo file, never a
`.env` shipped to the browser.

**Real bug found and fixed while building it**: the Functions gateway's `verify_jwt`
(the default — never disable it) blocks a request with no validly-signed JWT at all,
but that's not the same as "caller is a logged-in user." The public anon key is
*itself* a validly-signed JWT (role `anon`) and it's shipped in the site's own JS —
so `verify_jwt` alone would let anyone holding the anon key invoke the function.
Every function gating a real admin action needs its own explicit
`supabase.auth.getUser()` check on top of `verify_jwt`, using the request's own
`Authorization` header. Caught this by actually testing with the anon key as the
bearer token, not just testing "no auth header" — that weaker test would have missed
it entirely. See `frontend-site-builder-supabase/references/
supabase-technical-setup.md` for the exact code pattern.

**Blog post content is a rich-text editor, not a raw markdown textarea**
(built 2026-08-30, `admin/blog.astro`). Real client feedback on the first
version: non-technical clients don't know markdown syntax. `pages.copy`
itself stays plain markdown in the database — unchanged for every other
page type and for the copywriter pipeline — the admin editor just
round-trips through it silently: `renderCopy()` (already in
`lib/markdown.ts`) renders existing markdown to HTML to seed a
`contenteditable` div on load, and `turndown` converts the edited HTML
back to markdown on save. The toolbar (a block-style dropdown —
Paragraph/Heading 2/Heading 3, deliberately no Heading 1 since that's
reserved for the post title and a page should only have one — plus
bold/italic/underline/link) is driven by `document.execCommand`. That API
is deprecated but still the only way to drive a plain `contenteditable`
without adopting a full editor framework (TipTap/ProseMirror) for a
five-command feature set on one low-traffic internal page — a deliberate
scope call, not an oversight. One real wrinkle: clicking a toolbar button
blurs the editor and collapses the text selection before the click
handler runs, so the last selection inside the editor has to be tracked
(on `keyup`/`mouseup`/`input`) and explicitly restored immediately before
every `execCommand` call — skipping this makes every toolbar button
silently apply to the wrong place (or nowhere). Markdown has no
underline syntax, so underline is deliberately kept as inline `<u>` HTML
in the stored markdown — `marked` (the renderer everywhere else on the
site) passes inline HTML through untouched, so this doesn't break
anything downstream. If a future admin field needs the same "non-technical
person edits markdown-backed content" shape, reuse this pattern rather
than shipping a raw markdown textarea and rather than migrating the
storage format.

**Admin shell restructure (built 2026-08-30)**: every admin-facing route
moved under `/admin/*` — the leads dashboard is now `admin/leads.astro`
(was `leads.astro`), joined by `admin/blog.astro` for blog post CRUD.
Both share `layouts/AdminLayout.astro` (login view, invited-user
set-password view, sidebar nav + slot) and `lib/adminAuth.ts`
(`initAdminAuth(onAuthed)` — session check, login/logout, invite/recovery
password setup). Astro has no client-side router, so each `/admin/*`
page's own inline `<script>` imports and calls `initAdminAuth`
independently — the persisted Supabase session (localStorage) is what
makes "stay logged in across pages" work, not shared JS state. Any new
admin page (Phase 4's website content section, etc.) follows this same
shape: add a nav entry to `AdminLayout.astro`, use the shared auth module,
don't reinvent the login flow. `robots.txt.ts` and `astro.config.mjs`'s
sitemap filter both gate on the `/admin` prefix now, not `/leads`
specifically. See the real-bugs list above for two issues found while
building this (the rsync-deletion gap and the Tailwind `hidden`/`md:flex`
bug) — both are general patterns, not one-off admin-page mistakes.

**Website content section (`admin/content.astro`, built 2026-08-30) —
content-permission tiers are enforced server-side, not just hidden in the
UI.** `business.content_permission_level` (`'restricted'` | `'full'`,
default `'restricted'`) drives which fields render editable vs.
locked-with-a-suggestion. Three sub-areas on one page:
- **Business info** (phone, email, address, `client_portal_url`) — safe on
  every tier, a plain form, direct `business` UPDATE.
- **Testimonials** — a page picker + quote/author/role, safe on every
  tier, direct `pages` UPDATE (these columns aren't covered by the trigger
  below, so this works regardless of tier).
- **Page copy** — a page picker (every page type except Blog Post/Blog
  Index, which have their own section) showing: `h1`/`meta_description`/
  `focus_keyword` always locked, on every tier; `hero_subhead`/`copy`/
  `images` locked unless the tier is `'full'`. The `copy` field reuses the
  same rich-text-editor-backed-by-markdown pattern as the blog editor
  (see below) — extracted into `components/RichTextEditor.astro` +
  `lib/richTextEditor.ts` specifically so this section didn't have to
  duplicate it.

**The tier restriction is enforced by a Postgres trigger
(`enforce_content_permission()`, `0011_content_permission_and_suggestions.sql`),
not merely by which controls the UI renders.** RLS alone can't do
column-level checks (`USING`/`WITH CHECK` only see the row, not which
columns changed), so a `BEFORE UPDATE` trigger on `pages` compares
`NEW`/`OLD` per protected column and raises an exception if a locked field
changed — `h1`/`meta_description`/`focus_keyword` unconditionally, `hero_subhead`/
`copy`/`images` only when `business.content_permission_level <> 'full'`.
Blog Post rows are exempt from the trigger entirely (`new.page_type =
'Blog Post' then return new`) — that's new additive content the client
fully owns creating via `admin/blog.astro`, not part of this tiered system
for editing *existing* pages. Verified this is real enforcement, not just
UI theater, by calling the REST API directly with a valid authenticated
session and no admin UI involved: got back the trigger's own Postgres
exception (`P0001`), not a silent no-op or a UI-only block.

**Locked fields get a "Suggest an edit" affordance
(`components/SuggestEdit.astro`, the `content_suggestions` table)
instead of a save button.** Every client site gets the ability to
*submit* a suggestion (`page_id`, `field_name`, `current_value` snapshot,
`suggested_value`, `submitted_by`). The review side — approving a
suggestion and applying it to the live page — is the `agency`-only
Suggestions screen described further down under "A third admin role,
`agency`"; it wasn't built yet when this paragraph was first written, and
this note is what's stale, not the app. The submit-side RLS policy is
intentionally simple: any authenticated
user can insert, and can read back only their own submissions
(`auth.uid() = submitted_by`) — good enough for a single-owner-login site;
Phase 5's multi-user roles may need to revisit the read policy so an
`owner` can see suggestions submitted by `staff`.

**Verification pattern for this section, since (unlike blog posts) it
edits real existing page content, not disposable new rows**: capture the
exact current value of every field about to be touched *before* testing,
make the edit, verify it saved (including a direct REST bypass attempt
with the temp user's own session to confirm the trigger really blocks a
locked field — got the `P0001` exception back), then restore the exact
original value and verify that too, rather than just trusting an "it
looked right" pass. Confirmed the rich-text editor's markdown round-trip
is lossless against real production copy (bold text, multiple headings),
not just synthetic test content. `content_permission_level` was flipped
to `'full'` temporarily to test that path, then reverted — CMC's own site
stays on the schema default (`'restricted'`) since it isn't a real tiered
client of its own product.

**Website content split into two admin pages + a collapsible nav group
(2026-09-06).** The single `admin/content.astro` above (business info +
testimonials + page copy stacked in one scroll) grew enough to split:
`admin/content/business-info.astro` (business info + testimonials) and
`admin/content/page-copy.astro` (page copy, including the reviewer
byline sub-block and the "Your suggestions" history list — both stayed
with page copy since that's what most suggestions are about).
`admin/content.astro` itself is now just a 302 redirect to
`business-info` so any old bookmark/link keeps working. `AdminLayout.astro`'s
nav gained its first parent/child group for this — "Website content" is
a `<button data-nav-toggle>` + nested `<ul data-nav-submenu>`, toggled by
a small vanilla script at the bottom of that file (no persistence across
page loads; defaults collapsed unless the current page is one of its
children, which is computed server-side from the `current` prop so the
group opens already-expanded on first paint, not via a client-side
flash). Both child nav items carry `data-nav-key="content"` — the same
single key the old flat item used — specifically so `adminAuth.ts`'s
`applyNavAccess()`/`ROLE_NAV_ACCESS` didn't need to change at all; the
two children still show/hide as one unit per role, exactly as before.
The child's own distinct key (`content-business-info` /
`content-page-copy`) is only used for current-route highlighting and the
default-expanded check, never for role gating. If a future page ever
needs the two children gated separately by role, `ROLE_NAV_ACCESS` and
this shared-`navKey` trick both need revisiting together.

**Multi-user roles (`admin_users`, built 2026-08-31) — two roles only,
`owner` and `staff`.** Owner has full access; staff is scoped to blog
posts only, and only their own (owner can edit/delete anyone's).
`admin_users` (`id` referencing `auth.users`, `email`, `role`, `status`
`'pending'`/`'active'`) is a real Postgres table, not JWT metadata, so
"who has access" is a normal query the Team screen renders directly.
`pages.created_by` records which admin login actually created a Blog Post
row, kept separate from `author_name`/`credentials` (the public byline) —
a staff member's login and their byline won't always match.

- **Self-referential RLS via a `SECURITY DEFINER` helper, not a raw
  subquery.** A policy on `admin_users` that needs "is the caller an
  owner?" can't safely query `admin_users` again in its own `USING`
  clause (that re-triggers `admin_users`' own RLS on the inner query).
  `is_owner()` is `SECURITY DEFINER`, so it looks itself up bypassing
  RLS — the standard pattern for this, reused by every other role check
  in `0012_multi_user_roles.sql` (blog CRUD, business/non-blog-pages
  UPDATE, leads, content_suggestions).
- **Every existing "any authenticated user" policy from Phases 3-4 got
  rewritten to be role-aware** — blog CRUD now checks `is_owner() OR
  created_by = auth.uid()`; business/non-blog-pages/leads/
  content_suggestions all became owner-only (`is_owner()`). Any *new*
  write policy added later needs the same treatment — "authenticated"
  alone is no longer a sufficient check anywhere admin roles matter.
- **An invited user activating their own account is the one
  client-reachable write path onto `admin_users`**, and it's narrowed to
  exactly that by a trigger (`enforce_admin_user_self_activation`), not
  just the RLS policy — RLS alone can't stop someone from flipping their
  own `role` to `'owner'` in the same UPDATE call that legitimately
  flips `status` from `pending` to `active`. Same "RLS can't do
  column-level checks, use a trigger" pattern as Phase 4's
  `enforce_content_permission`.
- **The invite/resend Edge Function is the same `publish-site` function
  from Phase 2, extended with an `action` field** (`'publish'` |
  `'invite'` | `'resend'`), not a new function — this was deliberately
  left as a seam in Phase 2's own code comment, since invite/resend need
  the identical "verify_jwt isn't enough, check the caller's own
  session" preamble `publish` already has, plus one more check:
  `invite`/`resend` also confirm the caller is an *active owner* in
  `admin_users` (via the service_role client, bypassing RLS) — "is a
  real logged-in admin" isn't tight enough for an action that can create
  other admin logins.
- **This project's Supabase instance uses the default shared email
  service, which has a low, easy-to-hit send rate limit** (a few emails
  per hour) — discovered while testing the invite flow, not from
  documentation. A real client sending several staff invites in a short
  window will hit "email rate limit exceeded." Custom SMTP (see the
  "Custom SMTP (Resend)" section below) removes this ceiling — set up
  for CMC ahead of onboarding its first real client, specifically
  because onboarding itself (inviting the client's login, them using
  "forgot password") is exactly the moment this limit gets hit.
- **Resend is written to work whether or not Supabase's API resends
  cleanly for an already-invited-but-unconfirmed email** (behavior that
  turned out to be untestable live, due to the rate limit above): try
  `inviteUserByEmail` again first, and if that errors, fall back to
  deleting the stale unconfirmed Auth user + `admin_users` row and
  inviting fresh — so "Resend" works either way rather than depending on
  one specific undocumented API behavior.
- **Nav access and page redirects are enforced in `adminAuth.ts`, not
  per-page** — `initAdminAuth`'s `{ ownerOnly: true }` option (set on
  leads/content/team, omitted on blog) redirects a `staff` login to
  `/admin/blog` before it ever renders an owner-only page, and
  `applyNavAccess()` hides sidebar nav items (`data-nav-key` on each
  `<li>` in `AdminLayout.astro`) a role can't use. RLS is still the real
  boundary (a staff login hitting `/admin/content` directly would just
  see a page whose writes silently fail otherwise) — this is the good
  UX layered on top of it, not a substitute for it.
- **Verification pattern**: temporary throwaway `owner` and `staff`
  Auth users + `admin_users` rows (created directly via service_role,
  bypassing the real invite email entirely, specifically to avoid the
  rate limit above) — logged in as each through the real browser to
  confirm nav filtering and redirects, then confirmed the RLS boundaries
  hold even when bypassing the UI entirely: a direct REST call as the
  staff session attempting to update/delete an owner-authored blog post,
  update `business`, or read `leads` all came back as either a hard
  rejection or an empty/no-op result, never a silent success. Revoked
  the temp staff mid-session and confirmed they landed on the new "No
  access" view on their next load, not a broken or stuck state. The real
  Counselor Marketing Co. owner login was backfilled directly into
  `admin_users` (`role = 'owner'`, `status = 'active'`) via service_role
  — never touched or logged into for any of this testing.

**A third admin role, `agency` (Phase 6, built 2026-08-31) — the
agency's own super-admin identity on every client site, not another
instance of `owner`.** Planned in a dedicated conversation before
building (same discipline as the original Admin CMS plan) after the
first version of Phase 6 — a "mark reviewed, edit manually" suggestion
screen gated to plain `owner` — turned out to not match the real
business need: the agency needs to log into *any* client's site as
themselves, distinctly from that client's own owner, with the review
screen able to apply an approved edit immediately rather than requiring
a manual SQL workaround afterward.

- **Why this isn't (and can't be) one universal login across every
  client project.** Each client site has its own separate, isolated
  Supabase project — deliberately, for real data isolation — and Supabase
  Auth is inherently per-project; a session token from one project means
  nothing to another. True single-sign-on across every client site would
  need real federated-auth infrastructure (Supabase's third-party-auth
  support, or similar) — possible, but not worth building with zero real
  clients yet. What Phase 6 actually delivers instead: one consistent
  identity (same email/password) seeded as an `agency`-role `admin_users`
  row on every client project at onboarding, so logging into any given
  client's `/admin` feels the same each time even though it's technically
  a separate login per project. **Security tradeoff worth knowing**:
  reusing the same password across every client project means a breach
  of any one client's project exposes a password worth trying against the
  others — use a strong password you don't reuse anywhere else, even
  though the same one gets seeded everywhere.
- **`agency` is exempt from the `enforce_content_permission` trigger
  entirely** (`0013_agency_role_and_suggestion_review.sql`) — they're the
  ones enforcing the content-permission lock on everyone else, not
  subject to it. This is what lets approving a suggestion write the new
  value straight to the page in the same action, instead of a two-step
  "mark reviewed, then separately hack around the lock" flow.
- **Every RLS policy that was `owner`-gated in Phases 3-5 was widened to
  `is_owner() or is_agency()`** (business, non-blog pages, blog CRUD,
  leads, admin_users read) — `agency` is a strict superset of `owner`,
  never narrower. `content_suggestions` is the one exception with
  deliberately asymmetric read access: `owner` can only ever read their
  *own* submissions (`auth.uid() = submitted_by`) — that's the "Your
  suggestions" status list on `admin/content.astro` — while `agency`
  reads and manages everything, for the review screen.
- **An owner can never revoke an `agency` row — enforced by RLS, not a
  hidden button.** `"owner can delete non-agency admin_users rows"`
  explicitly excludes `role = 'agency'` from what a plain owner's delete
  policy covers; only another `agency` login can revoke one. Without this,
  a client could accidentally (or deliberately) lock the agency out of
  their own site by clicking Revoke on what looks like just another team
  member.
- **Granting the `agency` role itself is checked in the Edge Function,
  narrower than the general owner-or-agency invite check**: only an
  *existing* `agency` caller can invite a new `agency`-role user — a
  client's own `owner` login can invite `staff` or `owner`, never
  `agency`. Otherwise a client could grant themselves (or anyone) the
  same lock-bypassing super-admin access the agency has.
- **The Suggestions review screen (`admin/suggestions.astro`,
  agency-only) applies an approved edit immediately** by writing the
  edited value straight to the corresponding `pages` column (a small
  field→column map; the reviewer can tweak the suggested value before
  approving, not just accept it verbatim) and triggering a rebuild —
  **except image suggestions**, which stay informational-only (a
  suggestion for `images` is free text, not a structured `{url, alt}`
  value, so there's nothing to auto-apply — the note explains this
  in-UI, and the agency still swaps the actual photo via Website
  content). Rejecting requires a note; approving's is optional. Both are
  shown back to the client on their own "Your suggestions" list — most
  important on a rejection, so they know why.
- **Notification strategy is deliberately the cheapest option, not a
  webhook**: a pending-count badge on the Suggestions nav item (any
  `agency` login sees it on login, on any admin page — not just when they
  happen to visit Suggestions). Real email/Slack alerts are backlogged —
  add them when checking in on client sites regularly stops being enough,
  not before.
- **The client directory (a private list of every client's admin URL) is
  a client-repo-only feature, not template code** — it's a business tool
  specific to running the agency, with no meaning on a generic client
  site, so it doesn't belong in the shared template at all (same
  reasoning as the original plan's "review UI is Counselor-Marketing-Co-
  only," just now actually followed through on for this one piece — the
  review screen itself ended up generic/reusable per-client instead, per
  the locked Phase 6 plan). Lives at `admin/directory.astro` in the
  client repo only, reachable by URL (bookmarked), deliberately not added
  to the shared nav.

## Custom SMTP (Resend), configured for CMC 2026-09-01

Removes the low, easy-to-hit rate limit on Supabase's default shared
email service (see the real-bugs list above) — set up ahead of
onboarding CMC's first real client, since inviting that client's login
(and them later using "forgot password") is exactly the moment the
default limit gets hit. Provider is Resend: a real free tier (3,000
emails/month, 100/day, no credit card) comfortably covers one or a few
client sites' transactional auth email (invites, password resets),
where Postmark has no free tier at all. Configured in Supabase Dashboard
→ Authentication → Emails → SMTP Settings — host `smtp.resend.com`,
port `587`, username `resend`, password is a Resend API key scoped to
"Sending access" only.

**The sender address must live on the exact domain/subdomain verified
in Resend — not assumed to be the root domain.** Resend (like most
providers) lets you verify a subdomain instead of the root domain for
sending — a common, often-recommended pattern, since it isolates
transactional-email reputation from the root domain and avoids
colliding with any existing mail setup on the root (here, the
registrar's default email-forwarding SPF record). CMC's domain
(`counselormarketingco.com`, via Namecheap) was verified in Resend as
`communications.counselormarketingco.com`, not the root — first attempt
at wiring this up used a sender address on the root domain
(`no-reply@counselormarketingco.com`) purely from assuming root-domain
verification without checking, and Supabase's `recover()` call failed
outright with a generic 500 "Error sending recovery email" — no
specific reason given. Fixed by pointing the sender address at the
actually-verified subdomain (`no-reply@communications.
counselormarketingco.com`) instead. When wiring up SMTP for any future
client, **confirm which exact domain/subdomain Resend shows as verified
before picking a sender address** — don't assume it's the root domain
just because that's what the client owns.

Also worth knowing: Resend auto-generates its own SPF/MX records scoped
to a `send.` sub-subdomain under whatever domain you verify (e.g.
`send.communications.counselormarketingco.com` here) — nothing needs to
be manually merged into the root domain's own SPF record for Resend to
work. The root domain's SPF (if any) only matters for that domain's own
separate mail setup (Namecheap's email-forwarding feature, in CMC's
case) — entirely unrelated to whether Resend can send.

**Verification pattern**: a disposable inbox from a temp-mail service
(not a Supabase test account with a fake domain — this needs to prove
actual delivery, not just that Supabase's API accepted the request) —
created a throwaway Supabase Auth user with that address, triggered a
real `recover()` call through the same public `/auth/v1/recover`
endpoint the live "Forgot password?" link uses, and confirmed the email
actually arrived with the correct sender, subject, and a `redirect_to`
pointing at `/admin/leads` (matching the redirectTo fix above) inside
the reset link. Confirms the whole chain — Supabase → Resend → inbox —
not just that the SMTP settings form saved without erroring.

## Lead Magnets (gated content downloads, built 2026-08-31)

Planned in a dedicated conversation before building, same discipline as
the Admin CMS phases. A **`LeadMagnet`** — deliberately not called "Lead
Generator," which was already taken by `LeadGenerator.astro`, the site's
plain contact-request form used across 9 templates — is a gated-download
widget an owner/agency assigns to at most one page at a time: a visitor
trades name+email for an instant download link to a file (a PDF guide,
typically). Genuinely new infrastructure, not just another admin screen:

- **`lead_magnets` table, one row per page (`unique` on `page_id`)** —
  the public template has exactly one fixed slot for this widget, so two
  magnets on the same page would be ambiguous about which renders.
  `admin/lead-magnets.astro`'s page picker only offers pages that don't
  already have one assigned (except the page the magnet being edited is
  already on).
- **Reuses the existing `leads` table rather than a separate one** — a
  new nullable `leads.lead_magnet_id` column ties a captured lead back to
  which magnet produced it. This was the whole point: a magnet
  submission is just a normal `leads` row, so it shows up in the
  Leads and analytics dashboard that already existed, for free, and
  per-magnet capture counts are a one-line `count(*) where
  lead_magnet_id = X` — no new dashboard plumbing needed there.
- **Placement is standardized, not left to vary per page**: every
  template that has the CTA → LeadGenerator pattern gets
  `<LeadMagnet pageId={page.id} />` inserted immediately before the
  final `LeadGenerator` (after the mid-page `CTA`, not competing with
  it). Considered placing it mid-body-copy instead (closer to the
  specific content it's related to, a legitimate content-marketing
  pattern) but rejected for v1: `page.copy` is one opaque markdown blob
  rendered as a single HTML dump with no existing seam to split it at,
  and this project has an explicit rule against letting two CTAs compete
  on the same view (see `Hero.astro`'s `showAside` pattern) — a second
  ask mid-flow through the StoryBrand arc risks diluting the main one.
  `LeadMagnet.astro` does its own build-time Supabase query
  (`getLeadMagnetForPage`, `lib/leadMagnets.ts`) rather than being
  threaded through `[...slug].astro`'s existing prop chain — it renders
  nothing when the page has no magnet assigned, so it's safe to drop
  into every template unconditionally.
- **Delivery is an instant on-page download link, not an emailed PDF** —
  simpler, and the guide is available immediately rather than waiting on
  an email. This was originally also because the template had zero
  transactional-email infrastructure; that's no longer true (see "Custom
  SMTP (Resend)" above) but the on-page link stayed the right call
  anyway once SMTP existed — no reason to add an email round-trip delay
  to something that already works instantly. See "Lead magnet nurture
  sequences" below for where email *does* now fit into this feature.
- **The file bucket (`lead-magnet-files`) is public, same reasoning as
  `site-images`** — this app has no signed-URL delivery mechanism
  anywhere, and building one just for this would be real new complexity
  for content that isn't actually sensitive. A random-UUID-prefixed
  storage path (not the original filename) is the actual gate — not
  cryptographically secure, but proportionate for a marketing PDF.
- **Live Unsplash search is genuinely new infrastructure, not a UI
  addition to an existing feature.** Every other image picker in this
  app (`admin/blog.astro`, `admin/content.astro`) only ever supported
  direct upload — Unsplash sourcing elsewhere in this project is a
  one-time, offline/local step done during content authoring, never a
  live in-app feature (see "Handling the Unsplash API key" in
  `frontend-site-builder-supabase`'s reference doc). A live search needs
  a *real* secret (the Unsplash Access Key can call their API on the
  caller's behalf) unlike `PUBLIC_UNSPLASH_APP_NAME` (just an
  attribution label, already safe in the browser) — so it needed its own
  Edge Function (`search-unsplash`, a sibling to `publish-site`, kept
  separate since it's an unrelated concern) to hold that key
  server-side. Also implements Unsplash's required download-tracking
  ping (`links.download_location`) the moment an admin actually *picks*
  a photo, not just when it appears in search results — a compliance
  requirement of their API guidelines, not optional. Degrades gracefully
  if a client's project never gets `UNSPLASH_ACCESS_KEY` set as an Edge
  Function secret: the search button returns a clear "not configured"
  message and direct upload still works, rather than a hard error.
- **No new admin role** — management is owner/agency only, same as
  Website content, deliberately not building a narrower role for a need
  the user described as still hypothetical ("maybe we need..."). Add one
  later if a client actually asks to hand this off to specific staff.

**The Unsplash search modal and file-input button styling are shared,
not per-page copies.** Built once for Lead Magnets, then reused
immediately for `admin/blog.astro`'s hero image field rather than
copy-pasted a second time — `components/UnsplashSearchModal.astro`
(fixed ids; only one instance is ever open on a page at once, unlike
`RichTextEditor.astro`, which does need per-instance ids) is the markup,
`lib/unsplashSearch.ts`'s `initUnsplashSearchModal({ onSelect })` is the
wiring, and each consuming page decides what to do with the selected
photo. Also standardized the "Choose File" button styling here (a
visually hidden `sr-only` input — not `hidden`, which would drop it from
the tab order — paired with a styled `<label for=...>`) since the native
unstyled file input didn't read as clickable. If a third admin field
ever needs an image picker, reuse both of these rather than copying
`admin/content.astro`'s or `admin/blog.astro`'s inline pattern again.

## Lead magnet nurture sequences (built 2026-09-01)

A fixed 4-email drip — Day 0, 3, 7, and 14 after someone downloads a
lead magnet — meant to move them from "got the PDF" toward booking.
Explicitly scoped smaller than a general marketing-automation feature:
the cadence itself is hardcoded (`SEQUENCE_SCHEDULE_DAYS` in
`src/lib/nurtureSequence.ts`, duplicated in the Edge Function below since
Edge Functions are separate Deno deployables that don't share the site's
build) — only each step's subject/body is admin-editable, via 4 fixed
panels in `admin/lead-magnets.astro`'s edit view, reusing the same
rich-text-editor pattern as blog posts. A step with both subject and
body left blank is skipped (represented as no DB row, not an empty one).

- **Enrollment/progress lives directly on `leads`** (`sequence_next_step`,
  `sequence_last_sent_at`, `sequence_unsubscribed_at`,
  `0019_lead_magnet_nurture_sequences.sql`) rather than a separate join
  table — a lead can only ever be enrolled in the one sequence tied to
  their own `lead_magnet_id`, a true 1:1 relationship. Day offsets are
  always computed from the lead's original `created_at`, not from the
  previous send — so a cron run that's a few hours late on one step
  doesn't cascade delay into the rest of the schedule.
- **This needed a different sending mechanism than the SMTP setup
  above.** Supabase Auth's SMTP settings only handle *auth* emails
  (invites, password resets) — they can't send arbitrary content to a
  lead. Sending to leads goes through a new Edge Function
  (`send-nurture-emails`) that calls Resend's API directly, using its
  own separate API key (`NURTURE_RESEND_API_KEY`) — recommend verifying
  a **second, separate Resend subdomain** for this (e.g.
  `updates.yourdomain.com` vs. the auth email's `communications.
  yourdomain.com`), since marketing email naturally draws more
  unsubscribes/spam complaints than transactional auth email, and
  isolating them protects the domain admin logins depend on.
- **The first scheduled/cron-triggered Edge Function in this project —
  every prior one was request-triggered from the browser.** Scheduled
  via Supabase's Cron (Dashboard → Integrations → Cron), which is a
  manual, per-client, one-time setup step rather than something baked
  into a migration — same reason SMTP itself is manual: the Edge
  Function's URL and the secret used to authorize it are project-
  specific values that don't belong hardcoded into a portable template
  migration.
- **Real bug found while testing this, not from documentation: don't
  authorize a cron-triggered function by comparing against
  `SUPABASE_SERVICE_ROLE_KEY`.** First attempt checked the incoming
  Authorization header against `Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')`
  — the same pattern every other function in this project uses to *hold*
  the service_role key for its own outgoing DB client, just reused here
  to *check* an incoming caller. Deployed and tested directly (not
  assumed): calling the live function with the actual current
  service_role key still got rejected. Root cause — Supabase now issues
  both a legacy JWT-format service_role key and a newer `sb_secret_`-
  format one, and evidently the value auto-injected into an Edge
  Function's own environment doesn't reliably match whichever format a
  caller presents from outside. Fixed by using a dedicated
  `NURTURE_CRON_SECRET` (any random value) that this function alone
  owns and checks — sidesteps the format ambiguity entirely, and is
  better-scoped besides: whoever configures the Cron job never needs to
  handle the actual service_role key, just this narrower one. Requires
  `verify_jwt = false` for this function too (`supabase/config.toml`) —
  the gateway would otherwise reject the random secret before the
  function's own check ever ran, since it isn't a real Supabase-signed
  JWT.
- **Unsubscribe is a second new function, `unsubscribe-lead`** — the one
  other function in this project with `verify_jwt = false`, since it has
  to be reachable by a plain link click from inside an email client with
  no session at all. Does exactly one narrow thing (flips
  `sequence_unsubscribed_at` for the one lead ID in the URL) and returns
  a plain HTML confirmation directly, no separate public page needed.
  CAN-SPAM requires this — every nurture email includes the unsubscribe
  link plus the practice's mailing address (pulled from the existing
  `business` table fields, no new field needed) in its footer. **That
  address field being empty isn't caught by anything** — found via a
  real live send during setup, where CMC's own `business` row had no
  street address on file, so the footer silently rendered with no
  address at all. Confirm the client's real mailing address is filled in
  via Website content → Business info before this goes live for real
  leads on any client site — not a code bug, just an easy-to-miss data
  dependency.
- **A consent line on the public lead magnet form itself**
  (`LeadMagnet.astro`, next to the existing "Your privacy is important to
  us" line) — downloading a guide only implies wanting the PDF, not
  agreeing to a multi-week email series, so the form says so explicitly
  rather than silently enrolling every download.
- **Open/click tracking analytics were explicitly scoped OUT of this
  build** — backlogged for a future lead-magnet dashboard, on top of
  Resend's own webhook-based event data. Not needed to get sending
  working reliably, which was the priority here.
- **Verification pattern**: a temporary lead magnet + temporary agency
  test account to exercise the admin sequence editor end-to-end
  (4 panels round-tripped correctly; leaving Day 7/14 blank correctly
  created no rows rather than empty ones — confirmed via a direct query,
  not just the UI). The Edge Functions were tested live via direct
  `curl` calls with real and deliberately-wrong secrets (confirming both
  the accept and reject paths, not just the happy path) rather than
  waiting on an actual cron run or a real email send, since the auth
  bug above would only ever have surfaced that way. All test data
  deleted after — the lead magnet's cascade delete also correctly
  removed its sequence steps. **Once CMC's own Resend subdomain
  (`learn.counselormarketingco.com`), Edge Function secrets, and
  Supabase Cron job were actually configured**, ran the real thing
  end-to-end once more: a disposable inbox, a real lead enrolled in a
  real (temporary) magnet's sequence, the function invoked manually with
  the same header the cron job uses — confirmed actual delivery,
  correct sender/subject/body, `sequence_next_step` advancing, and the
  unsubscribe link genuinely flipping `sequence_unsubscribed_at`. This
  is what caught the missing-mailing-address gap above — a curl-only
  test of the auth logic wouldn't have surfaced it.

## Nurture email crisis-resource line (built 2026-09-06)

`business.show_crisis_resources` (boolean, `0032_crisis_resource_line.sql`)
gates a line in `send-nurture-emails`' shared footer: *"If you are in a
mental health crisis, call or text 988 to reach the Suicide & Crisis
Lifeline, available 24/7."* — the same line `Contact.astro` already
carries on every counseling-practice client site. Added after drafting a
real 4-email nurture sequence for Freedom Counseling Services and
checking it against the ACA 2014 Code of Ethics: nurture content that
legitimately discusses emotional distress (e.g. "what if it feels worse
before it feels better") had no safety-net resource in the footer the
way the site's own pages do.

- **Defaults to `true`, not an opt-in.** Every real client this template
  has been used for is a counseling/mental-health practice, where this
  is the responsible default — same reasoning as this file's other
  business-level flags defaulting to whatever the common case actually
  needs (see `collect_website_in_leads`, `collect_counselor_preference`),
  just inverted: this one defaults *on* because leaving it off by
  default is the riskier failure mode for this specific line.
- **Counselor Marketing Co.'s own site is the one real exception, and
  it must be set explicitly — it will NOT inherit correctly by
  accident.** CMC's site is built from this same template, but CMC
  itself is the marketing agency, not a counseling practice — its
  nurture emails go to prospective therapist/counselor clients asking
  about website and marketing services, not to individuals seeking
  mental health care. A crisis-line disclaimer on those emails would be
  nonsensical. `business.show_crisis_resources` was set to `false`
  directly on CMC's live `business` row — this is the one client site
  where the migration's default is deliberately wrong for that business
  and must be overridden, not left as-is. Any future non-counseling
  client built from this template needs the same explicit override.
- **Like the other business-level flags in this section, there's no
  admin UI toggle for this** — it's set once via the migration default
  or a direct per-client override, matching how `collect_website_in_leads`
  and `collect_counselor_preference` are already handled. Add an admin
  toggle only if a real client actually needs to change it themselves.
- **Not live-tested with a real send** — neither Freedom's nor CMC's
  `lead_magnets` table has an active magnet yet (the nurture sequence
  infrastructure exists but hasn't been turned on for either site), so
  this was verified by reading the Edge Function's logic and the
  rendered HTML string directly, not by triggering a real cron run.
  Verify with a real send (per this section's own established pattern
  above — disposable inbox, temporary lead, manual function invocation)
  the first time a client's nurture sequence actually goes live.

## Hub-and-spoke content (Content Pillar + Blog Post + Blog Index)

Built 2026-08-29, first shipped on Counselor Marketing Co. — see
`page-templates.md`'s "Hub-and-spoke content" section for the technical
spec (that's the source of truth; this section is the reasoning and the
process worth reusing).

**Service Pages are never part of this system.** The original ask on the
first real client build was to embed a filtered blog preview directly on
Service Pages, styled as if they were content pillars. Talked through why
that's the wrong shape before building it: Service Pages are short,
CTA-heavy conversion pages, and merging genuine informational-pillar
intent onto the same page dilutes both jobs — the conversion page gets
noisier, and the "pillar" content is trapped on a page that was never
built to rank broadly for informational search. **Dedicated hub pages**
(reusing `Content Pillar` — its original spec always meant long-form,
topic-cluster content) solve this cleanly instead, linked from their own
nav dropdown, with Service Pages left untouched.

**Category taxonomy must come from real keyword research, not a guessed
list.** Categories seeded to match the service list 1:1 seems obvious at
first but is the wrong default — it assumes every genuinely valuable blog
topic maps onto exactly one existing service, which real keyword research
consistently disproves (the strongest cluster found for Counselor
Marketing Co., faith-based counseling, doesn't map to any single service
page). Do real keyword research around informational-intent seed terms
adjacent to the business's actual services, then group genuine, on-topic,
correctly-intent-matched results into categories. Expect to manually
filter out a lot of noise (brand names, adjacent professions, "near me"
hyper-local queries meant for a different audience than the blog's) — raw
keyword tool output is not ready-to-use data.

**Preferred tool: the Mangools MCP server**, not raw REST calls —
`claude mcp add --transport http mangools https://mcp.mangools.com/mcp
--header "x-access-token: <token>"` gives real MCP tools
(`kwfinder_search_related_keywords`, `kwfinder_get_keyword_details`,
`serpchecker_get_serp`, `siteprofiler_get_overview`/`find_competitors`,
etc.) instead of hand-rolled `curl`. Two things that aren't obvious the
first time: **adding the MCP server requires a full `claude` process
restart** (`claude --continue`/`--resume`, not just a new message in the
same session) before the new tools are visible, and the **API is rate-
limited to a few requests per short period** — pace calls, don't batch
several in a row. Falls back to the raw REST API (`GET
https://api.mangools.com/v3/kwfinder/related-keywords?kw=<seed>&location_id=2840&language_id=1000`
with the key in an `x-access-token` header) if the MCP server isn't set up
in a given environment. Location ID 2840 = United States.

**Watch for search-intent mismatches when a raw volume number looks
exciting.** A high-volume keyword cluster can be *end-client* search
volume (someone looking for a therapist for themselves) rather than
*counselor*-facing search volume (someone looking for marketing help) —
the two have completely different audiences and a blog aimed at
counselors can't target the first kind directly, no matter how large the
number is. Surface this distinction explicitly rather than presenting a
combined volume number that implies it's all directly targetable — it
isn't, and the client will (rightly) ask for the breakdown if the number
seems too good to be true. This isn't limited to Content Pillar keywords —
the same check applies to any page's `focus_keyword`, including audience-
segment pages (see "Services Overview & Who We Serve" below).

**Verification pattern**: same as the leads dashboard — build the full
mechanism (pill filtering, `?category=` pre-selection, hub↔post
cross-linking), then verify it against **temporary test posts** seeded
directly in Supabase, not the absence of testing just because there's no
real content yet. Delete the test posts after. This caught real, working
behavior with confidence before any real content existed to obscure bugs
in either direction.

## Dynamic overview/hub pages: Services, Who We Serve, Service Areas, Counselors (built 2026-09-02/03)

Real bug found in production, then generalized into two durable patterns
for how a Service Page grid gets built and organized.

- **A grid driven by a manually-curated list goes stale.** Services
  Overview originally filtered a page-level `internal_links` array to
  build its grid — a new Service Page (Google Ads for Therapists) went
  live and never appeared there because nobody remembered to add its slug
  to that list. Fixed by adding `pages.service_group` (`'deliverable' |
  'segment'`, `0020_service_page_groups.sql`) — the template filters
  `page_type = 'Service Page' AND service_group = 'X'` directly, so a new
  Service Page with a group set shows up automatically. Reuse this same
  self-maintaining pattern (a real column the template filters on, never
  a page-level curated list) for any future grid that's supposed to grow
  as pages are added — this is the same fix already applied once before
  to the hub-and-spoke category system, now applied here too.
- **Deliverables and audience-segment pages are two different things and
  belong on two different pages.** A page like "Solo Practice Marketing"
  or "Psychologist Marketing" isn't a distinct service — it's the same
  core services (Website Design, SEO, Google Ads, Full-Service), tailored
  and priced for a specific kind of practice. Mixing these into the
  Services grid blurs "what's actually being sold" against "who it's
  built for," and gets worse as segment pages accumulate.
  `service_group = 'deliverable'` pages stay on Services Overview;
  `service_group = 'segment'` pages get a new, dedicated **`Who We
  Serve`** page_type (`WhoWeServe.astro`, wired into `[...slug].astro`'s
  `templateByType` map same as any other page_type,
  `0021_who_we_serve_page_type.sql`) — same self-maintaining grid
  mechanism as Services Overview, just filtered to `service_group =
  'segment'`. Give any future client's audience-specific pages (by
  practice type, by client population, by specialty — whatever the real
  segmentation turns out to be for that business) this same treatment
  rather than cramming them into the Services grid or inventing a one-off
  page structure per client.
- **Nav placement for both pages is fully data-driven** off
  `nav_placement`/`nav_order`/`parent_page_id` (see `Header.astro`) —
  adding the "Who We Serve" nav item and reparenting the segment pages
  under it required zero nav code changes, only correct CMS field values
  on the new page row and on each reparented page. Already true for
  Services Overview and the hub-and-spoke blog categories; worth
  remembering before assuming a new top-level nav section needs code.
- **A segment page's own focus keyword rarely has real search volume, and
  that's fine.** These are conversion/positioning pages for someone
  already on the site, referred in, or navigating from Who We Serve — not
  organic-traffic-driving pages the way a Content Pillar is. Confirmed
  live via Mangools on more than one segment page's keyword coming back
  with zero measurable search volume. Don't chase volume here or force an
  artificial exact-match keyword to try to manufacture some — pick the
  accurate label for what the page actually is and move on. (The same
  intent-mismatch check from the Hub-and-spoke section above still
  applies to the *obvious* alternative keyword, though — a segment page's
  natural-sounding client-facing phrase can carry real volume that
  belongs to the wrong audience entirely.)
- **The same pattern applies a third time for multi-region businesses**:
  `Service Areas Overview` (`0022_service_areas_overview_page_type.sql`,
  `ServiceAreasOverview.astro`) is the same dynamic-grid landing page,
  filtered to `page_type = 'Service Area'` directly — no extra grouping
  column needed here, since `Service Area` is already an unambiguous type
  on its own (unlike `Service Page`, which needed `service_group` to tell
  deliverables and segments apart). Only worth building for a business
  that genuinely serves more than one distinct area (e.g. a physical
  office in one metro plus telehealth coverage of a second, separate
  region) — a single-area business just puts its one Service Area page
  straight in nav, no overview page needed. First built for Freedom
  Counseling Services (Louisville, KY office + Southern Indiana
  telehealth coverage).
- **A fourth instance, for a "meet the team" page**: `Counselors
  Overview` (`0025_counselors_overview_page_type.sql`,
  `CounselorsOverview.astro`) — same pattern again, filtered to
  `page_type = 'Counselor Profile'`. Only worth building for a group
  practice with more than one counselor; a solo practice's one bio just
  goes on the About page. First built for Freedom Counseling Services
  (5 counselors).

## Service Hub: a bookable service that's also a content hub (built 2026-09-03)

A distinct `Service Hub` page type (`ServiceHub.astro`,
`0024_service_hub_page_type.sql`) for a client whose real services are
*simultaneously* something you book and something people research
extensively — first built for Freedom Counseling Services, whose 8
services (Individual, Couples & Marriage, Family, Child & Teen,
Christian/Faith-Based, Grief, Anxiety & Depression, Trauma & EMDR) are
each a real, bookable offering *and* a genuine topic with real search
demand behind it, not a narrow transactional thing the way CMC's own
services (Website Design, SEO) are.

- **Deliberately a distinct `page_type`, not a reuse of `Content
  Pillar`.** The underlying mechanics are identical (TOC, deep FAQ,
  category-driven spoke posts via `BlogPreview`, the Reviewed-by byline,
  related links) — the reason for a separate type is that the CMS should
  make "this is also a real bookable service" explicit, not leave it
  implicit in a generic pillar row. `Content Pillar` stays for pages
  that are genuinely just broad educational content and never a
  service you'd book directly (CMC's own Therapist Branding, SEO &
  Marketing, Practice Growth pillars) — don't convert those to Service
  Hub just because the template *could* render them.
- **`ServiceHub.astro` = `ContentPillar.astro`'s full feature set, plus
  `PlanSteps` and a Hero CTA button** (`ctaText`, same as
  `ServicePage.astro`) — the "bookable" half. Real precedent for the
  merge: Freedom's own existing Christian/Faith-Based Counseling page
  already had a TOC, deep FAQ, and a blog cross-link *and* a "Start
  Counseling" CTA button in the hero — this template just formalizes a
  pattern the client had already arrived at in practice, not something
  invented from scratch.
- **The Reviewed-by byline (see its own section above) applies to
  `Service Hub` pages too**, not just `Content Pillar` — both are
  "pillar/hub" page types for that feature's purposes.
  `admin/content.astro`'s `BYLINE_PAGE_TYPES` array is what gates this;
  add any future pillar-shaped page type to that array too, don't
  assume it only ever needs to check for `Content Pillar`.
- **When to reach for this vs. plain `Service Page`**: if a future
  client's services are narrow and transactional (most B2B/agency
  services, most home-services trades — "Website Design," "gutter
  cleaning") stay `Service Page`. If they're the kind of thing a real
  person researches at length before booking — most clinical/healthcare
  specialties, most things where the "service" and "topic" are the same
  concept — `Service Hub` is very likely the right call. Decide this
  explicitly per client at Phase 1 (site-structure-planner-supabase),
  not by default.

## Counselor Profile header card + self-service settings (built 2026-09-04, revised same day)

A card-style header for `CounselorProfile.astro` — headshot, name (stays
the real H1), credentials, a one-line "who they help" summary, an
availability-status pill, a telehealth pill, clickable specialty pills,
and an in-card CTA button — plus a more prominent personal-quote block
and a dynamic "Training & Modalities" section, replacing a plain
photo/name block with everything else buried as flat markdown in `copy`.
First built for Freedom Counseling Services (5 counselors); generic
template feature since any future group-practice client has the same
shape. Revised same day after seeing it live: wider card (`max-w-5xl`,
spans the page's content width, not `max-w-3xl`), bigger headshot
(`h-56 w-56`, was `h-32 w-32`), specialty pills moved *into* the card
(were their own section below the quote), a telehealth pill, and an
in-card CTA — client feedback, working from a reference screenshot of a
comparable real counseling-site card.

- **Three fields moved out of `copy` into structured columns, same
  "pull it out, don't render it twice" discipline as `plan_steps`/
  `faqs`/`concerns`.** The "who they help" one-liner reuses
  `hero_subhead` (already existed, unused on this template — no
  migration). The personal quote reuses `testimonial_quote`/
  `testimonial_author` (same reasoning — already existed, unused here).
  Specialties needed a genuinely new column, `pages.specialties jsonb`
  (`{label, page_slug}[]`, `0028_counselor_card.sql`) — a flat
  `"**Specialties:** A, B, C"` string can't carry a real link, so each
  specialty needs an explicit slug.
- **A specialty pill only links when a real, accurate matching page
  exists — `page_slug` is null otherwise, and `SpecialtyPills.astro`
  renders those as plain, non-clickable text.** Several of Freedom's
  real specialty labels (Men's Counseling, Perfectionism, Identity,
  Women's Counseling, OCD & Intrusive Thoughts) don't map to any of the
  8 real Service Hub pages — never force an inaccurate link just to make
  every pill clickable.
- **Specialty pills live inside the header card now (v2), not their own
  section below the quote.** `SpecialtyPills.astro` itself didn't need a
  structural change — just a background swap (`bg-white` → `bg-brand-
  neutral`, the page's own cream token) so the pills stay visually
  distinct sitting on the card's white background instead of the page's
  cream one, and a `sm:justify-start` so they left-align under the name
  on desktop instead of always centering.
- **The header card gained an in-card CTA button** (v2) — reuses
  `page.cta_button_text` (falls back to `'Start Counseling'`, the same
  fallback `ServiceHub.astro`'s Hero CTA uses), linking to `#lead-
  generator`. That id already exists on `LeadGenerator.astro`'s outer
  `<section>` whenever it's rendered non-`embedded` (the default, and
  what every template including this one uses) — no new anchor/id
  needed, just point at what was already there.
- **`Modalities.astro` is a new, separate component from
  `SpecialtyPills.astro`, not a reuse** — modalities are plain tags
  ("EMDR", "ACT") that don't link anywhere, unlike a specialty's
  `{label, page_slug}` shape, and they render as their own H2-headed
  section ("Training & Modalities") below the personal quote rather than
  inside the hero card, so a long modality list doesn't compete with the
  card's already-busy layout (photo, name, credentials, telehealth pill,
  bio, specialties, CTA). Muted tag styling (`bg-brand-tint/40`, no
  border/hover) deliberately reads as informational, not interactive —
  the opposite intent from `SpecialtyPills.astro`'s clickable ones.
  Renders nothing when `modalities` is empty, same never-invent
  discipline as everything else on this card.
- **The quote gets its own component, `CounselorQuote.astro`, not
  `Testimonial.astro`.** `Testimonial.astro`'s full-bleed tinted band is
  reserved for genuine third-party client testimonials elsewhere on the
  site (ServiceArea, etc.) — reusing its exact treatment for a
  counselor's own words about themselves would blur "a client said this"
  with "this is the counselor's own philosophy." `CounselorQuote.astro`
  borrows the same visual language (large decorative accent quote mark,
  centered Fraunces) but as a bordered card, italic, no tint band.
  **Its decorative quote mark means the stored `testimonial_quote` text
  should NOT include literal `"..."` characters** — unlike this site's
  usual blockquote-in-copy convention (see the Group C pull-quote
  entries in the real-bugs list above), this component supplies its own
  visual quote mark, so a literal quote in the stored text would double
  up.
- **`availability_status` (`'accepting' | 'almost_full' | 'not_accepting'
  | null`) is never defaulted or guessed** — null renders no pill at all
  (`StatusPill.astro`), matching this project's standing rule against
  inventing content. Colors are real semantic red/amber/green (Tailwind's
  light 50-level shades, not brand tokens or full-saturation 500/600) —
  a status indicator needs to read as universally red/yellow/green
  regardless of a given client's palette, and "subtle, not full opacity"
  was an explicit design ask. Same never-invent discipline extended to
  the two v2 additions: `telehealth_available` (`0029_counselor_card_v2
  .sql`) defaults `false` (no pill) rather than assuming every counselor
  offers it, and `modalities` (`jsonb`, plain string tags — "EMDR",
  "ACT", not a `{label, page_slug}` shape like specialties, since these
  don't link anywhere) defaults `'[]'` — `Modalities.astro` renders
  nothing, not an empty section, until real tags exist. All three are
  self-service fields a counselor sets themselves, not agency-populated
  defaults.
- **`StatusPill.astro` is an overlay badge on the headshot, not an inline
  label next to credentials** (v2 revision) — `CounselorProfile.astro`
  wraps the image in a `relative` container and absolutely-positions the
  pill at the bottom-left corner, `shadow-sm` so it stays legible over a
  photo of any color/brightness. Gained a small solid color dot
  (`h-1.5 w-1.5 rounded-full`) ahead of the label text, matching the
  reference screenshot's at-a-glance scannability — the component itself
  stays position-agnostic (just renders the pill), so a future template
  that wants it inline instead isn't fighting baked-in `absolute`
  classes.
- **Self-service editing needed a real, narrow extension to the RLS/role
  system, not a new admin role.** A counselor should be able to update
  their own status pill without going through the practice owner, but a
  4th role (`'counselor'`, touching only this one field) would have meant
  threading a new role value through every existing `is_owner()`/
  `is_agency()`-style check for a single-field permission. Instead:
  `admin_users.linked_counselor_page_id` (nullable FK to `pages`) links
  an existing `'staff'` login to one Counselor Profile page. A new,
  narrow UPDATE policy (`"linked counselor can update own page"`) grants
  that login row-level access to only their own linked page — and
  `enforce_content_permission()` (the same trigger from the content-tier
  system) gained an early, separate branch: a linked-counselor caller who
  isn't owner/agency may change `availability_status`,
  `telehealth_available`, and `modalities` (the v2 additions folded into
  the same carve-out — `0029_counselor_card_v2.sql`) and *nothing else*
  on that row, checked via `to_jsonb(new) - 'availability_status' -
  'telehealth_available' - 'modalities' is distinct from the same diff on
  `old`` rather than hand-enumerating every other column (robust against
  future columns for free — adding a 4th self-service field later is
  just one more subtracted key on both sides). This is stricter than what
  a full-tier owner can touch — a linked counselor can't edit their own
  `hero_subhead`/`copy` even though an owner on the full plan could.
  - A linked-counselor login incidentally keeps the blog-authoring access
    `'staff'` already has — deliberate, not an oversight: building an
    even narrower "status-only, no blog" role for a need that was purely
    hypothetical would repeat the mistake this file already warns
    against elsewhere (see Lead Magnets' "No new admin role" note).
- **`admin/counselor-settings.astro`** (renamed from `admin/
  availability.astro` the same day, before any real counselor had been
  invited — the page grew a telehealth checkbox and a comma-separated
  modalities text input alongside the original 3-way status radio, so
  the old name undersold what it does) serves both audiences on one
  screen: owner/agency get a page picker across every Counselor Profile
  page (same pattern as Testimonials' page picker on `admin/content
  .astro`); a linked-counselor staff login sees only their own page, no
  picker — and a staff login with no link sees a plain "ask the owner to
  link one" notice rather than a broken empty form. RLS is still the
  real boundary regardless of what the UI shows (same discipline as
  every other role-gated screen in this app). Modalities is a plain
  comma-separated text field ("EMDR, ACT, CBT"), not a repeatable-row
  tag-input widget — proportionate for a handful of short tags, same
  "don't build UI complexity a form field doesn't need" call as
  everywhere else in this admin.
- **A linked counselor is redirected straight to Counselor settings the
  moment they log in** — but only right then, not on every later page
  load. `adminAuth.ts`'s `tryShowAuthed()` takes an `isFreshLogin`
  parameter, `true` only from the login-form and set-password-form
  submit handlers (the two places an actual "login" happens), `false`
  from the plain existing-session check every `/admin/*` page runs on
  load. A blanket redirect-on-every-load would have also bounced a
  linked counselor off `/admin/blog` on a simple page refresh, fighting
  the fact `'staff'` keeps its normal blog access — this only fires at
  the moment of authenticating, exactly matching "upon login, bring them
  to their settings" without trapping them there afterward.
- **`admin/team.astro`'s invite form gained an optional "Link to
  counselor page" picker**, shown only when inviting role `staff`,
  offering only Counselor Profile pages not already linked to another
  staff login (one counselor, one login). The value is threaded through
  `publish-site`'s `invite` action (a new `linkedCounselorPageId` field
  on the request, inserted as `admin_users.linked_counselor_page_id`)
  and preserved across a `resend` (the reinsert now also copies the
  original row's link, not just role/email).
- **Nav visibility for "Counselor settings" is role-based (owner/agency,
  always) *plus* conditional for staff** — `adminAuth.ts`'s
  `applyNavAccess()` takes the full `AdminUser`, not just its role, so it
  can add `'counselor-settings'` for a staff login whose
  `linked_counselor_page_id` is set, on top of the static per-role list.
  Any future nav item that depends on more than just role needs the same
  shape, not a second hard-coded role map.

## Modality picker + license number (built 2026-09-10)

Two changes to counselor self-service, both requested together: a real
modality-selection tool replacing the old comma-separated text field,
plus a new self-service `license_number` field — and `Modalities.astro`
moved from its own standalone section below the personal quote into the
header card itself, in its own labeled block right after
`SpecialtyPills`. Template-wide change, built in `local-business-site-
template` first then synced here — Freedom's migration is
`0037_counselor_license_number.sql` (the template's own copy is `0036`;
see the numbering-divergence note at the top of this file's migrations
history).

- **Editing location was deliberately NOT moved off `admin/counselor-
  settings.astro`**, even though the first pass at this request
  considered relocating it into the per-page content editor
  (`admin/content/page-copy.astro`). Explicit client feedback after
  weighing the tradeoff: that editor is owner/agency-only today, and
  moving modalities there would have meant either building out RLS/UI
  access for a linked counselor to reach their own page in a screen that
  otherwise doesn't allow it, or losing counselor self-service entirely.
  Keeping everything on Counselor settings preserves the existing "each
  counselor edits only their own page, via the linked-counselor RLS
  carve-out; owner/agency get a page picker across everyone" model
  without touching it — only what's *inside* that screen changed.
- **`lib/modalities.ts`'s `MODALITY_OPTIONS`** is a real, standard list
  (~40 entries) of recognized psychotherapy modalities/theoretical
  orientations — sourced from established clinical terminology, not
  invented. Values are stored and displayed exactly as written (they're
  public tags on a counselor's page) — common abbreviations where one is
  genuinely standard (EMDR, CBT, DBT, ACT, IFS — chosen specifically
  because Freedom's real counselors already had these exact strings
  entered as free text before this picker existed) and full names
  otherwise. Verified live against Freedom's real counselor data: Luke
  Burgett's existing `["ACT", "CBT", "IFS", "Schema Therapy"]` and Staci
  Harrub's `["EMDR"]` both came back fully pre-checked with zero leftover
  "custom" chips once the picker replaced the old text field — no data
  migration needed, `pages.modalities` stayed the same plain `string[]`
  column throughout.
- **`license_number`** (nullable text) is never defaulted/guessed, same
  as every other field in this family — every real Freedom counselor's
  row was left `null` here (no license numbers were on file to migrate
  in), shown as `"License #<value>"` right under credentials in the
  header card and on the Counselors Overview grid only once a counselor
  actually sets one via Counselor settings.
- **Counselors Overview (`/counselors/`) now surfaces every Counselor
  settings field, not just credentials/excerpt** — license number, the
  availability-status pill, the telehealth pill, and modality tags all
  render on each card, using the exact same components as the
  counselor's own profile page. Confirmed live in the built `dist/`
  output: only Luke Burgett (the one counselor with `availability_status`/
  `telehealth_available` actually set) shows those pills on his card;
  the other four show neither, matching their real, unset data rather
  than a guessed default.
- **Verification pattern**: typechecked (`astro check`, 0 errors) and
  built clean against this site's real Supabase project (not just the
  template). The migration was applied directly via the Management API
  (service_role key never touched a repo file). The admin picker was
  exercised live in a real browser against a temporary throwaway
  owner-role Auth user (created via `/auth/v1/admin/users`, deleted
  after) — confirmed the search filter, the "Other" custom-entry
  round-trip through Save into the real `pages.modalities` column, then
  reverted the test edit on Luke's real row afterward so no test data
  was left behind.

## Counselor Profile header card restructure via `/impeccable live` (built 2026-09-10)

An interactive `/impeccable live` design session against Luke Burgett's
real profile page (`/luke-burgett`) — three rounds of AI-generated
variants, picked and refined live in the browser, each accepted variant
carbonized into plain Tailwind markup before moving to the next round.
Template-wide change, synced back to `local-business-site-template` in
the same pass (see that repo's CLAUDE.md for the full technical
writeup — this entry covers what's specific to seeing it happen on
Freedom's real site).

- **`flex` → a two-column CSS grid** (`sm:grid-cols-[14rem_1fr]`):
  identity column (photo, credentials, license number, telehealth pill)
  beside a content column (name, bio, CTA, specialty/modality pills).
- **The CTA moved from after the pills to right after the bio** — this
  was the client's own real-time diagnosis working against the live
  page: with the button directly under the specialties/modalities pill
  row, it read as just another pill rather than a distinct action. The
  pills row is now visually secondary (`opacity-[0.82]`, under its own
  divider) below the CTA instead of competing with it.
  Confirmed against `/luke-burgett` first, before syncing to any other
  counselor page.
- **The CTA on this one card gets its own hover treatment** — a
  maroon-tinted lift (`hover:-translate-y-px hover:shadow-[0_6px_14px_rgba(123,39,20,0.22)]`)
  instead of the sitewide default `hover:opacity-90` — a deliberate,
  scoped exception for this one high-intent action; every other button
  on the site (CTA.astro, LeadGenerator, etc.) is untouched.
- **Verification pattern**: `astro check` (0 errors) and `npm run build`
  against this site's real Supabase project after every carbonize step,
  then a direct read of the built `dist/` HTML for Luke Burgett (every
  field populated) and Tony Gore/Sophie Bowman/Rhonda Gore (no license,
  telehealth, specialties, or modalities set at all) to confirm the
  empty-state conditionals still render nothing rather than a broken
  empty grid — not just eyeballing the one counselor with full data.

## Counselor Profile: tagline H1, education/title fields, phone/session-format, clinical-cards restyle (built 2026-09-10)

Built from a client-supplied Stitch (Google's AI design tool) mockup of
the Counselor Profile page, reviewed field-by-field against the real
data model before building — see `local-business-site-template`'s
CLAUDE.md for the full technical writeup (this entry covers what's
specific to Freedom's real data). Migrations: `0038_counselor_education
_and_title.sql`, `0039_hero_headline.sql`, `0040_session_format
_preference.sql` (template's own copies are `0037`/`0038`/`0039` —
numbering has diverged by one since `0035_cloudflare_analytics_token
.sql`).

- **New self-service fields** (`education`, `professional_title` on
  `admin/counselor-settings.astro`; `hero_headline` tagline on
  `admin/content/page-copy.astro`) are all left blank for every real
  counselor — none were auto-populated from existing copy.
- **`business.collect_session_format_preference` set to `true`** —
  Freedom explicitly wants the In-Person/Telehealth radio on every lead
  form, unlike the template's own default-off. `business.street_address`
  and `business.telephone` are both real and set, so the new
  `InPersonPill` and the header card's phone-call link both render live.
- **A real data finding, not auto-fixed**: Freedom's own live `pages`
  rows already contain a "Middletown, KY" location reference in six
  places (Service Areas, Contact, both service-area pages, About, and
  Luke Burgett's own `storybrand_problem`) — predates this session.
  Luke Burgett's real `storybrand_guide_empathy` also already contains
  the unverified claim "Master's in Clinical Mental Health Counseling
  from Colorado Christian University." Both facts explain why the
  client-supplied Stitch mockup that prompted this whole pass contained
  the identical phrasing — it was almost certainly built from this
  site's real content, not hallucinated. Neither was touched by this
  pass; the new `education` field was deliberately left blank rather
  than auto-populated from that unverified existing text. Flagged to
  the client directly — resolve as its own follow-up, not bundled into
  this feature work.
- **Verification pattern**: same as the template — `astro check`
  (0 errors), a real `npm run build` against this site's live Supabase
  project, migrations applied directly via the Management API, and a
  direct read of the built `dist/` HTML for Luke Burgett (full data)
  and Tony Gore (no license/telehealth/education/title set) confirming
  the new identity-column layout, the phone link, the in-person pill,
  and the 2-column clinical cards all render correctly — including the
  empty-state case where a field genuinely has nothing to show.

## Admin fix: hide the inert "Page heading (H1)" field on Counselor Profile pages (2026-09-15)

Client-reported confusion, seen live in a screenshot of `admin/content
/page-copy.astro` from a linked-counselor session: the screen shows both
a locked "Page heading (H1)" field and, further down, an editable
"Headline (H1)" field (`hero_headline`, added the tagline-H1 feature
above) — two fields both labeled "H1" with no explanation of which one
actually matters.

- **The locked "Page heading (H1)" field is dead weight on this page
  type specifically** — `CounselorProfile.astro` renders `page.h1`
  nowhere at all; its real `<h1>` is `hero_headline ?? title`. Confirmed
  by grepping every template: all 13 other page types genuinely use
  `page.h1` as their real heading (via `Hero.astro`'s `h1` prop or
  direct rendering) — Counselor Profile is the sole exception. So a
  linked counselor was staring at a locked, permanently-empty field with
  zero real effect, sitting right next to the field that's actually
  their page's H1 — exactly the confusion reported.
- **Fixed by wrapping that one `LockedField` in `#content-h1-wrap`**,
  hidden specifically when `selectedContentPage.page_type ===
  'Counselor Profile'` — the same pattern `#content-hero-style-wrap`
  already uses on this same page for the identical reason (Hero.astro/
  hero-layout controls don't apply to this page type either). Every
  other page type keeps the field exactly as before.
- Built and synced to `local-business-site-template` in the same pass
  (see that repo's CLAUDE.md, appended to the "Counselor self-service
  page copy" section).
- **Verification pattern**: `astro check` (0 errors) against this site's
  real Supabase project, then a real live-browser pass with a temporary
  throwaway `owner`-role Auth user: selected Luke Burgett (Counselor
  Profile) and confirmed the field is hidden, then selected "Christian /
  Faith-Based Counseling" (Service Hub) and confirmed it's still shown —
  test user deleted afterward.

## Address Line 2 / suite field + Psychology Today citation cleanup (2026-09-15)

Client caught two real NAP-citation mismatches while updating Psychology
Today: the phone number PT displayed was its own call-tracking "Protected
Phone Number" (not the real number), and the suite format differed —
`#202` on the site vs. "Suite 202" on PT. See `local-business-site-
template`'s CLAUDE.md for the full technical writeup of the new
`business.street_address_2` field (built there first, synced here).

- **This site's `street_address` held `"800 Lily Creek Rd #202"`** —
  the suite jammed into the same field with no consistent format. Split
  via `0047_street_address_2.sql` (applied directly against this
  project's live database via `supabase db query --linked`, after
  `supabase db push` failed with a stale-migration-history error
  unrelated to this change — same "raw SQL session" pattern this file
  already uses elsewhere for agency-authorized direct writes) into
  `street_address = "800 Lily Creek Road"` / `street_address_2 = "Suite
  202"` — also fixing the `#202` → `Suite 202` mismatch at the same
  time, so both citation-matching issues found in the same review are
  closed together.
- **The Psychology Today Protected Phone Number issue is a business/
  directory-settings decision, not a code fix** — recommended turning it
  off, since the real number is already public via GBP and the website,
  so the tracking number's only remaining function was creating the
  exact mismatch this citation review was trying to close.
- **Verification pattern**: `astro check` (0 errors), a real `npm run
  build` against this site's live Supabase project confirming `/contact`,
  the footer, and the homepage's JSON-LD `streetAddress` all recombine to
  `"800 Lily Creek Road, Suite 202"`, and a real browser pass with a
  temporary throwaway owner login — the admin form correctly loaded the
  split values into their own two fields (not the old combined string),
  a live edit round-tripped to the database correctly, then was reverted
  to the real value. `send-nurture-emails/index.ts`'s CAN-SPAM mailing-
  address footer was hand-edited (not `cp`'d from the template) since
  this project's own copy has real, Freedom-specific merge-tag/one-click-
  unsubscribe code the template doesn't have yet.

## Homepage StoryBrand rebuild applied (2026-09-15, ongoing)

The template-level Homepage rebuild (see `local-business-site-
template`'s CLAUDE.md for the full technical writeup) synced to this
site's real repo and Supabase project. Rolling out section by section
with the client rather than populating everything at once.

- **Value Add strip — first section populated.** 4 items, seeded from
  this site's own real "Why families choose us" cards (`pages.concerns`
  on the Homepage row — Best-fit counselor / Faith-based counseling /
  Trained & licensed experts / In-person or telehealth) rather than
  invented fresh, since the new Homepage template drops the old
  `FeatureGrid`/`concerns` rendering and those 4 value points were
  already real and approved. Condensed to short labels + an icon each:
  `Best-Fit Matching` (users) / `Faith-Integrated Care` (heart) /
  `Licensed Experts` (shield-check) / `In-Person or Telehealth`
  (calendar). Applied directly via the established `content_permission_
  level` temporary-flip-to-`'full'` pattern (this site stays on
  `'restricted'` day to day). The original `concerns` data itself was
  left untouched on the row — its fuller sentence-length descriptions
  are the planned seed for the Guide → Authority facts section next,
  not thrown away.
- **Stakes — second section populated.** Real rewrite of
  `storybrand_problem` (not just relabeled — the actual copy changed),
  drafted and refined with the client over a few rounds: loss-aversion
  language (struggles "grow heavier over time... touching more of your
  relationships, your energy, and your peace") plus the philosophical-
  wrongness framing the client specifically asked for ("made for
  wholeness and peace, not the kind of pain you're experiencing
  today"). Deliberately kept short (2 tight paragraphs) and distinct
  from `storybrand_guide_empathy`'s own territory right below it
  (Guide empathizes with specific feelings; Stakes names the cost of
  inaction and the philosophical wrongness of the struggle itself).
  Bolded "Christian therapist" on first use, matching this page's real
  focus keyword ("therapist louisville ky") and the existing
  keyword-placement convention in the section below it. Applied via
  the same temporary tier-flip pattern as the Value Add strip.
- **Value Proposition — third section populated.** Real rewrite, not a
  relabel — the old `storybrand_pitch` content ("How does counseling
  and Christian psychology work?" / "What if you don't want
  Christianity mixed in?") was genuinely good objection-handling
  material but didn't fit Value Proposition's new job, so it was
  **preserved, not deleted**, as the planned seed for the upcoming
  Explanatory Paragraph section instead. New copy: 3 short H3 beats
  ("A Personalized Approach" / "Faith Woven In, Never Forced" / "Real
  Tools for Everyday Life"), deliberately about *the approach* rather
  than emotional outcomes, so it doesn't duplicate `storybrand_success`
  ("Find Peace / Gain Clarity / Move Toward Hope") further down the
  page. `storybrand_pitch_label` (repurposed from its old collapsible-
  trigger role) is now the section's real visible H2: "What You Can
  Expect". Also set `images.valueProposition` (merged into the existing
  `images` jsonb via `||`, `hero` left untouched) — sourced live through
  the real `search-unsplash` Edge Function (not a local `.env` key,
  which this machine doesn't have; called the deployed function
  directly with a throwaway admin session, same mechanism the admin UI
  itself uses), a real download-tracking ping fired per Unsplash's API
  guidelines, and a real specific alt description written by hand
  rather than kept as Unsplash's generic one. Applied via the same
  temporary tier-flip pattern as the prior two sections; confirmed live
  on the deployed site (copy, heading, and the image's "Photo: Vitaly
  Gariev" attribution all present).
- **Revision, same day: the image was removed again.** Once populated
  with real copy, the client preferred a centered layout with the 3
  short beats shown as cards side by side rather than prose next to the
  photo — see `local-business-site-template`'s CLAUDE.md for the full
  technical writeup (`ValueProposition.astro` rebuilt there first, then
  synced here). `images.valueProposition` was cleared from this site's
  real `pages` row (`images - 'valueProposition'`, tier-flip pattern
  again since `images` is gated too) rather than left as orphaned,
  unused data. Verified live in a real dev-server pass: centered H2,
  a real `sm:grid-cols-3` grid with all 3 card titles present, no
  `<img>` in the section, and the CTA confirmed as the last child after
  the grid (DOM-order check, not just a visual guess).
- **Guide — Authority facts — fourth section populated.** 3 stats
  (`guide_authority_stats`), each a real, verifiable fact rather than
  guessed: "Team" / "6 Licensed Counselors" (the client confirmed a 6th
  hire is imminent — the site says 6 ahead of that counselor's own
  profile page existing; the Counselor cards section further down this
  same page will show only 5 names until that page is added, a known,
  accepted gap, not a bug), "Approach" / "9 Evidence-Based Modalities"
  (a real count, tallied from the distinct values across all 5 live
  Counselor Profile rows' `modalities` — not invented), "Experience" /
  "20+ Years Serving Louisville" (the client confirmed the practice was
  founded in 2006). Deliberately chosen to NOT restate the Value Add
  strip's "Licensed Experts"/"Faith-Integrated Care" — team size,
  modality range, and tenure are all real facts that weren't shown
  anywhere else on the page yet. **Also set `business.founding_year =
  2006`** while in there — a real fact that had been sitting unset,
  which also now feeds `Organization` schema's `foundingDate` (verified
  live: `"foundingDate":"2006-01-01"` in the deployed JSON-LD), a small
  free win beyond just this section. Applied via the same tier-flip
  pattern as the prior sections (`founding_year` itself isn't
  trigger-gated, so that one write didn't need the flip).
- **Explanatory Paragraph and Featured Services are still
  unpopulated** — the `brandscript_*` fields are unset, and no Service
  Page has `featured_on_homepage` set yet, so Featured Services doesn't
  render. Counselor cards already renders (self-gates on >1 Counselor
  Profile page, no content to write for it). Each remaining section
  gets its own content pass and live check, same as the first four.
- **Structural revision + admin field reorder (2026-09-16)**, requested
  after reviewing the admin's page-copy editing screen against the live
  page order — see `local-business-site-template`'s CLAUDE.md for the
  full technical writeup (built there first, synced here). On this real
  site: **Guide now renders before the Plan** (was Plan-then-Guide);
  **Success and Failure no longer render as their own sections** —
  confirmed live that this site's Homepage had never had
  `storybrand_success`/`storybrand_failure` populated in the first
  place, so nothing was lost, only the now-dead admin fields were hidden
  for this page type; and the closing CTA gained a real
  **`cta_subheading`**, tested end-to-end with a throwaway edit (saved,
  confirmed via direct query, confirmed it rendered on the live built
  page) then left unset again since no real "why act now" reminder copy
  has been written yet — that's still open work, not done by this pass.
  Migration `0053_cta_subheading.sql` applied directly against this
  project's live database via `supabase db query --linked` (the
  established workaround here — `supabase db push` fails on this
  project's stale migration history). The admin's Focus keyword/Meta
  description fields now render first (before H1) for every page type
  on this site, and Homepage's own admin field order now matches this
  new render order exactly. `astro check` clean (0 errors).

## Linked existing staff logins to their own Counselor Profile page (2026-09-16)

Client request: every staff team member should be able to edit blog
posts, their own Counselor Profile page copy, and their own counselor
settings. **Turned out to require zero code or schema changes** — the
linked-counselor mechanism (`admin_users.linked_counselor_page_id`, the
`"linked counselor can update own page"` RLS policy, and
`enforce_content_permission()`'s linked-counselor carve-out) already
covers all three asks: blog CRUD is already open to any `staff` login
for their own posts regardless of linking (`0012_multi_user_roles.sql`),
and the live trigger (confirmed by reading the actually-deployed
function via `pg_get_functiondef`, not just the migration file — this
project has a real history of migration/live drift) already lets a
linked staff login touch `hero_subhead`/`hero_headline`/all 5
`storybrand_*` fields (page copy) plus `availability_status`/
`telehealth_available`/`modalities`/`license_number`/`education`/
`professional_title` (counselor settings) on their own page only. This
was purely a **data-linking task**: most of the real staff accounts on
this site just hadn't had `linked_counselor_page_id` set yet.

- **Checked every real `admin_users` row against the 5 real Counselor
  Profile pages.** `luke@freedomcounselingservices.org` and
  `sophiebfreedom@gmail.com` were already correctly linked (set up
  during earlier work). `staci@freedomcounselingservices.org` was an
  unambiguous match to Staci Harrub's page and had no link — linked her.
  `tony@freedomcounselingservices.org` is `owner`, not `staff` — the
  linked-counselor carve-out doesn't apply to (and isn't needed by) an
  owner login, so out of scope for this request. Rhonda Gore has a real
  Counselor Profile page but no `admin_users` login at all yet — nothing
  to link, not an "existing team member."
- **`kasie@freedomcounselingservices.org` (staff, invite still pending)
  doesn't match any of the 5 counselor names/slugs** — asked the client
  directly rather than guessing; confirmed to leave her unlinked for now.
  She still gets the blog access every `staff` login already has by
  default; she just has no Counselor Profile page to link to yet.
- **Verified this was a real, working grant, not just a data write that
  looked right** — the standard "don't touch the real client's own
  login" pattern: a throwaway Auth user + `admin_users` row
  (`role='staff'`, `linked_counselor_page_id` = Staci's real page id),
  used to run 3 real REST calls against her actual live page: a
  `hero_subhead` PATCH succeeded (200); an `h1` PATCH on the same page
  was rejected with the trigger's real `P0001` exception; a PATCH aimed
  at Luke Burgett's page matched zero rows via RLS. Reverted the one
  real test edit on Staci's page via the established
  `ALTER TABLE pages DISABLE/ENABLE TRIGGER pages_enforce_content_
  permission` pattern (a direct `service_role` write still has no real
  `auth.uid()`, so it needs the same trigger-bypass every other
  agency-authorized direct SQL write in this project uses) — confirmed
  the trigger was genuinely back on afterward
  (`pg_trigger.tgenabled = 'O'`), not just assumed. Test
  `admin_users` row and Auth user both deleted.

## Blog category dropdown fix (2026-09-16)

Client-reported: the Category field on `admin/blog.astro` wasn't
showing any options, making it impossible to pick a category before
publishing. See `local-business-site-template`'s CLAUDE.md ("Real bugs
found and fixed here") for the full technical writeup — the category
query only ever checked `page_type = 'Content Pillar'`, missing the
same `Service Hub` carve-out `BlogPost.astro`'s hub lookup already has.
This site's 8 category-bearing pages are **all** `Service Hub`, so the
query returned nothing.

- Fixed with `.in('page_type', ['Content Pillar', 'Service Hub'])` in
  place of the single `.eq(...)`.
- **Verified live**: a throwaway owner login confirmed all 8 real
  categories (Anxiety & Depression, Child & Teen, Christian/Faith-Based,
  Couples & Marriage, Family, Grief, Individual, Trauma & EMDR
  Counseling) now populate the dropdown on the New Post form,
  screenshot-confirmed. `astro check` clean (0 errors). Test login
  deleted after.

## Blog post slug typo: stray "blog/" prefix (2026-09-16)

Client-reported: `https://www.freedomcounselingservices.org
/repairing-after-a-fight/` 404'd. Diagnosis: this one post (published
2026-07-10) had `slug = 'blog/repairing-after-a-fight'` — a literal
`/` baked into the slug column — while every other one of this site's
10 real Blog Post rows has a bare slug with no prefix. The real,
working URL was `/blog/repairing-after-a-fight/`; the client (correctly,
by every other post's own pattern) expected `/repairing-after-a-fight/`.

- **First-pass diagnosis was wrong, and the client hitting the same
  404 again right after editing this exact post is what caught it** —
  see the follow-up entry directly below. The line below was reasoned
  from the *auto*-slugify path only (typing in the Title field); it
  missed that `savePost()`'s own save payload had a separate, unconditional
  `slug: \`blog/${slugify(slugField.value)}\`` template literal that
  re-prepended `blog/` on every save regardless of what the Slug field
  displayed. ~~Not a code bug~~ — see below, it was.
- **Original (incomplete) reasoning, kept for the record**:
  `admin/blog.astro`'s auto-slugify strips every non-alphanumeric
  character (including `/`) before hyphenating, so it could never have
  produced a literal slash *via that path*. Confirmed no other page's
  `copy`/StoryBrand fields/`internal_links` referenced the bad
  `/repairing-after-a-fight` path anywhere, and the blog
  index/related-posts cards already build their `href` straight from
  `page.slug` (`BlogPostCard.astro`), so internal navigation to this
  post was never broken — only a URL guessed/typed by pattern-matching
  the other 9 posts would 404. All still true — just not the whole
  story.
- **Fixed the slug** (`repairing-after-a-fight`, matching convention)
  directly on the live `pages` row — `page_type = 'Blog Post'` rows are
  exempt from `enforce_content_permission()` entirely, so no
  trigger-disable dance was needed for this one.
- **Added a redirect from the old URL**, since it had been live and
  potentially indexed for ~2 months —
  `astro.config.mjs`'s existing `redirects` map (already used for the
  Squarespace-migration URLs) now also covers `/blog/repairing-after-a-
  fight` → `/repairing-after-a-fight`. Same mechanism, same caveat this
  file already documents there: GitHub Pages can't serve a true
  server-side 301 on pure static hosting, so this renders as Astro's
  static meta-refresh + JS redirect page (with a `rel=canonical`
  pointing at the new URL) — weaker than a real 301 for search-ranking
  equity, but this post had no indexed ranking signal worth specially
  protecting (unlike the Squarespace migration's own indexed pages), so
  the standard mechanism was sufficient rather than needing a Cloudflare
  Redirect Rule.
- **Verified via a real local build**: `dist/blog/repairing-after-a-
  fight/index.html` renders the expected meta-refresh redirect with
  `canonical` pointing at `/repairing-after-a-fight`; `dist/repairing-
  after-a-fight/index.html` (the real post) builds correctly at the new
  slug. `astro check` clean (0 errors).

## Follow-up: the real cause was a save-time bug, and it recurred (2026-09-16, same day)

Client edited "Repairing After a Fight" and saved — the page 404'd
again immediately after. The slug fix above was real and correct, but
incomplete: it treated the bad slug as a one-off data typo instead of
tracing *why* saving the post through the admin would ever reproduce
it. See `local-business-site-template`'s CLAUDE.md ("Real bugs found
and fixed here") for the full technical writeup — this entry covers
what's specific to seeing it happen twice on this real post.

- **The actual bug**: `admin/blog.astro`'s `savePost()` had
  `slug: \`blog/${slugify(slugField.value)}\`` — an unconditional
  `blog/` prefix baked into **every** save, create or edit, regardless
  of what the Slug field showed on screen. `loadPostIntoForm()` (line
  306, still present, now a genuinely useful defensive strip rather
  than an unexplained one) strips a leading `blog/` when *displaying*
  a post for editing — so the field looked clean, the client changed
  nothing about the slug, saved, and `savePost()` silently re-added the
  prefix anyway. My first fix (directly editing the database) held
  until the very next save through this screen, which is exactly what
  happened.
- **Confirmed this site's other 9 blog posts were never touched by
  this bug** — all 9 share the identical `updated_at` timestamp from
  the original 2026-09-05 bulk seed, meaning none of them have been
  individually saved through `admin/blog.astro` since this line
  existed. "Repairing After a Fight" is the only post anyone has
  edited since, which is why it's the only one that broke — but any
  other post would break identically the moment it's next edited,
  until the code itself was fixed.
- **Fixed at the source**: removed the `blog/` prefix from the save
  payload entirely (`slug: slugify(slugField.value)`), and re-applied
  the slug fix on the live row a second time (now genuinely durable —
  a real edit-and-publish cycle through the admin was tested live
  afterward and the slug held).
- **Verified with the actual failure scenario, not just a database
  check**: a throwaway owner login opened "Repairing After a Fight"
  for editing, confirmed the Slug field showed the clean value, clicked
  Publish (matching the client's real flow — not Save Draft, which
  would have also changed the post's live status), and confirmed via a
  direct query that the slug stayed `repairing-after-a-fight` after the
  save rather than reverting. `astro check` clean (0 errors). Test
  login deleted after.

## Blog post Key takeaways never rendered anywhere (2026-09-16)

Client-reported: filling in "Key takeaways" on a blog post (used
already, e.g. "Repairing After a Fight" and "When Anxiety Feels Like a
Full-Time Job" both have real entries) had no visible effect on the
published post. See `local-business-site-template`'s CLAUDE.md ("Real
bugs found and fixed here") for the full technical writeup — the
`KeyTakeaways.astro` component already existed and was already
rendered by `ContentPillar.astro`/`ServiceHub.astro`, but
`BlogPost.astro` never imported or rendered it at all, so the field
was silently saving real data with nowhere to show it.

- Fixed by rendering `<KeyTakeaways items={page.key_takeaways} />`
  right after the byline/category line, before the article body — a
  scannable summary card a reader sees before deciding whether to read
  the full post, matching the request directly.
- **Verified live against this site's own real data**: "When Anxiety
  Feels Like a Full-Time Job" (3 real takeaways) now shows the card
  with all 3, screenshot-confirmed; "Grief Doesn't Follow a Schedule"
  (no takeaways entered) renders no card at all, confirming the
  empty-state stayed clean. `astro check` clean (0 errors), real build
  output checked directly for both cases before the browser pass.

## Counselors can now edit their whole page, not just their bio (2026-09-16)

Client-reported: counselors looking at their own Counselor Profile page
couldn't actually edit anything — every field showed a "Suggest an
edit" link instead. See `local-business-site-template`'s CLAUDE.md
("Linked counselor full page-copy access") for the full technical
writeup (built there first, synced here). Real explicit scope from the
client: **only `focus_keyword`, `meta_description`, and the H1 headline
stay locked — every other field, including the Hero image/headshot and
the Plan Steps/FAQs/CTA section, becomes fully self-service.**

- Migration `0054_linked_counselor_full_page_access.sql` applied
  directly against this project's live database via `supabase db query
  --linked`.
- **Live-verified against Luke Burgett's real page** using a throwaway
  linked-staff test account (not his real login): backed up his real
  field values first, then genuinely clicked both Save buttons (top
  StoryBrand/hero section and the newly-unhidden "Additional page
  elements" section) — both succeeded, confirmed via a direct query
  the writes landed, and diffed before/after to confirm the round-trip
  was byte-for-byte lossless (no accidental content change from
  testing). Separately confirmed via direct REST calls that `h1`/
  `meta_description`/`focus_keyword` are still genuinely rejected by
  the trigger, and that a different counselor's page is still
  unreachable via RLS. Test account deleted after.
- **Flagged, not built in this pass** — two other things visibly
  rendered on a Counselor Profile page that aren't yet self-service:
  the personal quote (`testimonial_quote`/`testimonial_author`,
  rendered by `CounselorQuote.astro`) lives on a different admin screen
  (Business info → Testimonials, owner/agency-only, no linked-counselor
  path today); and the clickable Specialty pills have no admin UI at
  all on any screen — each one needs matching against a real existing
  service page slug to link accurately, which this project has always
  treated as an agency judgment call rather than free self-editing (see
  CLAUDE.md's "Counselor Profile header card" section). Revisit either
  if the client wants counselors self-servicing those too.

## Counselor Profile admin reorder + CTA subheading lock (2026-09-16, same day)

Client asked for a table comparing Homepage's (recently reordered)
admin screen against Counselor Profile's — surfaced two real
mismatches (Hero image buried near the bottom, Plan Steps out of
order) plus a real rendering gap (`cta_subheading` collected but never
shown on the actual page). See `local-business-site-template`'s
CLAUDE.md ("Counselor Profile admin reorder...") for the full technical
writeup — this entry covers what's specific to this real site.

- Migrations `0055_lock_cta_subheading_for_counselors.sql` and
  `0056_linked_counselor_can_suggest_edits.sql` both applied directly
  against this project's live database.
- **`CounselorProfile.astro`'s CTA now renders `cta_subheading`** — it
  never had before. Turned out to be a sitewide gap, not unique to this
  page type: all 11 non-Homepage CTA-bearing templates were fixed in
  the same pass (see the template writeup).
- **`cta_subheading` is now locked for a linked-counselor session
  specifically** (client decision) — Luke/Staci/Sophie can still edit
  `cta_heading`/`cta_button_text` freely, but `cta_subheading` shows
  locked with a "Suggest an edit" link, same as Focus keyword/Meta
  description/H1.
- **A real, previously-undiscovered bug found while verifying this on
  this real site**: the "Suggest an edit" submission flow has never
  actually worked for a linked-counselor session — clicking Submit
  returned a raw RLS error. Not something today's change introduced;
  it's been broken since the linked-counselor feature itself was
  built, just never caught because no prior pass clicked all the way
  through a real submission. Fixed by `0056` — verified with a real
  throwaway linked-counselor session against Luke Burgett's real page:
  a submission failed with the RLS error before the fix, then
  genuinely succeeded after, confirmed via a direct query finding the
  real row. A suggestion aimed at a different counselor's page was
  confirmed still rejected. Test data deleted after.
- **Verified the reorder live via direct DOM inspection** (not just a
  screenshot): confirmed the exact target sequence — Hero image now
  sits right after Hero subheading (was buried near "Additional page
  elements"), Plan steps now sits between We Understand and The Full
  Picture (was after Why It's Worth Acting Now). `astro check` and a
  real `npm run build` both clean.

## Counselor Profile StoryBrand rebuild (2026-09-16, same day)

Same-day follow-up: comparing the reordered admin screen against
Homepage's own rebuilt structure led directly to "just rebuild
Counselor Profile the same way." See `local-business-site-template`'s
CLAUDE.md ("Counselor Profile StoryBrand rebuild") for the full
technical writeup (planned via a formal Plan Mode pass, built and
verified there first) — this entry covers what's specific to this real
site.

- Migrations `0057_counselor_profile_storybrand_fields.sql` and
  `0058_video_uploads_bucket.sql` both applied directly against this
  project's live database — including the first-ever
  `file_size_limit`/`allowed_mime_types` bucket columns used in this
  codebase, confirmed applying cleanly by reading the `site-videos`
  bucket row back directly afterward.
- **Real content check before removing anything**: queried all 5 real
  counselor rows before this pass — `storybrand_success`/
  `storybrand_failure` were null or empty string on every one, so
  removing "What's Possible"/"Why It's Worth Acting Now" from the live
  page lost nothing real. Every 5 counselors already had real
  `testimonial_quote`/`testimonial_author` populated, so the new quote
  field is exercising real production data from the moment it ships,
  not an empty state.
- **Video upload tested against the real Storage endpoint** (this
  session's browser tools can't drive an actual file picker) using a
  throwaway linked-counselor session tied to Luke Burgett's real page:
  a real upload succeeded and its public URL was reachable; a
  wrong-MIME-type file was rejected with a real `415`; an oversized
  (210MB) file was rejected with a real `413` — both enforced by the
  bucket's own constraints. A real `npm run build` confirmed the
  uploaded file's URL renders as a genuine `<video>` element on Luke's
  actual built page, not the plain-link fallback.
- **The two real trigger gaps found during planning
  (`testimonial_quote`/`testimonial_author` and the 6 Homepage-only
  columns being silently blocked for a linked-counselor session) were
  proven real on this exact site, not just fixed on faith** — a save
  from a throwaway linked-counselor session genuinely succeeded
  post-migration, confirmed via direct query against Luke's real row.
- **Regression-checked**: confirmed the `cta_subheading` agency-lock
  from the same-day prior pass still rejects a linked-counselor
  session's direct PATCH after this rebuild.
- All test data (Storage files, `admin_users` rows, Auth users)
  deleted after; Luke Burgett's real page content confirmed
  byte-for-byte back to its original values via a follow-up build
  showing zero test artifacts. `astro check` and a real `npm run build`
  against this site's live data both clean.

## Removed the arch marker above H2/H3 body-copy headings (2026-09-16)

Client-requested: `global.css`'s "Visual Design Brief" arch motif shows
up at 4 distinct scales — a small marker above every `.prose h2`/`h3`
heading, the arch photo-crop on Hero/counselor headshots
(`.hero-photo-crop`/`.avatar-crop`), a small notch where the CTA band
meets LeadMagnet's ink band, and a low-opacity footer watermark. The
request was specifically about the heading marker — removed only
`.prose h2::before, .prose h3::before` (and its own now-stale
cross-references in two nearby comments); the photo crops, seam notch,
and footer watermark are untouched, still real and visible.

This is Freedom-specific brand CSS (the Visual Design Brief is this
client's own design system, not shared template styling), so no
`local-business-site-template` sync applies here — same category as
`global.css`'s `@theme` color/font tokens already being excluded from
template→client syncs.

- **Verified live**: computed `::before` style on every real `.prose
  h2`/`h3` on Luke Burgett's page now returns `content: none` (the
  default — no rule applies), confirmed via direct DOM inspection, not
  just a screenshot (this session's Browser pane screenshot capture has
  had an unrelated blank-render glitch). Confirmed `.avatar-crop`'s own
  border-radius is untouched (headshot still shows the arch crop) and a
  visual screenshot of "Who Luke works with" shows the heading now
  sitting flush with no marker above it. `astro check` (0 errors) and a
  real `npm run build` both clean.

## Counselor card grids: drop Modalities, add Specialties, recolor Telehealth (2026-09-17)

Client-requested, built in `local-business-site-template` first (see
that repo's CLAUDE.md for the full technical writeup) then synced here.
Training & Modalities pills were making the homepage's "Meet Our
Counselors" cards and the `/counselors` overview page's cards too tall
— both now omit modalities entirely (still shown on each counselor's
own profile page, unchanged); `/counselors`' cards additionally gained
real Specialty pills in modalities' old spot (the client's own explicit
ask for that page specifically). The Telehealth pill was recolored to a
light maroon wash, clearly distinct from the tan Training &
Modalities/In-Person pill color it used to share exactly.

- **Verified live against this site's real 5 counselors**: confirmed
  zero modalities text anywhere on Homepage's or `/counselors`' cards;
  confirmed `/counselors` now shows each counselor's real specialty
  pills (Tony's, Rhonda's, Staci's, Luke's, Sophie's — all real,
  already-populated data, not a synthetic test) with zero nested `<a>`
  tags inside any card (the real risk `linkable={false}` exists to
  prevent, given every card here is itself one big link to the
  counselor's profile page); confirmed Luke's own profile page still
  shows his real modalities, untouched. `astro check` (0 errors) and a
  real `npm run build` against live data both clean.

## Hero overlay style (built 2026-09-04)

A second `Hero.astro` layout — full-bleed background image with a
tintable color/opacity overlay for legibility, H1/subhead on top of it,
and (when the page has one) its `aside` form rendered as a frosted-glass
card beside the text instead of the default side-by-side image/form
split. First requested for Freedom Counseling Services' homepage, from a
reference screenshot of a comparable real site; built as a real per-page
opt-in rather than hardcoded to Homepage, since nothing about the layout
is homepage-specific.

- **`pages.hero_style` (`'default' | 'overlay'`, `0030_hero_overlay_style
  .sql`), defaulting to `'default'`** — every existing page on every
  existing client site keeps today's exact layout unless a page
  explicitly opts in. **Never available on `'Counselor Profile'` pages**
  — that page type doesn't use `Hero.astro` at all (it has its own
  header card; see the Counselor Profile header card section above), so
  `admin/content.astro` hides the whole "Hero layout" control block for
  that `page_type` rather than showing a setting with no effect.
- **`hero_overlay_color`/`hero_overlay_opacity` get real DB defaults** (a
  dark neutral tint at 50%), not left null — this is a technical
  rendering default, not invented business content, so a page is fine to
  inherit it without an admin ever having touched it; a `<input
  type="color">` + `<input type="range">` pair in `admin/content.astro`
  let an admin tune both live once "Full-width image with color overlay"
  is selected.
- **`Hero.astro`'s overlay mode only actually renders once a real image
  is on file** — `isOverlay = style === 'overlay' && !!imageUrl`. A page
  that picked the overlay style but hasn't set a hero image yet falls
  back to the plain default layout rather than showing a broken empty
  tinted band; `Homepage.astro` computes the identical condition once
  itself (`isOverlayHero`) so the aside form's field set/styling can't
  drift out of sync with what `Hero.astro` actually decides to render.
- **The image and the `aside` slot were mutually exclusive before this
  (`showAside = !imageUrl && Astro.slots.has('aside')`) — overlay mode
  needed both at once**, so `Hero.astro` now branches into two full
  layouts (`isOverlay ? (...) : (...)`) rather than trying to thread one
  shared markup block through both cases; the default layout's markup is
  untouched, copy-pasted as-is into its own branch, specifically so
  nothing about existing pages' rendering could regress from
  restructuring the conditionals around it.
- **No separate CTA button when the form is already visible, in either
  layout** — overlay mode reuses the exact same `showAside`-based
  suppression the default layout already had (`ctaText && !showAside`),
  not a new rule. The form itself is the CTA, per the original ask.
- **`LeadGenerator.astro`'s `embedded` prop used to conflate two
  different things: card-vs-section wrapper styling, and which fields
  show (phone/message dropped).** The overlay style's reference
  screenshot wanted a card (not a full-width section) that *still* shows
  every field — a combination the old single `embedded` boolean couldn't
  express. Split into `embedded` (wrapper/tag only) and a new `compact`
  prop (field set only, `compact = embedded` by default so every
  existing call site keeps its exact current behavior without being
  touched) plus a new `frosted` prop (translucent `bg-white/70
  backdrop-blur-md` card instead of solid white, only meaningful when
  `embedded` is true). `Homepage.astro` passes `compact={!isOverlayHero}
  frosted={isOverlayHero}` — default style unchanged, overlay style gets
  the full-fields frosted card.
- **Two full-fields forms on one homepage (hero + bottom-of-page) is not
  an SEO or duplicate-content issue** — raised directly by the client
  before building this. Google's duplicate-content signals concern
  substantive *text* content duplicated across separate URLs, not a UI
  widget repeated within a single page; this is a normal, common
  conversion pattern (top for quick converters, bottom for scrollers).
  The one real technical trap — two forms sharing an `id` — was already
  avoided years earlier in this project (`LeadGenerator.astro` uses
  `.lead-form`/`querySelectorAll`, not `getElementById`, specifically
  because it can render more than once per page; see the real-bugs list
  above).
- **`admin/content.astro`'s hero image field only ever supported direct
  upload — no Unsplash search**, unlike `admin/blog.astro` and
  `admin/lead-magnets.astro`. Fixed as part of this pass (needed either
  way, since the overlay style leans on the hero image existing and
  looking good) by wiring in the same shared `UnsplashSearchModal.astro`
  + `initUnsplashSearchModal()` pattern — the third reuse of that pair,
  exactly what its own code comment anticipated. **Its trigger button's
  id is hardcoded (`search-unsplash-button`) inside `initUnsplashSearchModal`
  itself, not parameterized** — reusing it means the button must use
  that exact id, not a page-specific one; got this wrong on the first
  pass (used a prefixed id) and the modal silently never opened until
  fixed.
- **A quieter, second real bug on the same field, same shape as this
  file's other "populated but not rendered" entries**: `admin/content
  .astro`'s image save payload only ever wrote `{ url, alt }` — never
  `creditName`/`creditUrl` — even though `ImageSlot` has always supported
  them and `OptimizedImage.astro` has always rendered the attribution
  link when present. Any hero image ever selected through this admin
  screen (as opposed to seeded directly via SQL/REST) would have silently
  lost its Unsplash attribution on save. Fixed alongside adding the
  search picker, tracking `uploadedImageCreditName`/`uploadedImageCreditUrl`
  the same way `admin/blog.astro` already does and including them in the
  saved `images.hero` object whenever both are present.
- **`hero_style`/`hero_overlay_color`/`hero_overlay_opacity` had to be
  added to `enforce_content_permission()`'s existing hero_subhead/copy/
  images tier check, not left ungated** — the admin UI bundles them
  under the same "Hero image" field group (a hero layout choice is
  closely tied to the hero image itself) for a restricted-tier owner,
  but that grouping is only real if the *trigger* enforces it too; the
  UI hiding a control is not enforcement on its own (see this file's
  standing rule on that, established back in Phase 4's original
  content-permission work). Caught and fixed before deploying, not after
  — before, this would have been silent UI-only theater, exactly the gap
  this trigger exists to close everywhere else.

## Hero image focal point (built 2026-09-05)

`pages.hero_image_focal_y` (`'top' | 'center' | 'bottom'`, default
`'center'`, `0031_hero_image_focal_point.sql`) biases `Hero.astro`'s
`object-fit: cover` crop toward the top or bottom of the source photo,
mapped straight to Tailwind's `object-top`/`object-center`/`object-bottom`
utilities. Applies in both Hero layouts (default and overlay) — it's a
property of the image, not the layout choice.

- **The real bug this fixes isn't "the crop isn't centered" — it already
  was.** A plain centered crop centers on the *frame*, not the *subject*.
  Found on Freedom Counseling Services' real homepage hero photo: a
  father carrying his son on his shoulders, composed with the subjects in
  the lower two-thirds of the frame and a large empty sky filling the top
  third (a normal, deliberate photographic composition choice — headroom,
  rule-of-thirds). A frame-centered crop under `object-fit: cover`
  removes equal amounts top and bottom *of the frame*, which on this
  photo means clipping into the subjects while barely touching the empty
  sky — exactly the "subject too far down, bottom clipped" symptom the
  client reported. No CSS default fixes this, because the browser has no
  way to know where the subject actually is; only a per-image adjustment
  can.
- **A per-page setting, not a one-off fix for this one photo** — any
  future client's photo with an off-center subject hits the identical
  problem, and demanding "only pick photos with the subject exactly
  centered" is an unreasonable constraint on real photography. Same
  reasoning as the overlay color/opacity controls: build the reusable
  capability once a real instance of the problem shows up, rather than
  patching the one client.
- **Added to `enforce_content_permission()`'s tier-gated group from the
  start**, not as a follow-up fix — `hero_overlay_color`/
  `hero_overlay_opacity`/`hero_style` needed a follow-up commit for this
  exact thing the day before (see "Hero overlay style" above); the fix
  there was to remember it this time, not repeat the gap.
- **`admin/content.astro`'s "Image focal point" selector sits next to
  "Hero layout"**, inside the same `#content-hero-style-wrap` block —
  same visibility rule (hidden entirely for `Counselor Profile` pages,
  which don't use `Hero.astro`) and same tier-gating, since it's edited
  in the same place as the image itself. Plain-language option labels
  ("Keep the top of the photo visible" / "Keep the bottom of the photo
  visible"), not CSS terminology — a non-technical client needs to
  reason about "which part of my photo matters," not `object-position`
  keyword semantics, which are easy to get backwards even for someone
  who does know CSS (`object-position: bottom` keeps the *bottom* of the
  image visible by cropping the *top* — the option label says the effect
  directly rather than the mechanism).

## Real webfont loading is data-driven, not a per-client file edit (`business.google_fonts_url`, built 2026-09-07)

`BaseLayout.astro` used to have no webfont loading at all — the two real
clients built on this template so far (Counselor Marketing Co., Freedom
Counseling Services) each independently hand-wrote the same `<link
rel="preconnect">`/font `<link>` pair straight into their own copy of
`BaseLayout.astro` to load their real brand font(s), since the template's
placeholder version relies on the OS system-font fallback. Same few lines,
reinvented per client, on a file that's otherwise meant to be identical
across every site (see the real-bugs list's `OptimizedImage.astro` entry
for what happens when a real template fix can't reach a client repo whose
copy of a file has silently diverged for an unrelated reason — this was
the same shape of problem, just self-inflicted instead of a missed sync).

- **`business.google_fonts_url`** (nullable `text`,
  `0033_google_fonts_url.sql`) holds the exact Google Fonts CSS2 URL
  (`https://fonts.googleapis.com/css2?family=...&display=swap`) for a
  client's real brand font(s) — set once during the design-direction phase,
  alongside `brand_colors`/`brand_fonts`, the same way as any other content
  write (service_role key, see `supabase-technical-setup.md`). `null` means
  no webfont — falls back to the OS system font, same as any other unset
  optional field.
- **Storing the full URL rather than deriving one from `brand_fonts`'s font
  names** sidesteps encoding which weights/optical sizes each client's
  fonts actually need, which is exactly what varies client to client (CMC:
  `Inter:wght@400;500;600;700;800;900` alone; Freedom Counseling:
  `Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600` paired with the
  same Inter weights) — a derived-from-name approach would need its own
  per-font weight table for no real benefit over just storing the URL a
  human already has after picking the fonts on Google Fonts.
- **`BaseLayout.astro` now needs zero per-client changes for fonts** —
  it renders the preconnect + stylesheet tags itself whenever
  `business.google_fonts_url` is set. This closes off font loading as a
  source of future per-client `BaseLayout.astro` drift; `global.css`'s
  `@theme` color tokens remain the one genuine, intentional per-client
  divergence in this file's file-level exclusion from a future template
  `rsync`.
- **CMC and Freedom Counseling's own hand-written font `<link>` tags were
  removed from their `BaseLayout.astro` copies and replaced by setting
  `google_fonts_url` on their `business` row instead** — both sites now
  match the template's `BaseLayout.astro` byte-for-byte, verified via
  `diff`, not just "looks the same" from the rendered page.

## StoryBrand section-by-section copy editing (built 2026-09-07)

`admin/content/page-copy.astro`'s single flowing "Page copy" box is now
split into 5 separate StoryBrand fields for the 3 page types short/compact
enough that the whole page is basically one pass through the StoryBrand
arc — `Homepage`, `Service Page`, `Counselor Profile`
(`STORYBRAND_SPLIT_PAGE_TYPES`, `src/lib/pages.ts`) — so a client can
change just the section that needs changing instead of hunting through
one long text field. Each field ships with real instructional copy (in
`RichTextEditor`'s `helpText` prop) explaining what StoryBrand part it
maps to and what to actually write there, sourced from
`storybrand-framework.md`'s own elicitation questions but rewritten for
someone filling out a form, not a copywriter.

- **`Content Pillar` and `Service Hub` were deliberately excluded**, even
  though `page-types.md` calls both "Full tier" alongside the 3 split
  types. Both are long-form (1,800+ words), TOC-organized informational
  content — forcing a rigid 5-beat sales narrative onto that shape risks
  reading as promotional rather than helpful, a real SEO/E-E-A-T risk for
  pages meant to rank on informational intent, not just a style
  preference. Confirmed this wasn't a guess: queried both live client
  sites directly — Freedom Counseling (a real counseling practice) has
  **zero** `Service Page` or `Content Pillar` rows at all; every one of
  its 8 real service pages is `Service Hub`. CMC (a non-counseling
  business) has the opposite pattern — real `Service Page` and `Content
  Pillar` rows, zero `Service Hub`. `Service Hub` **is** `Content
  Pillar`'s full feature set plus a few bolted-on conversion pieces (see
  its own section above), so the same reasoning against splitting
  `Content Pillar` applies to it directly.
- **The 5 fields map onto the 4 wireframe sections in
  `storybrand-framework.md` that didn't already have a dedicated
  column** — Plan already has `plan_steps`, Guide's Authority already has
  `testimonial_quote`/`concerns`, the Direct CTA already has
  `cta_heading`/`cta_button_text`:
  - `storybrand_problem` ("The Problem") → wireframe section 3
    (Stakes/Problem)
  - `storybrand_guide_empathy` ("We Understand") → wireframe section 4's
    Empathy **and** Authority halves combined — the original wireframe
    bundles Empathy + Authority into one "Guide" section, so credential/
    case-study/"I built X" proof belongs here too, not split out
  - `storybrand_pitch` ("The Full Picture") → wireframe section 6
    (Explanatory paragraph)
  - `storybrand_success` ("What's Possible") → wireframe section 7
    (Success vision)
  - `storybrand_failure` ("Why It's Worth Acting Now") → wireframe
    section 8 (Failure/stakes reminder)
- **Joins the same tier-gated group as `hero_subhead`/`copy`/`images`** in
  `enforce_content_permission()` (`0034_storybrand_sections.sql`) — these
  5 columns carry the same brand-voice/SEO-sensitive narrative content
  `copy` used to carry for these page types, so they need the same
  server-side enforcement, added from the start rather than as a
  follow-up fix (see the hero-overlay/focal-point sections above for what
  happens when this step gets missed).
- **Homepage/ServicePage/CounselorProfile.astro render each field as its
  own conditional `<Section>`**, only when that field has content — no
  default heading is forced (matching how `copy` never had one either),
  so a copywriter's own `##`/`###` headings inside the field carry
  through exactly as before. `plan_steps`/`FAQ`/`Testimonial`/
  `FeatureGrid`/`CTA` stay in their existing template positions relative
  to the 5 new sections (Problem → Guide Empathy → existing Authority
  elements → Plan → Pitch → Success → Failure → FAQ → CTA).
- **"Additional page elements" — plan_steps/faqs/concerns/cta_heading/
  cta_button_text are now editable in the admin for the first time**,
  built in the same pass since they were a real, glaring gap found while
  building this: all 5 columns already existed and were already rendered
  by the public templates, but **no admin screen had ever exposed any of
  them** — only the agency could set them, directly via Supabase. Not
  tier-gated (same "safe on every tier" category as Testimonials — none
  of these 5 columns are in `enforce_content_permission()`'s check), so
  this gets its own always-on save button, shown per-page-type via
  `PLAN_STEPS_PAGE_TYPES`/`FAQS_PAGE_TYPES`/`CONCERNS_PAGE_TYPES`/
  `CTA_PAGE_TYPES` in `page-copy.astro` — **sourced by grepping every
  `src/templates/*.astro` file for these exact column names, not derived
  from `page-templates.md`**, since that doc had already drifted from
  the actual code on at least one of these (it doesn't mention `Content
  Pillar` rendering `FAQ`, even though the real-bugs list above documents
  that fix landing). A generic `createItemListEditor()` factory (add/
  remove/collect rows) is instantiated 3 times for `plan_steps`/`faqs`/
  `concerns` rather than hand-rolling near-identical markup/JS 3 times.
- **Existing live content on both Freedom and CMC was migrated by hand,
  not auto-split** — read every existing `Homepage`/`Service Page`/
  `Counselor Profile` row's `copy` (6 pages on Freedom, 9 on CMC) and
  manually re-distributed each real paragraph into whichever of the 5
  fields it actually matched, using a consistent rule (diagnostic "why
  generic X doesn't work" content → Problem; genuine customer-psychology/
  understanding content and any credential/case-study proof → Guide
  Empathy; concrete deliverables/approach explanation → Pitch), rather
  than attempting any automatic paragraph-splitting heuristic. **Left a
  field genuinely blank rather than inventing content to fill it** — several
  pages on both sites have no distinct Success-vision or Failure-stakes
  paragraph in their original copy, and those fields were left null
  rather than fabricated. Freedom's `Website Design` page's "What happens
  next" paragraph had an explicit "first... then... then..." sequence
  clean enough to extract into real `plan_steps` data instead of leaving
  it as flowing prose — this is the only page where prose was restructured
  into a new structured field during migration; every other page's
  `plan_steps`/`faqs`/`concerns` were left exactly as they already were
  (mostly empty, since nothing had ever populated them before this pass).
  `copy` was set to `null` on every migrated page once split, rather than
  left as stale, unread duplicate content.
- **`webpage-copywriter`'s `storybrand-framework.md`/`page-types.md`/
  `SKILL.md` and `site-structure-planner-supabase`'s Content Sync step
  were all updated in the same pass** so future pages get authored
  directly into these 5 fields instead of one blob — `copy.md` for these
  3 types now gets written as 5 clearly `##`-labeled sections in a fixed
  order, and Content Sync splits them into the matching columns
  (`storybrand_problem`/`storybrand_guide_empathy`/`storybrand_pitch`/
  `storybrand_success`/`storybrand_failure`), leaving `copy` itself
  `null` for these 3 types.

**Backlogged, not yet decided (raised 2026-09-07, user wants to think it
over before committing)**: a per-section **visual layout selector** —
for each of the 5 StoryBrand fields (plus `hero_style`, retrofitted into
the same picker UI instead of its current plain `<select>`), let the
editor choose from a few named layout options, each shown as a small
wireframe-style preview (not a real mockup) rather than a bare text
label. Key decisions worked through in that conversation, to pick back
up when this gets built:

- **One small shared library of layout archetypes, not 6 independent
  option sets per section.** Proposed starting set: "Plain" (today's
  centered/left-aligned text — the default), "Split" (text beside a
  supporting visual element), "Callout" (text inside a bordered/tinted
  emphasis block), "Accent" (text beside an oversized pull-quote-style
  element). Every section (Hero included) picks from this same set —
  cheaper to build than bespoke options per section, and more
  consistent with "visual rhyming" (`counseling-website-designer`'s own
  core technique — see below) than 6 different vocabularies would be.
- **Deliberately motif-agnostic wireframes, not accurate per-client
  previews.** `counseling-website-designer` (the standalone design-brief
  skill, `~/.claude/skills/counseling-website-designer/`) produces one
  *bespoke* visual system per client — 4 curated systems, each with its
  own signature motif (an arch, a rule+eyebrow, an organic blob, circular
  frames) meant to recur in every hero/section-intro/card/divider on that
  specific site. A wireframe preview that's fully accurate to a given
  motif would need its own version per system (4x the build for every
  layout option) — recommended instead: generic composition-only
  wireframes (box/text arrangement, no arch shapes or blobs baked in),
  letting each site's own CSS render the actual brand skin on top. Real
  tradeoff (less preview fidelity) accepted deliberately for buildability
  — revisit only if a client's actual motif turns out to matter enough
  in practice that generic previews feel misleading.
- **Recommended v1 stays photo-free.** None of the 5 StoryBrand fields
  have an image slot today — a "Split" archetype needing a real photo
  per section means 5 new image uploads per page on top of the hero
  photo, which is a real burden to ask of an already-busy client. Treat
  an image-inclusive variant as a later addition only if there's real
  demand, not a v1 requirement.
- **Per-page, not site-wide** — different pages' Problem sections
  genuinely vary in length/shape even within one page type, and a rigid
  sitewide layout can look awkward on an outlier page. Keep the option
  set small (3-4, not 8) so any per-page combination still reads as one
  family, protecting the "recurring pattern" that visual rhyming depends
  on even with per-page variation allowed.
- **Tier-gate it the same as the other copy fields** (agency always,
  full-tier owner otherwise) rather than exposing it on every plan — a
  restricted-tier client casually flipping layouts without design
  judgment could hurt visual consistency more than a copy edit would.
- **Content Pillar/Service Hub stay out of scope** — both have only one
  flowing `copy` field, no discrete sections to attach a layout choice
  to.
- Still open when this gets picked back up: does the proposed 4-archetype
  set actually hold up, and is tier-gating + per-page + photo-free all
  still the right call once there's a concrete UI to react to.

## SEO Insights dashboard (target keywords, rank tracking, content/competitor gaps — built 2026-09-17)

The Mangools-backed "Tier 3 — search rankings" dashboard tier this
file's "Client dashboard" section already backlogged, built after CMC
connected the Mangools MCP server. See `local-business-site-template`'s
CLAUDE.md for the full design reasoning and technical writeup (built
there first, synced here as the first real instance) — this entry
covers what's specific to this real site.

- **Migration `0059_seo_insights.sql`** applied directly against this
  project's live database via `supabase db query --linked` — including
  a real bug caught before it landed: the first draft's `unique
  (lower(keyword))` table constraint isn't valid Postgres (a table-level
  `unique` can't reference an expression), only caught by actually
  running it against this live project. Fixed with a real `create
  unique index` instead before syncing.
- **`refresh-seo-rankings` deployed and `SEO_CRON_SECRET` set** — curl-
  verified live: a wrong secret is rejected (401), the real one falls
  through correctly to a graceful "Mangools is not configured" 500
  since `MANGOOLS_API_KEY` isn't set yet.
- **RLS verified directly via REST against this real database**: anon
  key rejected on all 3 new tables; a throwaway owner session reads
  everywhere but has zero write path anywhere (silent no-op on
  `target_keywords` UPDATE/DELETE, a hard rejection on inserting a rank
  snapshot); a throwaway agency session gets full CRUD on
  `target_keywords`. A real browser pass (throwaway owner/agency/staff
  logins, two seeded test keywords — one matching the real "Couples &
  Marriage Counseling" page's `focus_keyword`, one not) confirmed the
  content-gap list, the "page targeting it" link, the agency Add/Edit
  flow, the owner's fully controls-free view, and the staff redirect
  (both on fresh login and on direct navigation to the URL) all work
  exactly as designed. All test data deleted afterward.
- **Everything above was actually finished the same day**, and doing it
  for real immediately surfaced genuine endpoint bugs no amount of
  reading Mangools' docs alone had caught — see
  `local-business-site-template`'s CLAUDE.md ("Real endpoint corrections
  found the moment this went live") for the full technical story (a
  SerpWatcher tracking covers a whole domain, not one keyword, fixed via
  `0060_seo_insights_mangools_ids.sql`; the gap-analysis endpoint path
  and its response's actual field names were both wrong versus what the
  docs said; Mangools enforces an undocumented 5-competitor-domain cap).
  This entry covers what's specific to this real site.
- **`MANGOOLS_API_KEY` set.** `business.mangools_location_id` resolved
  to Mangools' real "Louisville, Kentucky, United States" city-level id
  (`1017825`, via `mangools_search_locations` — not the "Old Louisville"
  neighborhood-level id also returned, since Freedom serves the whole
  metro plus Southern Indiana telehealth). `business.website_domain` set
  to `freedomcounselingservices.org`.
- **Real competitor domains set** (`business.seo_competitor_domains`),
  pulled live via `siteprofiler_find_competitors`, not guessed: 12 real
  competitors found, filtered down to genuine local counseling
  practices (excluding `psychologytoday.com` — that's the directory
  Freedom is itself listed on, not a rival practice) and 3 ambiguous
  domains left out rather than assumed. Final 5 (Mangools' real cap):
  `carmenscounseling.com`, `louisvillechristiancounseling.org`,
  `louisvillegracepsychological.com`, `laurahopecounseling.com`,
  `northsprings.org` (client's own addition) — `thriveworks.com` and
  `revivecounselingwellness.com` cut using the real SiteProfiler overlap
  scores from the original research, with the one genuine tie put back
  to the client rather than broken arbitrarily.
- **The weekly Cron job registered directly via SQL**
  (`cron.schedule(...)` + `net.http_post(...)`, `pg_cron`/`pg_net` were
  already enabled on this project from the nurture-email cron), not the
  Supabase dashboard — every Monday 13:00 UTC, jobname
  `refresh-seo-rankings-weekly`. Verified alongside the existing
  `send-nurture-emails-daily` job, same `net.http_post` + `Authorization:
  Bearer <secret>` pattern.
- **A real end-to-end run landed real data**: 105 real
  `keyword_gap_snapshots` rows from the 5 real competitor domains above
  — left in place as this feature's real first data point, not deleted
  as test data. Top result: `louisvillegracepsychological.com` ranks for
  "cognitive behavioral therapy for anxiety" (168,000 monthly searches)
  and "marriage counseling near me" (70,500), neither of which
  Freedom's own site currently targets.
- **The real keyword-curation session happened the same day** — see
  `local-business-site-template`'s CLAUDE.md ("Keyword curation session
  #1") for the full technical writeup. 48 real `target_keywords` rows
  (22 of Freedom's own existing focus keywords + 26 diversified new
  opportunities across all 5 counselors' actual specialties, not just
  couples/marriage), one real SerpWatcher tracking created
  (`6aac3413751b76cad256399e`, mobile platform given how many are "near
  me" queries), all 48 wired to their real `mangools_tracked_keyword_id`
  — confirmed zero unmapped rows via direct query. This same session is
  also what caught the tracking-stats endpoint's real field names
  (`stats.keywords[]`, `_id`, `rank.last`), fixed the same day.
  `keyword_rank_snapshots` will populate once Mangools finishes its
  first crawl of the new tracking (~20 min from creation) and the
  weekly cron next runs.

## Content Planning & Management screen (built 2026-09-17)

A workflow layer on top of the SEO Insights data — see `local-
business-site-template`'s CLAUDE.md ("Content Planning & Management
screen") for the full design and both real bugs found (a view-
stacking bug on role switch, and a `.closest()` selector bug in the
staff "Save notes" handler — both fixed the same day, live-verified
against a real database check after each fix, not just trusted from
the UI). This entry covers what's specific to this real site.

- Migration `0061_content_plan.sql` applied directly against this
  project's live database via `supabase db query --linked`.
- RLS verified live: 4 throwaway accounts (owner, agency, 2 staff)
  confirmed full CRUD for owner/agency, a strictly scoped
  status/notes-only update for an assigned staff session, and zero
  visibility for an unrelated staff session — all test data deleted
  after.
- Live browser pass confirmed the real "+ Plan it" flow from SEO
  Insights, the owner/agency board's Edit modal, and the staff
  assignment view all work end to end against this real project,
  including confirming the notes-save fix actually persists via a
  direct query, not just the UI showing "Saved."

## Content Plan: real keyword display, and a "Draft blog post" hand-off (built 2026-09-17)

See `local-business-site-template`'s CLAUDE.md ("Content Plan: real
keyword display, and a 'Draft blog post' hand-off") for the full design
and both real bugs this pass found (the board's mislabeled Keyword
column; `admin/blog.astro`'s insert path never returning the new row's
id, meaning a second Publish click on a fresh post would have silently
duplicated it). This entry covers what's specific to this real site.

- Migration `0062_content_plan_keyword_and_staff_link.sql` applied
  directly against this project's live database. The 10 real content
  plan items already on this site were backfilled with their correct
  keyword via a real join against `target_keywords` — needed the usual
  `ALTER TABLE ... DISABLE/ENABLE TRIGGER` dance for a direct-SQL
  session with no real `auth.uid()`, confirmed genuinely re-enabled
  afterward via `pg_trigger.tgenabled`.
- Full real browser pass against this live project, both as a throwaway
  agency session and a throwaway staff session assigned to a separate
  test idea — confirmed the hand-off, the closed-loop status/
  `linked_page_id` update, and (the specific case `0062`'s trigger
  change exists for) that a staff session's own `linked_page_id` write
  actually succeeds.
- One of the two test posts was genuinely published during this pass
  (a real rebuild ran while it was briefly live) — both test posts and
  both test `content_plan_items` rows were deleted afterward, and a
  second real rebuild was triggered specifically to remove the
  published test post from the live site again, confirmed via a direct
  fetch of its real URL returning "Page Not Found."

## Generating a logo from a CSS wordmark

If a client's brand is wordmark-only (explicitly no pictorial icon mark)
and there's no design tool available, this worked well and is worth
reusing rather than leaving `business.logo_url` empty:

1. Build a standalone HTML file reproducing the exact wordmark CSS (real
   font via Google Fonts `@import`, same weight/color/tracking as the
   live site) on the brand's neutral background color.
2. Serve it locally (`python3 -m http.server`) — a `file://` preview
   sandboxes out external font requests, so it won't render the real
   font.
3. Rasterize with headless Chrome: `"/Applications/Google Chrome.app/
   Contents/MacOS/Google Chrome" --headless=new --window-size=512,512
   --screenshot=logo.png <url>` — a square PNG comfortably clears
   Google's 112×112 minimum and square-aspect recommendation for the
   Logo structured data feature.
4. Upload to the same Supabase Storage bucket as other client images, set
   `business.logo_url` to its public URL. No code change needed —
   `buildBusinessSchema()` already includes `logo` conditionally.
5. Check `BaseLayout.astro`'s `ogImage` fallback — it already falls back
   to `business.logo_url` when a page has no hero image, so this also
   fixes any Open Graph preview gap on imageless pages (e.g. a homepage
   whose hero is a lead form instead of a photo).

## Admin area consistency polish (2026-09-18)

Template-level change (see `local-business-site-template`'s CLAUDE.md,
"Admin area consistency polish," for the full writeup and reasoning) —
synced here the same day. A page-level `<h1>` now renders on every
`/admin/*` page (`AdminLayout.astro`, derived from the same `navItems`
array that drives the sidebar, so it can never drift from the sidebar
label); a resulting duplicate-heading regression was fixed on
`counselor-settings.astro`, `content/page-copy.astro`, and
`team.astro` (renamed to "Team members"); `content-plan.astro`'s
"My content assignments" heading and `lead-magnets.astro`'s one stat
card were brought back in line with the rest of the admin's established
conventions (heading weight, stat-card border/shadow/label color/value
font).

- `astro check` (0 errors) and a real `npm run build` both clean.
- Verified against this site's own real built output: read
  `dist/admin/*/index.html` directly for all 11 real admin routes and
  confirmed each page's own `<h1>` matches its sidebar entry exactly
  (Leads and analytics, Lead CRM, SEO Insights, Content Plan, Blog
  posts, Business info & testimonials, Page copy, Lead magnets,
  Suggestions, Team, Counselor settings).
- **The Browser pane couldn't reach this session's local dev server** —
  `navigate`/`preview_start` both failed with a denied/failed
  connection. Static build-output verification stood in for it here;
  a real interactive pass (hover/focus states, the collapsible nav
  group, responsive collapse) is still worth doing against this real
  site once the browser tool is reachable again.

## MobileCTABar: suppress its own CTA when a real lead form is already visible (2026-09-18)

Found during an `/impeccable polish` pass against this site's real live
homepage (`https://www.freedomcounselingservices.org/`) at mobile
width — see `local-business-site-template`'s CLAUDE.md ("MobileCTABar:
suppress its own CTA...") for the full technical writeup (built there
first, synced here the same day). On mobile, the persistent bottom bar
had no awareness of what was already on screen — its own "Start
Counseling" link sat directly under the identical-looking real submit
button any time a `.lead-form` was already scrolled into view, both on
this homepage's hero form and its second, full-fields form near the
footer.

- Fixed with an `IntersectionObserver` over every `.lead-form
  button[type="submit"]` on the page; the bar's CTA half hides while a
  real submit button is visible, "Call Now" stays and expands to fill
  the bar.
- `astro check` (0 errors) and a real `npm run build` both clean.
- Confirmed the defect live on this site's actual production URL
  (pre-fix) at both form locations via real mobile-viewport
  screenshots, then confirmed the fix's compiled script shipped
  correctly by reading it out of this site's own built `dist/
  index.html` and tracing it against the intended logic.
- **The Browser pane could not reach this session's local dev server**
  (`navigate`/`preview_start` failed against both `localhost:4322` and
  `127.0.0.1:4322`, while the same tool reached this site's real
  external production URL without issue) — a real interactive mobile
  pass against a live dev server is still owed once that's reachable
  again.

## Em-dash removed from shared component chrome (2026-09-18)

Template-level fix (see `local-business-site-template`'s CLAUDE.md,
"Em-dash removed from shared component chrome," for the full writeup)
— synced here the same day. Found by running the newly-installed
`design-taste-frontend` skill's polish pass against Luke Burgett's real
live page: `CounselorQuote.astro`'s attribution footer and the shared
failed-submission error string in `LeadGenerator.astro`/
`LeadMagnet.astro` both used a literal em-dash. Fixed to a plain hyphen
and a two-sentence rewrite respectively.

- Also fixed on this real site: **Luke Burgett's own `plan_steps` data**
  had a real em-dash in step 4's description ("...values work, and —
  when it fits — faith integration."), applied directly via the
  service_role key against this project's live database and confirmed
  via a follow-up read that the row now has zero em-dash/en-dash
  characters anywhere. Scoped to Luke's page only, since the request
  was to polish this one page — the other 4 counselors' own data was
  not audited or changed in this pass.
- `astro check` (0 errors) and a real `npm run build` both clean. The
  built `luke-burgett/index.html` was checked byte-for-byte and confirmed
  to have zero visible em-dashes.
- **A real content finding surfaced by the same audit, left unchanged
  pending an editorial decision**: see the "Luke Burgett's page: same 3
  credential facts render twice" entry in `NOTES.md` (found during the
  earlier `impeccable` pass the same day) — `design-taste-frontend`'s
  own Redesign-Preserve protocol explicitly says "preserve copy voice
  unless asked for a rewrite," so this stayed flagged rather than
  silently resolved during a design-polish task.
- **Deliberately not touched by this pass**: this project's own site-
  wide, already-deliberate em-dash-reduction editorial decision
  (documented in `NOTES.md`, "cut by more than half without eliminating
  entirely") stays as the client's own established voice for `copy`
  content generally. Only the specific, mechanical shared-chrome
  instances and this one real per-page data instance were touched —
  not a wholesale re-sweep of every counselor's stored content to hit
  zero em-dashes site-wide, which would be a much bigger scope than
  "polish this page."

## Body-section width/alignment convention (2026-09-18)

Client-reported directly against this site's real live Luke Burgett
page: body sections looked lopsided (inconsistent widths section to
section), and the "Move Toward Peace, Resilience, and Purpose" section
specifically had its 3 bullet points sitting far from their own text.
Template-level fix (see `local-business-site-template`'s CLAUDE.md,
"Body-section width/alignment convention," for the full root-cause
writeup and the convention itself) — synced here the same day.

- Root cause on this exact section: `ValueProposition.astro`'s
  fallback-prose path (used because Luke's real `storybrand_pitch`
  content is a markdown bullet list, not 3 card-shaped `###` chunks)
  rendered inside a `text-center` ancestor — centering a `<ul>` centers
  each line's text while the bullet marker stays pinned to the list's
  own left inset.
- `astro check` (0 errors) and a real `npm run build` both clean. The
  built `luke-burgett/index.html` was checked byte-for-byte: the bullet
  list now renders with no `text-center` upstream of it, the section
  heading carries centering directly on itself, and the CTA sits in its
  own explicitly-centered wrapper.
- **A real, separate drift found while syncing, left unfixed**: this
  site's own `Section.astro` has a `tint` prop (a gold-wash background
  variant) that was never synced back to the template or to Counselor
  Marketing Co.'s repo. Out of scope for this pass — flagged in the
  template's CLAUDE.md rather than silently backported.

## ValueProposition: a real two-column layout for the intro-list content shape (2026-09-18, same day)

Client feedback, live, directly against this site's real page: the
same-day alignment fix made "Move Toward Peace, Resilience, and
Purpose" correct but still looked thin/undesigned, and the centered
heading felt out of place next to the left-aligned headings around it.
Template-level fix (see `local-business-site-template`'s CLAUDE.md,
"ValueProposition: a real two-column layout...", for the full writeup)
— synced here the same day.

- Real two-column layout for this content shape: heading (now
  left-aligned) + intro + CTA on the left, the list as designed
  checklist cards (checkmark icon, bordered card row) on the right.
  Collapses to one stacked column on mobile.
- Live-verified in a real browser against this site's own local dev
  server — desktop and mobile both confirmed clean.
- `astro check` (0 errors) and a real `npm run build` both clean; the
  built `luke-burgett/index.html` was checked byte-for-byte before the
  browser pass happened at all.

## `/impeccable live` on this codebase: the scaffold can resolve to the wrong file (2026-09-18)

Full technical writeup in `local-business-site-template`'s CLAUDE.md
(same section title) — found live, on this site's own real local dev
server. Summary: selecting the "Move Toward Peace..." section and
asking live mode to improve it returned a scaffold pointing at
`CTA.astro` instead of the real `ValueProposition.astro` — caught
before any write by comparing the scaffold's claimed "original"
markup against the actually-selected element. Refused the write via
`live-poll --reply EVENT_ID error "..."` rather than guessing. Root
cause is architectural (this site's real content lives in Supabase,
never in `.astro` source, so live mode's text-based file-matching is
working half-blind here) and will likely recur on other elements —
verify every scaffold's claimed original content against the real
selection before writing, every time, on this site.

Also resolved: earlier "the Browser pane can't reach localhost"
failures this session were actually a 404 from a trailing-slash URL
(`/luke-burgett/`, which Astro's dev server rejects, unlike the
deployed static site) — not a real connectivity block. Dropping the
trailing slash fixed it immediately.

## About.astro: from one wall of text to the site's own established rhythm (2026-09-18)

Template-level rebuild (see `local-business-site-template`'s CLAUDE.md,
same section title, for the full writeup and reasoning) — synced here
the same day. A `/redesign-existing-projects` skill audit against this
site's real live `/about/` page found it was the plainest template on
the whole site (one long undifferentiated prose block, no cards, no
photos, no stat grid). Restructured into the same rhythm every other
page already uses: alternating `Section` tint, a real `Guide`
authority-stats moment, real counselor photos via `CounselorCards`, and
a real `PlanSteps` grid for "how to get started" — all reusing
components already proven elsewhere on this site.

- **This site's real `copy` field for the About page** was split across
  `copy` plus 4 of the generic `storybrand_*` columns, applied directly
  against this project's live database via the usual `ALTER TABLE
  DISABLE/ENABLE TRIGGER` dance for `enforce_content_permission`
  (confirmed genuinely re-enabled afterward via `pg_trigger.tgenabled`).
  `guide_authority_stats` (3 real facts: 20+ years, Louisville &
  Southern Indiana coverage, in-person or telehealth) and `plan_steps`
  (3 real steps for "how to get started," reusing the practice's own
  real Superbill note as `PlanSteps`' `note` prop) were populated the
  same way.
- **A real, live bug found by accident while restructuring this
  content**: three internal links in the original `copy` field
  (`/counselors`, `/services`) had a literal, tripled base-path prefix
  baked into the stored text itself and were genuinely 404ing on the
  real live site before this pass. Fixed as part of rewriting that
  content — confirmed live in a real browser that both links now
  resolve correctly.
- **Verified live in a real browser**, desktop and mobile — tint
  rhythm, the 3 authority stats, all 5 real counselor cards with
  working per-counselor CTAs, the 3-step plan grid with its cost note,
  the pull-quote, and the two fixed links, all confirmed directly
  against this site's real content and real local dev server.
- `astro check` (0 errors) and a real `npm run build` against this
  site's live Supabase project both clean.

## Where the detailed rules live

This file is a standards checklist and a "don't regress this" list, not
the procedure itself. For the actual how-to:

- `site-structure-planner-supabase` — site structure, page planning,
  brandscript elicitation.
- `webpage-copywriter` — StoryBrand copywriting, word-count ranges,
  keyword usage rules (shared with the Wix pipeline — storage-agnostic).
- `frontend-site-builder-supabase` — technical build: Supabase setup,
  schema markup (`references/schema-markup.md`), page templates
  (`references/page-templates.md`), image handling
  (`references/supabase-technical-setup.md`), deploy.

README.md covers one-time mechanical setup for a new client (repo
creation, Supabase project, secrets, Pages config) — this file doesn't
repeat that.

**Standing habit, not a one-time cleanup**: whenever a template-level
change lands here (a new page type, a new/changed component, a new
`Hero`/`LeadGenerator` prop, a schema mapping change), update the
relevant `frontend-site-builder-supabase` reference file(s) in the same
pass, not just this file. CLAUDE.md answers "why" and "don't regress
this" for changes already made on a specific client; `page-templates.md`
and `schema-markup.md` are the actual build spec a *future* client site
works from — they'd been allowed to drift for several real features
(`Service Hub`, `Who We Serve`, `Service Areas Overview`, `Counselors
Overview`, and the entire Counselor Profile header card had gone
undocumented there before this note was added) before this was caught
and fixed in one pass. Treat "did I update CLAUDE.md" and "did I update
the relevant reference file(s)" as the same checklist item, not two
separate, easily-forgotten ones — a change that only lands in CLAUDE.md
is only half-documented.

## Google Business Profile insights — Tier 4 scaffolding built, live OAuth pending (2026-09-20)

Built the schema, Edge Function, and dashboard UI for GBP Performance
data (map/search impressions, website clicks, calls, direction requests)
as the first real instance of the template's new "Tier 4" — see
`local-business-site-template`'s CLAUDE.md ("Client dashboard" section)
for the full generic design reasoning. Built there first and synced here,
same discipline as Tier 3 (SEO Insights), deliberately not repeated
Tier 2's mistake of building traffic analytics Freedom-only with no
template copy.

- **What's live right now**: `0063_gbp_insights.sql` applied directly to
  this project's live database (added `business.google_business_location_id`,
  currently `null`); `get-gbp-insights` deployed to this project's Edge
  Functions (confirmed `ACTIVE` — a real unauthenticated call correctly
  returns 401, and a throwaway owner-role session, created and deleted
  via the Admin API per this file's established verification pattern,
  correctly reaches the function's business-logic and gets the expected
  graceful `"Google Business Profile is not configured for this site"`
  500 rather than an auth failure or a crash); `admin/leads.astro` has a
  new "Tier 4" section below the existing Tier 2 traffic section, same
  hidden-until-loaded/hidden-on-any-failure discipline as Tier 2.
- **What's NOT live yet — this is scaffolding, not a working feature
  until the following happens**: no Google Cloud OAuth client exists
  yet, no consent grant has been made, and none of
  `GOOGLE_BUSINESS_CLIENT_ID`/`GOOGLE_BUSINESS_CLIENT_SECRET`/
  `GOOGLE_BUSINESS_REFRESH_TOKEN` are set as secrets on this project —
  the dashboard section will just stay hidden (by design) until they
  are.
- **Response parsing is unverified against a real Google API response**
  — see the template CLAUDE.md's Tier 4 entry and the Edge Function's own
  header comment. The Mangools functions in this same project needed a
  real-call correction pass twice before their response parsing was
  actually right (see the "SEO Insights dashboard" section below) — treat
  this as equally likely to need the same once real data starts flowing.
- **Update (2026-09-23): steps 1-3 done — Luke created the Google Cloud
  project (no organization needed, a personal account is fine), the
  OAuth consent screen (Google's newer "Google Auth Platform" UI —
  Branding/Audience/Data Access/Clients tabs, not the older single-page
  wizard), and the OAuth client; completed the consent grant himself via
  Google's OAuth Playground (simpler than building a custom redirect
  flow — no code needed for a one-time token). Real Client ID/Secret/
  Refresh Token set as this project's Edge Function secrets.**
- **Blocked, not broken: Google's Business Profile APIs require manual
  approval before any real quota is granted — see the template CLAUDE.md
  Tier 4 entry for the full generic writeup.** The very first real API
  call (listing GBP accounts, needed to find the location id) came back
  `429`, `quota_limit_value: 0` — confirmed via Google's own prereqs
  docs this is by design, not a bug: every new Cloud project starts at 0
  QPM for these APIs specifically, and getting real access requires
  submitting "Application for Basic API Access" via
  `https://support.google.com/business/contact/api_default` (project
  number `604352951599`), from an email that's an owner/manager on
  Freedom's actual GBP listing. Luke is submitting this next — once
  Google approves (checkable directly via 0→300 QPM on either API's
  quota page, no need to wait on their email), resume at the location-id
  lookup step below.
- **What's left, once Google approves**: (4) look up this location's
  real Business Profile location id (via the now-approved Business
  Information API — already have a working access-token exchange using
  the real refresh token, tested and working) and set
  `business.google_business_location_id` via direct SQL (service_role
  key, same pattern as `mangools_location_id`), (5) already done — the
  three secrets are live via `supabase secrets set --project-ref
  shxtgmjbfojmwhrebjpr`, (6) load `/admin/leads` as owner/agency and
  confirm the Tier 4 section actually renders real numbers — fix
  whatever the live response shape turns out to actually be, matching
  the Mangools precedent, before considering this done.
- **Update (2026-09-23): first real access request was rejected by
  Google**, even though it was submitted from the actual GBP owner's own
  login (ruling out the most common "submitted from a manager account,
  not owner" rejection cause documented on Google's own community
  forums). Luke confirmed the application described the use case as
  building an analytics dashboard — this matches a well-documented
  rejection pattern (Google's reviewers reportedly reject anything that
  reads like a third-party platform/data-collection use case, favoring a
  narrow first-person "I manage my own listing and want to view its own
  performance data" framing). Luke is resubmitting with that narrower
  wording, naming Freedom's specific business/location directly rather
  than describing a dashboard product. Real-world reports (Google's own
  community threads, third-party developer write-ups) put review time
  anywhere from 4 days to 6 weeks despite Google's stated 7-10 business
  day window — budget real calendar time, this can't be expedited from
  our side.

## Content Plan Phase 1: board polish, keyword-aware handoff, assignment email (2026-09-23)

Template-level rebuild (see `local-business-site-template`'s CLAUDE.md,
"Content Plan Phase 1: board polish, keyword-aware handoff, assignment
email," for the full design writeup and verification detail) — synced
here the same day, first real instance. Requested via a long, dictated
brainstorm that also raised a much bigger "real content calendar +
social media" idea — explicitly split into a separate, not-yet-started
Phase 2 rather than folded into this pass.

- Board: default filter now hides `published` items (still reachable via
  the filter dropdown, never archived/deleted); Status moved out of the
  Edit modal onto a row-level select; Category is now a locked dropdown
  of this site's real categories, not free text.
- "Draft blog post" now also appears directly on the board row, and the
  hand-off to `admin/blog.astro` carries the real target keyword +
  target question, rendered as a persistent context panel with concrete
  keyword-placement guidance right on the drafting screen.
- New Edge Function `notify-content-assignment` deployed to this
  project, reusing the existing `NURTURE_RESEND_API_KEY`/
  `NURTURE_SENDER_EMAIL` secrets — emails an assignee the moment
  something's genuinely newly assigned to them, with a button back to
  their assignments view.
- **Live-verified against this real project**: role gating (401/403/404)
  confirmed via direct `curl` against the deployed function; a real send
  confirmed `sent: true` once pointed at Resend's actual test address
  (a first attempt using a fake `@example.com` recipient produced a real
  `422` from Resend, not a bug — see the template writeup); a full
  browser pass against this site's real local dev server confirmed the
  filter, row status select, category dropdown, the new per-row draft
  button, and the context panel all render correctly against real and
  seeded test data. All test accounts/rows deleted afterward.
- **Not synced to Counselor Marketing Co.'s repo yet** — CMC never
  received the SEO Insights or Content Plan features in the first place
  (its migrations stop at `0035`, this template is at `0063`), a
  pre-existing gap unrelated to today's work. Flagged to the client
  rather than silently backporting two entire features as a side effect.
  (Since resolved — see the "Content Plan Phase 1: board polish..." and
  "Brought current with the template" work, 2026-09-24.)

## Blog analytics: pageviews, leads, and CTA clicks per post (2026-09-25)

Template-level feature (see `local-business-site-template`'s CLAUDE.md,
"Blog analytics: pageviews, leads, and CTA clicks per post," for the
full design writeup and verification detail) — built here first as the
real first instance, planned but not yet started for CMC/template sync.

- New admin page `/admin/blog-analytics` (owner/agency only): pageviews
  (last 30 days, via a new `get-blog-analytics` Edge Function reusing
  the existing Cloudflare Web Analytics secrets), leads generated (from
  the already-collected `leads.source_page`), and CTA clicks (a new
  `page_cta_clicks` table + tracking script on `CTA.astro`, threaded
  through only on `BlogPost.astro` for now).
- Migration `0065_page_cta_clicks.sql` applied directly against this
  project's live database via `supabase db query --linked` — Freedom's
  own migration-history table turned out to have the same "nothing past
  0034 marked applied, despite the schema genuinely having it" gap the
  CMC sync surfaced the day before; this predates today and isn't
  something this pass caused.
- **Live-verified end to end against this real site**: RLS confirmed on
  `page_cta_clicks` (a `RETURNING`-clause false alarm during testing is
  written up in the template CLAUDE.md — the real production code was
  never affected); `get-blog-analytics` returned real per-path pageview
  data from Freedom's actual Cloudflare account, including real low-
  traffic blog post slugs; a full browser pass confirmed the admin
  page's stat cards and sorted table render correctly; clicking a real
  CTA link on a real blog post in a real browser produced a real row in
  `page_cta_clicks` moments later, confirmed via direct query. All test
  accounts/rows deleted afterward.

## Blog post heading bug + explicit heading hierarchy + content plan title fix (2026-10-01)

Client-reported, directly against the live `/when-everyday-stress-becomes-
something-more/` post: the intro paragraph rendered as a giant, unstyled
heading on the live page, while the admin editor showed it as a normal
paragraph. See `local-business-site-template`'s CLAUDE.md ("Explicit
heading hierarchy for `.prose` body copy...") for the full technical
writeup (diagnosed and fixed here first, then generalized to the
template) — this entry covers what's specific to this real site.

- **Root cause was a real content bug, not a CSS one**: the stored
  `pages.copy` for this post had a literal stray `# ` (a single-hash
  Markdown H1 marker) directly in front of "Everyone experiences
  stress..." — almost certainly a leftover from a draft document's own
  working title that never got stripped before being pasted in. Scanned
  all 13 of this site's real blog posts for the same pattern; only this
  one had it. Fixed directly on the live row (Blog Post rows are exempt
  from `enforce_content_permission()`, so no trigger-disable dance was
  needed).
- **Why the editor didn't show it as a heading**: `RichTextEditor.astro`
  deliberately excludes Heading 1 from its block-style dropdown (H1 is
  reserved for the post's own title) — a real `<h1>` sitting in the
  editor's contenteditable box has no dropdown state that represents it,
  so nothing in the UI revealed it was secretly an H1.
- **A second, real, independent gap**: `.prose h2`/`h3` only ever set
  `font-weight: 500` (this site's own "Visual Design Brief" softening,
  not a template default) and left font-size to Typography's
  em-relative-to-prose-variant scale — confirmed live, the same heading
  rendered at 20px/weight-500 in the admin editor's `prose-sm` box vs.
  ~30px on the actual `prose-lg` live page, which is why selecting
  "Heading 2" barely looked different while writing. Fixed with explicit,
  fixed `rem` sizes + a real bold weight (700, up from the softer 500)
  for `.prose h1`/`h2`/`h3` — H2 is now 1.75rem/700, H3 is 1.375rem/700,
  both Fraunces, both render identically in the editor and on the
  published page. `.prose h1` is a new, defensive addition (body copy
  should never contain one, but if one ever slips in again, it now
  renders as a legitimate heading instead of Typography's jarring 800-
  weight Inter fallback — the exact thing that made this bug visually
  obvious in the first place).
- **Note on the weight change**: this site's own CSS previously
  dialed Fraunces down to 500 everywhere, including body-copy H2/H3, to
  match the Visual Design Brief's softer display-type aesthetic. This
  fix deliberately overrides that to 700 for `.prose h2`/`h3`
  specifically — a client-requested, explicit SEO/scannability call for
  long-form body content, not a reversal of the brand's hero/CTA
  typography, which is untouched.
- **Also answered directly**: yes, a blog post's target keyword belongs
  in its own title — one of the strongest on-page relevance signals for
  both classic search and AI answer-engine citation — but the literal
  "near me"/long-tail phrase itself usually shouldn't appear verbatim in
  a headline ("church counseling" reads naturally in a title; "church
  counseling near me" doesn't). Checked this against this site's real
  Content Plan and found a genuine gap: most idea-stage titles didn't
  reflect their keyword's core terms at all. Fixed:
  - "Men's Counseling" → **"Men's Counseling in Louisville, KY"**
    (keyword: "therapy for men near me")
  - "Women's Counseling" → **"Women's Counseling in Louisville, KY"**
    (keyword: "women's counselor near me")
  - "Counseling for Pastors, Ministry Leaders, and Their Families" →
    **"Church Counseling for Pastors, Ministry Leaders, and Their
    Families"** (keyword: "church counseling")
  - "Is Online Counseling Right for You? What to Expect from Telehealth
    at Freedom" → **"Online Mental Health Counseling: What to Expect
    from Telehealth at Freedom"** (keyword: "mental health online
    services")
  - "What Is DBT, and Could It Help You?" (keyword: "dbt near me") was
    left as-is — "DBT" is already the keyword's core term, front and
    center.
  Both already-published post titles were deliberately left untouched —
  an indexed, ranking title isn't something to casually rewrite without
  a specific reason. The three `update_existing_page` rows ("Update
  Anxiety & Depression Counseling copy for near-me phrasing," etc.) were
  left alone too — those are task descriptions, not real page titles;
  the actual page's H1/meta gets the keyword when that update runs.
  Applied directly via `supabase db query --linked` with
  `content_plan_items_enforce_staff_update` temporarily disabled (a raw
  SQL session has no real `auth.uid()` to satisfy its "only your own
  assigned items" check) — confirmed genuinely re-enabled afterward via
  `pg_trigger.tgenabled`.
- Also added the same title-placement guidance to
  `admin/blog.astro`'s Content Plan hand-off panel and a one-line tip on
  `admin/content-plan.astro`'s "Add idea" Title field, so future ideas
  don't drift the same way — see the template CLAUDE.md for the exact
  copy.
- **Verified**: `astro check` (0 errors) and a real `npm run build` both
  clean; the built `dist/when-everyday-stress-becomes-something-more/
  index.html` confirmed the paragraph is now a plain `<p>`, not a
  heading; a live local dev-server browser pass confirmed the new H2/H3
  sizing on both the published post and a fresh test post in the admin
  editor (28px/700 and 22px/700 respectively, matching exactly). Content
  plan titles reconfirmed via direct query after the trigger dance.
  Rebuild triggered via `gh workflow run` to publish both fixes.

## Blog sidebar CTA (built 2026-10-01)

Requested directly: improve blog-post conversion with a desktop-only
sticky sidebar CTA that follows the reader down the page, plus 2-3
related posts. See `local-business-site-template`'s CLAUDE.md ("Blog
sidebar CTA") for the full design writeup (built there first, synced
here the same day) — this entry covers what's specific to this real
site.

- **Live-verified against this site's real blog posts**: "When Everyday
  Stress Becomes Something More" (category: Anxiety & Depression
  Counseling, 4 real posts) showed a real 3-post related-articles grid
  and a sticky sidebar CTA ("Want help from Freedom Counseling
  Services?") that stayed pinned while scrolling, correctly hid
  (`display: none`, confirmed via direct computed-style checks) the
  moment the bottom CTA band scrolled into view, and reappeared once
  scrolled back away. "Becoming a Free-Range Hamster" (category:
  Individual Counseling, no sibling posts) correctly rendered no
  "Related articles" section at all while the sidebar still rendered
  normally — confirmed the empty state degrades cleanly rather than
  showing a broken/empty block. Mobile confirmed unaffected: full-width
  single column, the existing Call Now/Get a Quote bottom bar untouched.
- `astro check` (0 errors) and a real `npm run build` against this
  site's live Supabase project (62 pages) both clean.

## Backlog for this site

Genuinely open items only — resolved/superseded threads get removed
from this list, not left here as stale history (that lives in the
dated sections above instead). Ask to see this list any time.

- **Google Business Profile API access — resubmission blocked on Luke's
  time, not on anything technical.** First application was rejected
  (see "Google Business Profile insights" above for the full story —
  it read as a third-party analytics platform rather than the actual
  business's own owner viewing their own listing's data). Next step:
  resubmit via `https://support.google.com/business/contact/api_default`
  ("Application for Basic API Access", project number `604352951599`)
  with narrower, first-person wording ("I am the owner of Freedom
  Counseling Services and want to view my own listing's performance
  data for internal use — not a third-party product"). Luke said
  2026-09-25 he can't get to this until next week. Once Google
  approves (checkable directly via 0→300 QPM on either Business
  Profile API's quota page, no need to wait on their email — project
  `604352951599`), resume at looking up the real Business Profile
  location id and setting `business.google_business_location_id`.
- **About page: bold redesign concept — explicitly deferred by the
  client, not declined.** A full, unrestricted `/redesign-existing-
  projects`-style mockup exists as a private Artifact
  (`https://claude.ai/artifact/G53iaVnHLVfpqk7PjdDpgQ`, "Freedom
  Counseling About Page — Bold Redesign Concept") — nothing on the live
  site was touched. Luke's own words: "I'll come back to this design
  stuff." Pick this back up only when he raises it again, not
  proactively.

## Pageviews-per-day chart: real labels, not bare bars (2026-09-25)

Client-reported, directly against this real dashboard: the Tier 2
"Pageviews per day" chart on `/admin/leads` was unreadable — just
varying-height bars with no visible date axis or value labels, only a
hover `title` tooltip (which most people never discover). This is
**Freedom-only code** — `get-traffic-stats` and this whole Tier 2
section don't exist in `local-business-site-template` at all (Freedom's
own Cloudflare account/credentials aren't portable), so no template or
CMC sync applies here.

- **Fixed by matching a pattern already proven on this same page** —
  the weekly leads chart directly below it already shows a count label
  above each bar and a date label below, and was already readable.
  Ported that same shape to the daily chart, adapted for ~31 bars
  instead of 10: showing a label on every single bar would be
  unreadable at that density, so count/date labels now show at a
  sparse, regular interval (every 5th day, plus the most recent day) —
  every bar still keeps its own exact-value hover tooltip for anyone
  checking one specific day. Also added a "Peak: N/day" reference next
  to the section heading, so the bar heights have a concrete number to
  anchor against even without reading every label.
- **A real, caught-before-shipping layout bug from restructuring the
  bars into label+bar+label columns**: the container's `items-end`
  class (there to keep bars bottom-aligned in the old flat-bar version)
  prevents the flex row's default stretch behavior, so the new column
  wrappers never got a definite height — and a percentage-height bar
  inside a column with no definite height silently collapses, the exact
  same class of bug as `OptimizedImage.astro`'s own wrapper-height fix
  (see the template's real-bugs list). Fixed by dropping `items-end`
  entirely, matching the weekly chart's own container class (which
  never had it) — the proven-working pattern, not a new one.
- **Verified live**: `astro check` (0 errors), then a real browser pass
  against this project's actual Cloudflare data via a throwaway owner
  login — confirmed real bar heights, sparse count/date labels landing
  on the correct bars (e.g. "240" above the Sep 10 bar, matching that
  day's real peak), and the "Peak: 240/day" reference matching the
  tallest bar. Test account deleted after.
- **Follow-up, same day: the client caught a real bug from a live
  screenshot** — bar *bottoms* sat at different heights across the row
  instead of one common baseline, visibly worse on labeled bars than
  unlabeled ones. Cause: an empty `<span>` (the count/date label on a
  bar that isn't one of the sparse labeled ones) collapses to ~0 height,
  while a populated one takes up a real line-height's worth of space —
  and `justify-end` packs the (label, bar, label) trio as a single unit,
  so the bar's own bottom edge landed higher on columns whose label
  happened to be populated. Fixed by giving both label `<span>`s a fixed
  `h-3` regardless of whether they contain text, so every column
  reserves identical space whether labeled or not and every bar's bottom
  lands on the same line. Verified the same way — live browser pass,
  confirmed bar bottoms flush across the entire row this time, not just
  a visual guess. Test account deleted after.

## Analytics Dashboards reorg (2026-09-25)

Template-level restructure (see `local-business-site-template`'s
CLAUDE.md, "Analytics Dashboards reorg," for the full design writeup
and verification detail) — synced here the same day. The old combined
`/admin/leads` page (leads + Cloudflare traffic + Google Business
Profile all stacked together) is now a collapsible "Analytics
Dashboards" nav group with five real pages: **Leads**
(`/admin/analytics/leads`), **Website Traffic**
(`/admin/analytics/traffic`), **Blog analytics**
(`/admin/analytics/blog`), **Google Business Profile**
(`/admin/analytics/gbp`), **SEO Insights** (`/admin/analytics/seo`).
Old URLs (`/admin/leads`, `/admin/blog-analytics`, `/admin/seo-
insights`) redirect (302) to their new homes — nothing bookmarked
breaks. Lead CRM deliberately stays outside this group, same standing
"numbers-only proof-of-value view, kept separate from day-to-day
workflow" decision as always.

- This is the site that drove **Website Traffic (Tier 2) finally
  getting generalized into the template** — it was Freedom-only code
  until today, and needed to become portable the moment it had to be a
  first-class member of a shared nav group. `get-traffic-stats`'s own
  code didn't change at all, so no redeploy was needed here — only the
  admin UI around it moved.
- The extracted Google Business Profile dashboard also got the same
  sparse-label chart fix as Website Traffic's (see the "Pageviews-per-
  day chart" section above) — both charts now share the identical
  pattern. GBP itself still shows "not configured yet" here, same as
  before — the reorg didn't change its real status, just gave it its
  own page.
- **Live-verified end to end against this real site**: all 5
  dashboards loaded with real data via a throwaway owner login (22 real
  leads, real Cloudflare pageviews on the aligned chart, real per-post
  blog data, 48 real target keywords, and GBP correctly showing not-
  configured); the three old-URL redirects confirmed landing on their
  new pages via the dev server's own request log. A narrow, pre-
  existing `getSession()` timing race (not introduced by this pass —
  see the template writeup) was found and characterized, not "fixed,"
  since it's already hard to hit outside of scripted rapid-navigation
  testing. Test account deleted after.

## Caseload tracking: clients, not just leads (built 2026-09-28)

Measures the outcome the marketing exists for: how full each counselor's
caseload is, and how many leads became clients. Built here first, synced to
`local-business-site-template` the same day.

- **"Became a client" = a lead marked `scheduled`.** Migration
  `0066_caseload_tracking.sql` adds `leads.scheduled_at`, set/cleared by the
  `leads_caseload_fields` trigger (set on entering `scheduled`, cleared on
  leaving it), so "new clients this month" counts the month someone became
  a client, not the month they submitted the form. Backfill used
  `created_at` for leads already `scheduled`, the closest honest proxy.
- **`leads.assigned_counselor_page_id`** credits a client to a counselor.
  The same trigger prefills it from `preferred_counselor_page_id` on insert
  (and the migration backfilled existing rows); editable in the Lead CRM
  detail view, which warns when a Scheduled lead in a multi-counselor
  practice has no one assigned.
- **`counselor_caseload` is its own table, not columns on `pages`.** `pages`
  is publicly readable, and caseload numbers are private. Separate table
  also means no `enforce_content_permission()` carve-out and no site
  rebuild on save. RLS: owner/agency read/write all; a linked-counselor
  staff login reads/writes only its own row. Verified via direct REST
  calls (own row 201, another counselor's 403, anon reads empty, a
  61/week value rejected by the CHECK constraint).
- **Target caseload is derived, never stored**: `weekly_client_target x
  CASELOAD_MULTIPLIER` (1.5, a deliberate rule of thumb per client
  decision, in `src/lib/caseload.ts`). Change the multiplier there, no
  migration needed. `current_active_clients` is self-reported because
  leads only capture new clients, never existing ones or discharges.
- **Counselor settings** gained a Caseload section with its own Save
  (weekly target with 16-30/20-typical guidance, live full-caseload number,
  current clients, a personal meter, and a nudge (never an automatic
  change) toward "Almost Full" at 90%+ while still marked Accepting).
- **Analytics Dashboards → Caseload** (`/admin/analytics/caseload`, first
  in the group): practice bar summing only counselors with both numbers
  set (the rest listed as "not included yet"), new clients this/last
  month, lead-to-client rate, and a by-counselor section (multi-counselor
  practices only) with a 30-day staleness flag on each self-reported
  number. Leads dashboard gained a "Became clients" card.
- Verified live against this project with throwaway owner + linked-staff
  logins and a `ZZTEST` lead (all deleted after; lead total confirmed back
  to its pre-test count).

## Lead source + speed to lead (built 2026-09-28)

Measurement for the Full Caseload System's "Get Found / Get Referred" and
"Get Booked" steps. Migration `0067_lead_source_and_response_time.sql`.

- **"How did you hear about us?"** — optional select on `LeadGenerator`
  (full field set only, never the compact one), opt-in via
  `business.collect_lead_source` (on for this site), threaded through all
  14 template call sites next to `collectSessionFormat`. Referral answers
  (doctor / professional / church) reveal an optional "Who referred you?"
  box. Values and labels live in `src/lib/leadSource.ts`; `submit-lead`
  keeps its own allowlist copy (Deno can't import from `src/`) and drops
  unknown values instead of a DB CHECK constraint, so a bad value never
  fails the lead insert. The answer is also in the notification email.
- **`leads.first_contacted_at`** — trigger-set the first time status leaves
  `new`. It measures CRM status updates, not replies sent from the
  practice's inbox. No backfill.
- **Dashboards**: Leads gained "Speed to lead (last 30 days)" (median time
  to first contact, % contacted within 24 hours, count still waiting) and
  "How they heard about you"; Caseload gained "Where new clients came
  from." Speed math excludes manually added leads and leads contacted
  before tracking existed (non-`new` with no `first_contacted_at`); a lead
  counts in the 24-hour denominator once it's contacted or 24 hours old.
  Both rules were real bugs caught in the live-data browser pass (the
  first version showed 0% because of pre-tracking leads).
- **CRM**: "+ Add lead" and the detail view both take a source and
  referrer (inline save), and the CSV export includes them.
- Live form submission can't be tested from localhost (Turnstile rejects
  it) and a live test emails the practice's real inbox, so verification
  covered the function deploy (honeypot smoke test), the trigger (seeded
  `ZZTEST` leads), and every UI surface locally.

## Referral partner tracker (built 2026-09-28)

The "Get Referred" step of the Full Caseload System. Migration
`0068_referral_partners.sql`, page `admin/referral-partners.astro` (nav:
"Referral partners", owner/agency only).

- **`referral_partners`** (name, category, contact info, stage
  prospect → contacted → meeting → active / inactive, `next_follow_up`,
  notes, soft archive) and **`referral_partner_activities`** (append-only
  log: email / call / dropped by / meeting / sent materials / thank-you /
  note, with a date). Vocabularies in `src/lib/referralPartners.ts` must
  match the migration's CHECK constraints.
- **`leads.referral_partner_id`** credits a lead to a partner. Linked by
  hand in the Lead CRM detail view, or automatically on insert by the
  `leads_link_referral_partner` trigger when "Who referred you?" exactly
  matches a partner's name (case/whitespace-insensitive, never fuzzy: a
  wrong automatic credit is worse than none). The trigger is SECURITY
  DEFINER because the form's insert role can't read partners.
- The page shows active partners, referred leads, clients from partners,
  a "Follow up this week" list (overdue stays visible, same rule as the
  CRM), and per-partner lead/client counts. Logging the first non-note
  activity on a prospect moves it to "contacted" automatically; every
  later stage change is manual.
- Real bug caught in the browser pass: a lead's `created_at` timestamp was
  formatted by slicing its UTC date, so an evening lead showed tomorrow's
  date. `formatDate` now parses full timestamps as instants and plain
  `date` columns as local dates.
- Verified live: RLS (anon read empty, anon insert 42501), exact-match
  auto-linking (matched across case/whitespace, a partial name didn't),
  stage auto-advance, follow-up reminder, CRM linking, and counts. All
  `ZZTEST` rows deleted after.

## Ethical review program: "Trusted Without Asking" (built 2026-09-28, rebuilt 2026-10-03)

The review half of "Get Chosen." Migration `0069_review_program.sql`,
admin page `admin/review-program.astro` (nav: "Review program",
owner/agency), copy in `src/lib/reviewProgram.ts`. Built in the template
first and synced here (same files, see the template's CLAUDE.md).

- **2026-10-03: the waiting-room sign and `/share-your-experience` are
  retired.** A sign only clients see still solicits current/former
  clients under ACA C.3.b (also APA 5.05, NASW 4.07(b)), however passive.
  `/share-your-experience` is now an Astro redirect to `/` in
  `astro.config.mjs` (noindex), so a scan of a sign still in the office
  lands on the homepage, not a review request or a 404. The printed sign
  was taken down from Freedom's office (confirmed by Luke 2026-10-05).
- **The admin page now follows the five pillars**: ethics checklist;
  Google links (`business.google_maps_url` = Business Profile, rendered as
  a neutral "Find us on Google" link in the footer and on Contact, and the
  save refuses a review-style URL; `business.google_review_url` = the
  write-a-review link, admin only); event QR kit (printable card + PNG,
  public workshops/talks/trainings only); the one HIPAA-safe reply plus a
  negative-review protocol; attorney-review policy, front-desk script,
  staff do/don't, closing survey (no review ask); `review_snapshots` log.
- **Printing uses a hidden same-page iframe, not `window.open()`** (a
  popup was blocked silently in the first version).
- Freedom's `google_maps_url` set 2026-10-05; "Find us on Google" is live
  in the footer and on Contact.
- Freedom's earlier 3.5 to 4.0 star result came from the retired approach
  and is not used in any public CMC material.
- Uses the `qrcode` npm package (client-side SVG/PNG).

## Automatic reply to new leads (built 2026-09-29)

The "Get Booked" step of the Full Caseload System: the moment someone
submits the contact form, they get a short confirmation email. Migration
`0070_lead_auto_reply.sql`; settings on Website content → Business info
("Automatic reply to new leads"); **off by default**, turned on by the
practice after previewing it.

- **One builder, `supabase/functions/_shared/leadAutoReply.ts`**, used by
  `submit-lead` (the real send) and `publish-site`'s new
  `preview-auto-reply` / `test-auto-reply` actions (owner/agency only,
  same `getUser()` + `admin_users` check as invite/resend). The admin
  preview is therefore exactly what a lead receives. The test goes only to
  the signed-in admin's own address. `callPublishFunction()` now also
  returns the response body (`data`) so the preview HTML can come back.
- **Content rules for a therapy inquiry**: never repeats what the person
  wrote (a shared inbox or family member could see it); "What happens
  next" reuses `business.lead_response_time_note`; phone + reply-to the
  practice's first `lead_notification_email` address; crisis line when
  `show_crisis_resources` is on; neutral default wording, with the
  practice's warmth in the optional `lead_auto_reply_message` (≤800 chars).
- **Separate try/catch from the practice notification** in `submit-lead`,
  so either failing never blocks the other or the lead insert.
  Appointment requests only (guide downloads return before this).
  `leads.auto_reply_sent_at` is set only when Resend accepts the send; the
  CRM detail view shows "Automatic reply sent." Not counted as
  `first_contacted_at`: speed to lead measures a human follow-up.
- **Verified live** via a throwaway owner login whose address was Resend's
  test inbox `delivered@resend.dev` (preview 200, test send accepted,
  anon caller 401), plus the admin UI in the browser. Real bug caught:
  the preview iframe with `sandbox=""` rendered blank; switched to
  `sandbox="allow-same-origin"` (still no scripts). A real end-to-end send
  from the live form still needs one submission once the practice turns
  it on (Turnstile blocks localhost).

## Referral partner outreach kit (built 2026-09-29)

The "Get Referred" step's ready-to-send materials, on the Referral partners
page. Copy and logic in `src/lib/outreachKit.ts`; migration
`0071_outreach_faith_flag.sql` (`business.offers_faith_integration`,
default false, **set true for this site**: Freedom is a Christian
counseling practice).

- **Per-partner messages** (partner detail view → "Outreach message"):
  intro email, follow-up email, drop-off note, and thank-you note, each
  personalized from the partner (name, contact, category) and live
  practice data (counselors' specialties, telehealth, accepting status,
  phone, site, `lead_response_time_note`). Category tone groups: doctor,
  pediatrician, therapist/psychiatrist, attorney (states counselors
  provide therapy, not custody evaluations or testimony), church (faith
  line only when `offers_faith_integration`), school, general. Editable
  before sending; Copy, "Open in email" (mailto, only when the partner has
  an email and the template has a subject), and "Log as sent" (logs the
  matching activity type and advances a prospect, via the shared
  `logActivity()`). Signer name remembered per browser (guarded
  localStorage).
- **Practice handout**: one letter page (verified via `--print-to-pdf`
  with this site's 5 counselors, room for ~3 more), printed through a
  hidden iframe like the review sign. QR goes to the live `/contact`
  page. Includes the crisis line.
- **Ethics built in**: ACA Code of Ethics A.10.b (no remuneration for
  referrals) and confidentiality (thank-you notes never name or confirm a
  client; coordination needs a signed release), shown as "Ground rules."
- Real bugs caught reading generated output in the browser: titled
  contacts greeted as "Hi Pastor," (now "Hi Pastor Allen,"), a doubled
  possessive ("your members of your congregation"; audience phrases now
  carry their own possessive), specialty lowercasing breaking proper nouns
  and acronyms ("christian counseling"; now preserves Christian, EMDR,
  OCD), `%40` in mailto addresses, and a missing comma/suite in the
  handout address.

## Google Ads conversion tracking (built 2026-09-29)

The paid half of "Get Found." Migration `0072_ad_attribution.sql`; logic in
`src/lib/adAttribution.ts`.

- **Privacy design (checked against current law, 2026-09-29)**: the site
  adds no Google script and sends nothing to Google. After *AHA v.
  Becerra* (June 2024, HHS dropped its appeal), capturing ad-click data on
  unauthenticated public pages isn't treated as a HIPAA disclosure; but
  telling Google which clicks became *clients* uses client records, and
  Google won't sign a BAA, so that export is opt-in with a warning.
- **Capture**: `AdAttributionCapture.astro` (in `BaseLayout`) stores
  `gclid` / `gbraid` / `wbraid` / UTM tags + landing page from a tagged
  landing URL in first-party localStorage for 90 days (Google's upload
  window), last-click. `LeadGenerator` attaches it to the submission;
  `submit-lead` accepts only known keys, strings, length-capped, and adds
  "Came from: Google Ads (campaign)" to the notification email. Verified
  in the browser: landed on `/` with ad params, submitted from `/contact`,
  and the payload carried the attribution (request intercepted, nothing
  sent). Pages outside `BaseLayout` (404) don't
  capture; a real ad landing page always uses `BaseLayout`.
- **Reporting**: Leads dashboard "Google Ads" card (ad leads, clients,
  share, by campaign/keyword with untagged grouped honestly); CRM detail
  line "Clicked a Google ad: campaign, keyword (landed on ...)"; CSV
  columns. `isGoogleAdsLead()`: any Google click ID, or UTM source google
  with a paid medium.
- **Google Ads upload (REMOVED 2026-12-11, see below)** (CRM → "Google Ads upload"): builds Google's
  click-conversion import file (`Parameters:TimeZone=<IANA>` row, then
  Google Click ID / Conversion Name / Conversion Time in that zone). Two
  events: appointment requests (default, `created_at`) and booked
  appointments (`scheduled_at`, amber compliance warning). Last 90 days
  only; ad leads without a gclid (UTM-only or iOS gbraid/wbraid) are
  counted and explained, not silently dropped. Conversion action names
  stored on `business` (`ads_request_conversion_name` /
  `ads_booked_conversion_name`, neutral defaults) so they match exactly
  next time. Unit-tested with tsx (time-zone conversion, window, filters)
  and live in the browser. **Removed 2026-12-11 (Luke):** telling Google which ad clicks became inquiries or clients shares PHI with a company that won't sign a BAA (`Counselor Marking Co./hipaa/aws-inquiry-plan.md`). Ad click ids are still saved and shown on each inquiry.
- **Follow-ups for the practice**: the privacy policy should mention that
  the site remembers ad-click information in the visitor's browser to
  measure advertising (legal text, not edited here). Automatic upload via
  the Google Ads API (developer token + OAuth) was deliberately not built:
  manual upload keeps a human decision in the loop for a sensitive export.

## Overview dashboard: the whole Full Caseload System on one screen (built 2026-09-29)

`admin/analytics/overview.astro`, first item under Analytics Dashboards.
No migration: it reads data every other dashboard already uses, through
the same shared helpers (`leadSource.ts` speed rules, `caseload.ts`,
`adAttribution.ts`), so the numbers always agree with the detail pages.

- **Report month**: "This month (so far)" or "Last month," each compared
  with the month before. Website visits come from `get-traffic-stats`,
  which only returns this and last month, so "Last month" shows visits
  without a comparison.
- **Layout**: headline row (new clients, new leads, caseload % full,
  median response time), a "Needs attention" list (always about now:
  leads waiting 24h+, overdue partner follow-ups, counselors without or
  with stale caseload numbers, unassigned new clients, review count not
  logged in 30 days, automatic reply off, lead-source question off), then
  one card per step: Get Found (visits, rankings, Google/Maps leads, ads
  leads), Get Chosen (visit-to-lead rate, reviews), Get Referred (active
  partners, outreach touches, referred leads/clients), Get Booked (speed,
  booking rate, auto-reply), Watch It Work (caseload bar, clients by
  source). Each card links to its detail page.
- **Print report** = the monthly client report: `window.print()`, with
  AdminLayout's `<nav>` now `print:hidden` (applies to every admin page),
  controls hidden, and a report title shown only in print.
- Dates compared against `date` columns use local calendar dates, never
  `toISOString()` (UTC shifts the day in some zones). `load()` is wrapped
  so an unexpected error shows a message instead of "Loading..." forever
  (a one-time hang was seen in testing and not reproducible).
- Verified against this site's real data with a throwaway owner login
  (deleted after): 17 new clients / 23 leads in September, the real
  caseload and review entries, the first real partner, and the correct
  zeros for August.

## Exit export: the practice keeps its website and data (built 2026-09-29)

CMC policy (CMC folder CLAUDE.md, "Pricing update"): a practice's data is
theirs and always goes with them; if they leave they keep their website
and domain, and the CMC platform (admin, CRM, dashboards, automations)
stays with CMC. Offboarding steps: CMC folder,
`offboarding/client-exit-process.md`.

- **"Your data" page** (`admin/your-data.astro`, owner/agency, logic in
  `src/lib/dataExport.ts`): one button builds a ZIP in the browser (fflate)
  with every practice table as CSV + JSON (`EXPORT_TABLES`; `admin_users`
  deliberately excluded), every Supabase Storage file referenced anywhere
  in that data (files over 25 MB are linked in the README instead), and a
  README listing row counts plus anything that couldn't be included. Uses
  the same RLS-protected reads as the rest of the admin. Available any
  time, not just at exit. Verified against this site's real data: all 16
  tables' row counts matched the database, 8 files included (incl. the
  guide PDF).
- **Static website export** (`npm run export:site`,
  `scripts/export-static-site.mjs`): builds with `PUBLIC_STATIC_EXPORT=true`
  (`src/lib/exportMode.ts`), which removes every backend dependency from
  public pages: `LeadGenerator` renders a plain form posting to
  `--form-action=<url>` (e.g. Formspree) or, without one, the practice's
  phone/email; `LeadMagnet` hidden; `CTA` click tracking off; `Footer`
  Admin Login removed; `BaseLayout` drops the Cloudflare beacon and ad-click
  capture. The script then deletes `/admin`, prunes JS/CSS only admin pages
  used, downloads Storage images into `_files/`, **fails if any reference
  to the Supabase host remains**, writes `HOSTING-README.md`, and zips to
  `exports/` (gitignored). Run it while the Supabase project still exists.
- **Real bug caught serving the export standalone**: localized images were
  first rewritten as absolute `https://<domain>/_files/...` URLs, which
  broke on any preview host (and on the real domain until DNS moves).
  Visible references are now site-relative; only `content="..."` meta tags
  and JSON-LD `url`/`logo`/`image` keep absolute URLs. After the fix the
  60-page export served from a plain static server with zero failed
  requests and every image loading; the `--form-action` variant was checked
  to render a real form posting to the endpoint.
- Content caveat for phone/email-only exports: page copy that says "the
  form below" (this site's Contact page does) should be reworded; the
  HOSTING-README tells the practice.


## Admin redesign live (2026-10-06)

Synced from the template's `admin-redesign` branch: new admin look,
Today home screen, Team names, automatic caseload count (migrations
0073-0075, applied 2026-10-06). See the template's CLAUDE.md "Admin
redesign" section for how it works.

**This project's migration history was missing 0035-0072** even though
every table/column they create is live (61 objects checked). They were
marked applied with `supabase migration repair --status applied` before
pushing 0073-0075. Always `supabase db push --linked --dry-run` first: if
it lists migrations you know are live, repair the history rather than
re-running them.

## Mobile LCP fix (2026-10-12, synced from the template)

CMC's instant audit (PageSpeed mobile, 2026-10-12) scored this homepage
64 with an 18.2s LCP. The hero photo itself was fine (57 KB WebP); ~5.3 MB
of other downloads competed with it: three Turnstile widgets loading
~2.2 MB of challenge files at page load, full-size Supabase headshots in
the counselor cards (Luke's 2.3 MB JPG shown at 96px), and a
render-blocking Google Fonts stylesheet. Same fix as the template (see
its CLAUDE.md "Mobile LCP fix"): `src/lib/turnstile.ts` loads Turnstile
on first form interaction or 4s after load, headshots go through
`astro:assets` at 96/192px, hero `fetchpriority="high"`, non-blocking
fonts, lazy lead-magnet image. Synced as identical targeted patches;
this repo's other differences in `LeadMagnet.astro`, `Hero.astro`, and
`OptimizedImage.astro` (its own design) were left untouched.
Production build, local Lighthouse mobile: score 65 to 100, LCP 15.3s
to 1.5s, CLS 0.

## NAP: the exact address (Luke, 2026-10-14)

**800 Lily Creek Road, Suite 202, Louisville, KY 40243** · (502) 523-2970.
"Road" spelled out and "Suite" (not "Rd", "Unit" or "#"), matching the
Google Business Profile and Psychology Today. Stored as
`business.street_address` = `800 Lily Creek Road` and `street_address_2`
= `Suite 202`. Any new page, directory listing or citation uses this form.

## Trailing slashes (fixed 2026-10-14, `cb8fd97`)

Every page address ends in a slash (`/christian-counseling/`). Pages build
as folders and GitHub Pages redirects `/slug` to `/slug/`; the old
`trailingSlash: 'never'` made every canonical tag, sitemap entry, schema
URL and link point at a redirect that pointed back (a loop on every page,
found while investigating the late-September ranking drop). Now
`trailingSlash: 'always'`, `withBase()` / `pageUrl()` add the slash. Never
build a page URL by hand. Old no-slash links still 301 to the slash form.

## Supabase usage fixes (2026-11-18, from the usage audit)

Same rules as the template's "Supabase usage" section (synced from it):
share and structured-data images are built into the site
(`src/lib/shareImages.ts`, called from `PageHead.astro`; the homepage share
image went from a 6 MB Storage original to 432 KB on GitHub Pages); admin
image uploads are shrunk to 2000px WebP first (`src/lib/imageUpload.ts`,
used by blog, lead magnets and page copy); video file uploads removed
(YouTube/Vimeo links only; migration 0080 drops the upload policy and makes
`site-videos` private; the bucket was empty). Check with
`npm run build && npm run check:usage`. Turnstile was already on here.
Later the same day: Search rankings, Today and Overview fetch only recent
ranking checks, and the competitor-gap list only the latest weekly run
(`fetchRankHistory` / `fetchLatestGapRows` in `src/lib/seoInsights.ts`).
Before, they loaded the full history every visit (1,182 gap rows to show
96), and ranking history would have hit Supabase's 1,000-row limit in
early January. Checked against live data: identical results.

## Referral partners, most urgent first (12/28/2026, no migration)

Approved by Luke. Replaces the layout described in the older Referral partners
sections below (the data rules there still hold). Audit and pictures:
Counselor Marking Co./platform-ux/screens/referral-partners/.

- **List:** a one-sentence summary; "Be in touch with these first"
  (`reasonFor()`: stopped sending, overdue, due today, going cold, due by
  rhythm, then due within 7 days; one row per partner, 5 then "Show N more");
  "Good reasons to reach out now" (`#avail-card`, a talk, `#seasonal-card`;
  Today links to both ids); then all partners. Rare tools sit under More.
- **One partner:** 1 write, 2 what did you do (one click saves it), 3 when to
  remind you. Stage saves on change; the rest of the details sit behind
  "Change details". One history holds contact, notes, stages and inquiries.
- **Rules in `src/lib/partnerNextMove.ts`** (`npm run test:partners`):
  - `suggestMessage()` picks the message. A thank-you only goes to an active
    partner who has sent someone, and not twice in 90 days.
  - `nextReminder()` runs after every contact: 14 days while waiting on a first
    answer, 7 after a reply from someone not active yet, otherwise their
    rhythm. A later date already set, and a coming meeting day, are kept.
- **Any new way to log contact must set the reminder too** (`remindAfter()`
  here; Talks does it when a talk is marked given).
- **Never prompt a note because a referral came in.** Partners can't be told
  who called or booked, so the screen never times a thank-you to a referral.
- History is add-only in the database, so a wrong one-click log can't be undone.
- Changed words are kept per message (`drafts`) while moving between messages;
  changing the signer or recipient never overwrites them.
- Inactive partners get no reminders anywhere, Today included.
- The admin scrolls inside `.a-main`: never use `window.scrollTo`
  on an admin screen (fixed on the five other screens that did, same day).

## Inquiries, most urgent first (12/28/2026, no migration)

Approved by Luke; audit and mockups in `Counselor Marking Co./platform-ux/screens/inquiries/`.
- **List:** "Reply to these first" (Waiting, longest wait on top), "Follow up"
  (Contacted with a reminder due or coming up in 7 days, overdue first, plus a
  count of people with no reminder), then "Everyone" (chips, search, filters).
  Guide downloads show under Follow up only if a reminder was set. Empty
  Reminder and Notes columns hide.
- **One person:** three steps. 1. Call or email, with the scripts as buttons
  ("Second follow-up" is picked for someone already contacted). 2. How did it
  go? One click writes the history line and updates the status. "Emailed them"
  is stored as `kind = 'call'`, outcome `emailed`, so no database change (AWS
  `CALL_OUTCOMES` has it too). 3. The reminder (`follow_up_date`).
- **Suggested reminder:** 2 days after no answer, voicemail or email; 7 days
  after talking (`REMIND_AFTER`). A reminder already set for a later day stays.
- **Next step is no longer typed.** Existing `leads.next_step` text shows with
  "Move to notes"; the column stays and still exports. The step
  `next-step-missing` now says "Set a reminder".
- Facts are read only; "Change details" opens the pickers (owner/agency only).
- **`.hidden` always wins in the admin** (`admin.css`), like `[hidden]`.
  Component classes that set `display` used to override it, so "Why they
  didn't book" showed on every inquiry.
- Test with `demo-mock-inquiries` and `demo-mock-inquiries-counselor`.
- `marketingSteps.ts` changed: redeploy send-partner-digest with it.

## Inquiry timeline, calls, next step, outcomes, came back, reply scripts (2026-11-19, migration 0081)

Brought over from Therapy Marketing Co.'s own CRM, minus email (plan:
`Counselor Marking Co./crm/client-platform-plan.md`). **No email is sent or
received from the platform** until the HIPAA work is done: inquiry replies
would hold health details. Nothing here stores new health details.

- **Timeline** (Inquiries detail): notes plus `lead_events` (status and
  counselor changes written by trigger `leads_log_changes`, calls, came
  back), the automatic reply and the original inquiry, newest first.
- **Log a contact:** No answer / Left a voicemail / Emailed them / Talked (outcome only). A
  call moves Waiting to Contacted and sets `first_contacted_at`
  (trigger `lead_events_apply_call`). People can insert only `kind = 'call'`;
  everything else is written by the database or submit-lead.
- **Next step:** replaced by the reminder on 12/28/2026 (section above). Today
  says when a contacted inquiry has no reminder.
- **Why they didn't book:** `outcome_reason` (insurance, cost, no_opening,
  specialty, no_response, chose_elsewhere, not_ready, other),
  `outcome_note`, and for Withdrawn `check_back_date` (Today reminds).
  Reopening an inquiry clears them.
- **Came back:** submit-lead links a new inquiry to the same person's latest
  earlier one (`find_previous_lead`: email, or last 10 phone digits;
  service role only) via `previous_lead_id`. **Linked, never merged** (a
  parent for a second child, one partner then the other). Both records show
  the link; the notice email says so.
- **Reply scripts** (`reply_scripts`, 4 defaults seeded): filled with the
  person's first name, practice, phone, your name, counselor; Copy puts it on
  the clipboard for the practice's own email. Owners/agency edit; linked
  counselors read.
- **Inquiry trends → Where inquiries go:** contacted and scheduled rates, why
  they didn't book, scheduled rate by source and by counselor; 90 days, 12
  months or all time.
- **Inquiry trends → Week | Month | Year** (2026-12-15, Freedom asked to look
  back through history): opens on Month, remembers the last choice per
  browser, arrows go back 10 weeks or a year at a time, and a table under
  the chart has the exact numbers. Date rules are in
  `src/lib/inquiryTrends.ts` (tests: `npm run test:trends`): periods before
  the first inquiry are "no record", never zero; last year only shows when
  that period was fully recorded; a period still running compares with the
  same point last year. History starts when the practice joined the
  platform. An "add earlier months" form was considered and left out
  (Luke): build it only if a client asks.
- **Inquiry trends → Every inquiry** shows 50 at a time, newest first, with
  Previous/Next (2026-11-22; the list used to grow forever). The pager hides
  at 50 or fewer and keeps its page when a status changes.
- **Inquiries** list: same, 50 at a time (2026-11-22). A new search, filter,
  status chip or view goes back to page 1; edits keep the page.
- **Referral partners** list: same, 50 at a time (2026-11-22).
- **Content plan** board: each column shows 50 cards, then "Show 50 more"
  (Published starts at 6); a new search starts every column over (2026-11-22).
- **Blog posts** list: 50 at a time with Previous/Next, like Inquiries (2026-11-22).
- **Links** list: same, 50 at a time (2026-11-22).
- **Shared pager for the rest** (2026-11-22): `src/lib/listPager.ts`
  (`createListPager(afterEl, label, rerender)`, then `pager.slice(rows,
  filterKey)` inside the render; a changed filterKey goes back to page 1).
  Used on Search rankings (tracked searches, no page yet, competitor
  searches), Blog analytics, Referral report (by partner) and Suggestions
  (reviewed). Use it for any new admin list that can grow past 50. Short,
  fixed lists (team, guides, counselors, the monthly review-count log) are
  left whole.
- Counselor guard (0073) widened to `next_step`, outcome fields and
  `last_activity_at`. Both new tables are in "Your data" exports.
- Tested 2026-11-19 against Freedom's database in a rolled-back
  transaction (14 checks: call trigger, outcome clearing, counselor limits,
  phone/email matching, anon blocked).

## Referral partners: email from the admin + one timeline (2026-11-19, migration 0082)

Step 1 of `Counselor Marking Co./referral-partners/upgrade-plan.md`.

- **Send email** on a partner's page (any email-type message, or "Blank
  email") through `supabase/functions/send-partner-email` (owners/agency
  only, checked against `admin_users`; verify_jwt on). It sends with the
  practice's own `NURTURE_RESEND_API_KEY` / `NURTURE_SENDER_EMAIL`, from
  "<Signed by> at <Practice>", reply-to the sender's own email or the
  practice inbox (`lead_notification_email`). **Plain text only, from a
  personal-looking address** on the verified sending domain built from the
  sender's first name (`luke@communications.<domain>`, titles skipped),
  never the automated no-reply address: the first live test (HTML, no-reply
  address) landed in Gmail's Promotions tab. That address has no mailbox;
  Reply-To carries the real inbox. It refuses unfinished [brackets], partners with no valid email,
  and more than 100 partner emails in a day. A failed send is not logged and
  the error is shown. First outreach moves a Prospect to Contacted.
- **Easier to find (Luke, 2026-12-21):** a "Write an email" link under the
  partner's saved email address (`#pf-email-write`, shown only once an
  address is saved) jumps to the "Email or message" card with Blank email
  chosen and the cursor in Subject. The thank-you note now has a subject
  ("Thank you"), so it can be sent by email (logged as an email) or copied
  onto a card ("Log a handwritten card", logged as a thank-you note). The
  note to leave with the handout stays handwritten only.
- **Saved on the timeline:** sent emails keep their subject, text and
  recipient (`referral_partner_activities.subject/body/sent_to/resend_id`).
  A fixed reminder above the compose box: no client names or details.
- **Timeline** (was Activity): sent emails (open to read), calls, visits,
  notes, "They replied", stage changes (trigger
  `referral_partners_log_stage`, `activity_type 'stage'`, `detail`
  from/to), and each referral from `leads.referral_partner_id`.
- **They replied** logs that a reply came (date only, never its text) and
  points at the next follow-up. Replies themselves stay in the inbox they
  went to until the Resend upgrade + HIPAA work (plan step 12).
- People can insert only plain activity rows: never `stage`, and never
  rows with subject/body/sent_to/resend_id/detail (policy in 0082), so the
  timeline can be trusted. Last touch and Overview's "touches" skip stage
  rows (Overview also skips replies).
- Tested 2026-11-19 on Freedom's database in a rolled-back transaction
  (10 checks).

**Partner email wording (2026-11-19):** the Introduction and Follow-up
emails are short personal notes with one ask (a call or a drop-by), no list
of services, no "accepting new clients", no website link, subject "Quick
introduction" / "Following up". The fuller version landed in Gmail's
Promotions tab in Luke's live test; a plain two-line note landed in Primary.
Service details and the category note (care coordination with a release;
attorneys: therapy, not custody evaluations) now travel with the drop-off
note and handout. Keep partner emails this short.

## Referral partners: rhythm and going cold (2026-11-19, migration 0083)

Step 2 of `Counselor Marking Co./referral-partners/upgrade-plan.md`.

- **Priority** per partner (`referral_partners.priority`): Key (every 30
  days), Regular (60, the default), Occasional (90). Set in the partner's
  side panel ("How often to be in touch"), which also says when the next
  touch is due.
- **Rules** live in `partnerHealth()` (`src/lib/referralPartners.ts`), shared
  by the partners page and Today. Active partners only (never Prospect,
  Contacted, Meeting, Inactive or archived): **due** once the interval has
  passed since the last contact, **going cold** at 1.5x, and an active partner
  with no contact logged is due. **Stopped referring:** at least two
  referrals, and more than twice their usual gap (never under 60 days) since
  the last one.
- **Last contact** comes from the timeline, skipping notes and stage changes
  (a reply counts). Numbers come from the `referral_partner_health` view
  (security_invoker; anon revoked) so no screen pages through the whole
  history (1,000-row limit).
- Shown as "Time to reach out" on the partners page (stopped referring,
  then going cold, then due; partners with an upcoming follow-up date are
  left to Follow-ups due), colors on Last contact in the list and detail,
  and up to two "Reach out to ..." moves on Today.
- Tested 2026-11-19: 15 rule cases (tsx) and 9 database checks on Freedom in
  a rolled-back transaction.

## Referral partners: referral link and QR code per partner (2026-11-20, migration 0084)

Step 3 of `Counselor Marking Co./referral-partners/upgrade-plan.md`.

- Every partner has a `ref_code` (trigger `referral_partners_ref_code`,
  `make_partner_ref_code()`): the name as a slug cut at a whole word,
  `-2`, `-3` when taken, never changed by a rename (printed QR codes keep
  working). Existing partners were backfilled oldest first.
- The partner's page has a **Referral link** card: the link
  (`<site>/contact/?ref=<code>`), Copy link, Download QR code (1200px PNG),
  Print handout with this QR code (same handout, the partner's own QR), and
  how many inquiries came through it.
- `lib/adAttribution.ts` remembers `?ref=` in its own localStorage record
  (`partner-ref`, 90 days, latest partner link wins) so an ad click never
  replaces it; `readStoredAttribution()` merges it in as `partner_ref`.
- `submit-lead` links the inquiry (`referral_partner_id`, plus
  `leads.referral_ref_code` to show it came through the link) only when the
  code matches a current, unarchived partner, and names the partner in the
  new-inquiry email. The name-match trigger (0068) still only fills a
  partner when none is set.
- Inquiries shows "through <partner>'s referral link" under Came from.
- Tested 2026-11-20: 8 browser-memory checks (tsx) and 10 database checks on
  Freedom in a rolled-back transaction.

## Referral report (2026-11-20, migration 0085)

Step 4 of `Counselor Marking Co./referral-partners/upgrade-plan.md`.

- New page **Watch it work → Referral report** (`admin/analytics/referrals.astro`,
  nav key `analytics-referrals`, owners/agency): for 90 days, 12 months or
  all time, referred inquiries, clients, partners who referred, outreach
  touches; a by-partner table (referrals, clients, last referral, outreach to
  first referral); by type of partner; the typical days from first outreach
  to a first referral (median, all time); active partners who haven't
  referred yet; and referrals people reported ("doctor", "professional",
  "church") that aren't linked to a partner, with a link to Inquiries.
  Counts only, no client names.
- `referral_partner_health` gained `first_contact_on` (first email, call,
  visit... not notes, stage changes or replies).
- `lib/fetchAllRows.ts` pages past Supabase's 1,000-row limit for reports
  that need every row; the report uses it for referral inquiries and
  activity. The monthly report now loads only the last three months of
  partner activity instead of the whole history, and its Get referred
  header links to the Referral report.
- Partner pages open directly from `?partner=<id>`.
- Tested 2026-11-20: 5 database checks on Freedom in a rolled-back
  transaction; baseline hand count on Freedom (0 linked referrals, 8
  reported-but-unlinked in 90 days, 10 outreach touches).

## Referral partners: weekly email (2026-11-20, migration 0086)

Step 5 of `Counselor Marking Co./referral-partners/upgrade-plan.md`.

- `supabase/functions/send-partner-digest`: a Monday note to the owner with
  partners to reach out to (stopped referring, going cold, due), follow-ups
  due in the next 7 days, new referrals in the last 7 days by partner
  (counts only), and referrals reported but not linked. Plain email with
  links to Referral partners and the Referral report. **Never a client's
  name.**
- Off by default (`business.partner_digest_enabled`); "Weekly email" card on
  the Referral partners page (on/off, optional recipients in
  `partner_digest_email`, else `lead_notification_email`, and **Send me a
  test**). Nothing is sent on a week with nothing to report, and never twice
  within six days (`partner_digest_last_sent_at`).
- Auth: the schedule calls it with `DIGEST_CRON_SECRET` (verify_jwt off in
  `config.toml`); the admin test path checks the signed-in owner/agency
  session itself and sends only to that person. `{ dry_run: true }` with the
  schedule's secret returns the email without sending (for checks).
- **Schedule (per project, at launch):** pg_cron job
  `send-partner-digest-weekly`, `30 13 * * 1` (Mondays 8:30 am Eastern in
  winter), calling the function with the secret, same shape as
  `refresh-seo-rankings-weekly`.
- The due / going cold / stopped referring rules now live once in
  `supabase/functions/_shared/partnerHealth.ts`, re-exported by
  `src/lib/referralPartners.ts`, so the page, Today and the email agree.
- Tested 2026-11-20: 15 rule cases after the move, 3 database checks on
  Freedom in a rolled-back transaction (off by default, owner can turn it
  on, counselor can't).

## Referral partners: availability update (2026-11-20, migration 0087)

Step 6 of `Counselor Marking Co./referral-partners/upgrade-plan.md`.

- New outreach message **Availability update (who has openings)**
  (`availability_update` in `lib/outreachKit.ts`): one line per counselor
  whose website status is accepting ("has openings") or almost full ("has a
  few openings left"), with up to three specialties and "(recently joined
  our team)" for counselor pages added in the last 90 days. Full
  counselors are left out; if nobody has room it says so plainly and still
  invites referrals. Short, no links, subject "Quick update on openings"
  (Gmail Promotions lesson from step 1).
- **The website status is the source**, not the caseload meter, so the
  update never contradicts the site. Keep each counselor's availability
  current (Today already flags a full caseload still marked accepting).
- Sent one partner at a time with Send email (never a mass email);
  `send-partner-email` saves `detail = {"template": "availability_update"}`
  (it now records the kit template for every send) and the timeline says
  "Availability update sent".
- **Availability update** card on the Referral partners list: progress (X of
  Y active partners with an email this month/quarter), **Send to the next
  partner** (opens the next one with the update drafted; after a send it
  offers "Next partner (N left)"), and how often to be reminded
  (`business.availability_update_cadence`: monthly, quarterly, off).
- Today shows "Send this month's availability update" while active partners
  with an email haven't had one in the window.
- Tested 2026-11-20: wording previewed for both cases (openings / all
  full); 5 database checks on Freedom in a rolled-back transaction.

## Full caseload per counselor (2026-11-20, migration 0088)

Luke's call: "full" was the weekly client target x 1.5 for everyone, but
client mixes differ too much between counselors (on Freedom: 1.5x for Luke,
about 3.4x for Staci). Now:
- `counselor_caseload.full_caseload`: each counselor's own "Active clients
  when you're full" (Counselor settings; 1-200, blank = default).
- Default raised to weekly target x **2.0** (`CASELOAD_MULTIPLIER` in
  `src/lib/caseload.ts`). `targetCaseload(weekly, full)` uses the
  counselor's own number when set; `defaultCaseload(weekly)` is the
  suggestion shown as the field's placeholder.
- Every caseload screen passes it through: Counselor settings, Caseload,
  Today, Monthly report (including "caseload not set" and "stale" checks).
- Tested 2026-11-20 on Freedom in a rolled-back transaction: existing rows
  keep the default, 0 rejected, counselors save only their own number,
  owners can set anyone's.

## Referral partners: more than one contact (2026-11-21, migration 0089)

Step 7 of `Counselor Marking Co./referral-partners/upgrade-plan.md`.

- The partner's existing contact fields are the **Main contact**
  (`contact_name`, `email`, `phone`) plus a new `contact_role`. Everything
  built on them (digest, links, Today) keeps working unchanged.
- **Other contacts** (`referral_partner_contacts`: name, role, email, phone,
  notes; owners/agency only; removed with their partner): a card on the
  partner's page to add, edit and remove the office manager, front desk and
  so on. Included in "Your data" exports and in partner search.
- **To** on Send email: every contact with an email address (shown only when
  there's more than one). The greeting follows the chosen person ("Hi Dr.
  Lee," / "Hi Maria,"). `send-partner-email` takes `contact_id` (must belong
  to the partner) and saves `detail.contact`; the timeline shows "to Maria
  Gomez, maria@...".
- A partner counts as reachable for the availability update (page and
  Today) when any of its contacts has an email address.
- Tested 2026-11-21 on Freedom in a rolled-back transaction: role saved,
  owner adds/edits, blank name rejected, counselors and the public see and
  write nothing, contacts go with their partner.

## Referral partners: relationship owner (2026-11-21, migration 0090)

Step 8 of `Counselor Marking Co./referral-partners/upgrade-plan.md`.

- `referral_partners.owner_user_id` (admin_users, set null if they leave).
  Owners and the agency choose it ("Relationship owner" on the partner page:
  owners, agency and linked counselors), see the owner on each row, and can
  filter the list (All owners, Mine, Unassigned, each person).
- **Counselors** (staff linked to a counselor page) get **My referral
  partners** in the menu and see only the partners they own, same rule as
  their inquiries. They can edit details, log activity, send emails
  (`send-partner-email` now allows a counselor for their own partners),
  manage contacts, and add partners (owned by themselves). A guard trigger
  stops them archiving, reassigning or changing the referral link; there is
  no delete policy for them. Practice-wide parts (archive/delete, owner
  field, owner filter, faith setting, Weekly email, Availability update,
  link to the Referral report) carry `data-practice-only` and are hidden.
- `owns_partner(partner_id)` (security definer) backs the counselor
  policies on activities and contacts.
- Today: counselors see follow-ups and reach-outs for their own partners
  (not the practice-wide availability reminder); partner items open the
  partner directly (`?partner=<id>`).
- Note: for a counselor, a partner's referral count only includes inquiries
  assigned to them (they can't see the others), by design.
- Tested 2026-11-21 on Freedom in a rolled-back transaction (18 checks).

## Referral partners: seasonal touches (2026-11-21, migration 0091)

Step 9 of `Counselor Marking Co./referral-partners/upgrade-plan.md`.

- Calendar in `src/lib/seasonalTouches.ts` (six touches, by partner type):
  New year check-in (Jan 2-31: doctors, pediatricians, employers,
  therapists), Mental Health Awareness Month (May: everyone), Before fall
  ministry season (Jul 15-Aug 31: churches), Back to school (Aug 1-Sep 15:
  schools, pediatricians), Pastor Appreciation Month (Oct: churches),
  Holiday cards (Nov 15-Dec 20: everyone). Edit the list there to add or
  change touches for every client.
- While a touch is in season, the partners page shows a **Seasonal
  touches** card: progress (X of Y done), days left, and each active
  partner it applies to with Open and **Mark done**. Mark done logs an
  ordinary activity (`thank_you` or `email`) with
  `seasonal_key = '<key>-<year>'`, so each partner gets it once a year and it
  counts as contact. Counselors see and mark only their own partners.
- Today shows "<touch>: N partners to go" while any are left.
- Ethics line on both: cards and notes only, never a gift in exchange for
  referrals (ACA A.10.b).
- Tested 2026-11-21: date windows checked on 13 dates (edges and the
  August overlap); 6 database checks on Freedom in a rolled-back
  transaction.

## Referral partners: bulk import (2026-11-21, no migration)

Step 10 of `Counselor Marking Co./referral-partners/upgrade-plan.md`.

- **Import** on the Referral partners list (owners/agency only): upload a
  CSV or paste rows from Google Sheets/Excel (tabs work), with a
  downloadable template (Name, Type, Contact, Role, Email, Phone, Website,
  Address, Notes). Up to 500 rows, 2 MB.
- `src/lib/partnerImport.ts` (pure, tested): CSV parsing (quotes, commas
  and line breaks inside quotes), heading synonyms (Organization, Contact
  Person, E-mail...), partner types from everyday words (family practice ->
  doctor, pastor -> church, LCSW -> therapist, law firm -> attorney...;
  unknown -> Other with a warning), bad emails/websites dropped with a
  warning, websites given https.
- **Preview** before anything saves: new rows ticked; possible duplicates
  (same name ignoring punctuation and a leading "The", or same website
  domain, against existing partners or earlier rows) unticked; rows with no
  name skipped. Choose the stage and relationship owner for the batch, then
  import in batches of 100. Referral link codes are generated per row
  (same-name rows get -2, -3 in one batch; tested).
- Tested 2026-11-21: 29 parser and check cases (tsx), plus a same-name
  batch insert on Freedom in a rolled-back transaction.

## Archiving a counselor who leaves (2026-11-25, migration 0092)

Luke's spec (first used for Sophie Bowman leaving Freedom): when a
counselor leaves a group practice, everything about them comes off the
public site and the site stays true to the team that remains. Blog posts
they wrote stay, under their name; nothing links to their profile.

- **Where:** Counselor settings → "Leaving the practice" (owner/agency)
  opens `admin/archive-counselor` (`?page=<id>`), which shows the full
  effect before anything changes (rules in `src/lib/archiveImpact.ts`):
  service pages that keep their other counselors, services only they
  provide (checked to come down too), the rate range before and after,
  posts that stay, open inquiries assigned to or asking for them, and
  every sentence, typed price or typed team size to rewrite, each with an
  Edit link (Page text, or Website pages via its new `?page=`). A checkbox
  (on by default, Luke's call) turns off their login. The same screen
  lists archived counselors with "Bring back" (restores pages archived
  with them and offers a re-invite to the saved login email).
- **Database:** `pages.status` gains `archived`; `archived_at`,
  `archived_with` (a service archived along with a counselor),
  `archived_login_email`. `archive_counselor(page, service_ids,
  remove_login)` and `restore_counselor(page)`, security definer, owner
  or agency only. Turning off the login deletes the `admin_users` row,
  the same as Team → Remove. Nothing else is deleted.
- **Build (automatic):** `getPublishedPages()` reads archived rows in the
  same query and fills `src/lib/retired.ts`. Archived counselors drop out
  of every derived section (cards, service `team.items`, fees table, rate
  range, request form, Person schema). `renderCopy()` unlinks links to
  archived pages; `LinkCards`, `QuoteLinks` and `FactsStrip` drop them.
  `[...slug].astro` renders the old address as a noindex redirect (a
  profile to the Counselors Overview page, a service to the Services
  Overview page, else `/`), and the sitemap leaves it out
  (`loadArchivedPaths` in `sitemapDates.mjs`). Blog bylines keep the name
  and photo, without the profile link.
- **Text tokens:** `{rate_range}`, `{counselor_count}` (new, as a word:
  "five") and `{phone}` now work in search titles, descriptions and FAQs
  too (`fillPage` in `DesignedPage.astro`), not just block text. Write
  prices and team sizes with tokens so a rate change or a departure
  updates every sentence. The structured-data `priceRange` follows the
  live rates; `business.price_range` is only the fallback.
- **Not automatic:** prose that names the person, and anything typed as a
  number. The archive screen lists each one; rewrite them the same day.
- **Preview an archive before doing it:** `LAUNCH_PREVIEW=1
  LAUNCH_OVERLAY_FILE=<file> npx astro build` with
  `{ "pages": { "<slug>": { "status": "archived" } } }`.
- **Admin lists:** Today, Caseload, Counselor settings, Team's invite
  links and the referral digest skip archived counselors; Inquiries and
  the analytics keep every name so past inquiries still read right.

**Freedom (2026-11-25):** Sophie Bowman archived (login off; email kept), migration 0092 applied. Her 7 service pages kept their other counselors; no service was hers alone. 14 text blocks and 13 pages rewritten (her mentions removed; "$50 to $165" and "six counselors" now `{rate_range}` / `{counselor_count}`; child-teen and grief descriptions now "From $100" / "$100 to $115"), `business.price_range` $100-$165. Range is now $100 to $165, five counselors. Her two articles stay up under her name. Commits `7ae0e1f`, `2ffe8c7`.

## Shorter admin menu and plain words (synced from the template 2026-12-08, template `b4fd215`)

Phase 5 steps 1 and 2: Links and listings (Links, Psychology Today) and
Articles (Plan, Posts, Results, Free guides) are tabbed menu items, Suggestions
is off the menu (the TMC login sees pending ones on Today), admin screens use
plain words, and `scripts/check-admin-words.mjs` runs before every build. Full
notes: the template's `CLAUDE.md`, "Phase 5, steps 1 and 2". No migration. All
16 files matched the template's previous version before the copy.

## "Your website" and simpler heavy screens (synced from the template 2026-12-08, phase 5 step 3)

Same files as the template's "Phase 5, step 3" section (see the template
`CLAUDE.md` for details): Website pages and Page text are one screen,
**Your website** (`/admin/content/page-copy/`; `/admin/content/page-text/`
redirects there with `?page=`), with each page's words first and "How
this page shows on Google" at the bottom. Every Freedom page uses a
designed layout, so "Words on the page" is the block editor on every page
except the legal ones. Counselors see their own profile's words and send
changes as suggestions. Inquiries: one line of status chips, rare tools
under More. Counselor settings: Availability, Credentials and training,
Caseload, each saved on its own. Posts show views per article.
Freedom's own `src/designs/home.blocks.ts` hint was reworded the same way
as the template's ("the Page headline, at the top of this screen").
`_shared/marketingSteps.ts` changed (link text "Open Your website"):
redeploy the functions that import it so the weekly email matches.

## Practices change their own words (synced 2026-12-08, migration 0099)

Same as the template's section of that name. Freedom moves from
`restricted` to `full`: the owner logins save words and photos directly,
and each counselor saves the words on their own profile page. Page
headline, Google snippet and main search stay with Therapy Marketing Co.
**Applied to Freedom's database 2026-12-08** (Manual mode), after a
rolled-back test of 7 cases passed: counselor saves own page (yes), another
counselor's page (blocked), own headline (blocked); owner saves homepage
words and older word fields (yes), Google snippet (blocked); TMC Assistant
saves words (blocked). Checked afterward: tier `full`, `can_edit_page_blocks`
exists, the three write rules use it.

## Growth agents read page words (synced 2026-12-08, migration 0100; applied 2026-12-08)

Same as the template's section of that name. Copied here, **not yet
applied** to Freedom's database (apply in Manual mode with Luke's OK;
read-only check 2026-12-08: 50 pages, 479 text blocks, about 270 kB).
Freedom is on Self-Guided, so its wording fixes reach the practice as
proposed marketing steps that TMC approves first.

## Page words version history (synced 2026-12-08, migration 0101; applied and LIVE 2026-12-08, 518 starting versions)

Practices save their own words (0099), so every saved version of each
section is kept in `page_word_versions` (by trigger on `content_blocks` and
on the older word fields of `pages`: hero_subhead, storybrand_*, copy,
plan_steps, faqs, concerns; never the headline, snippet or main search).
Each row is the section's value after a save (null = cleared), with the
role that saved it (never a name). The words at migration time are copied
in once (`is_starting_copy`), and the newest 30 versions per section are
kept. Read access: agency, owner, and a counselor for their own page. No
insert/update/delete policies: only the triggers write. Your website shows
"Earlier versions of this page's words" (`src/lib/pageWordHistory.ts`)
with "Put these words back", which calls `restore_page_words(id)`: it runs
as the caller (security invoker), so the same edit rules as a normal save
apply, and the restore itself becomes a new version. The table is in the
Your data export, so apply the migration before deploying this code.


## Phase 5, steps 4 and 5 (2026-12-09, synced from template `3c26034`, no migration)

New Settings → Emails screen (inquiry notifications, automatic reply, Monday
email; Business info keeps only what the website shows), phone fixes at
375px, em-dashes refused by the admin words check, and empty screens that say
what to do first. `send-partner-digest` redeployed (its shared step links and
footer changed). Full detail: template `CLAUDE.md` "Phase 5, steps 4 and 5".

## Your Fill Plan (live 2026-12-17)

Synced from the template (`7a0fc86`, `1f85d9f`); how it works: template
`CLAUDE.md` "Your Fill Plan". Migrations 0103 and 0104 applied 2026-12-17 after
a trial run that cancelled itself (113 of 113 inquiries counted, partner report
unchanged, access rules checked). `send-partner-digest` redeployed.

Same-day fix (template "open spots per counselor"): the first target read 2
inquiries a month. Open spots are now added up counselor by counselor (30, not
8), and until the practice answers "how many clients finish", the plan assumes
2 per counselor a month, labeled a starting guess.

Only Today, Caseload and Your data use `src/lib/inquiries.ts` here. The other
screens still read `leads` directly, as before; the rest of the template's
inquiry switch waits for the AWS move. Build compared before and after: all 72
public files have the same words and layout.

## Partner finder (half-done steps, piece 1, 2026-12-21)

Referral partners has a "Find partners near you" panel (also opened by
`?find=1`, which the "Add your first 3" and "Grow to 10" steps link to).
`src/lib/partnerFinder.ts` holds the partner types and the approved table
(practice's services -> types shown first; other therapists always; Christian
schools only for faith practices, by the `offers_faith_integration` setting
or a faith service). Services come from Service Page and Service Hub titles
plus counselor specialties; places from Business info's city and state plus
Service Area pages (`area_served_name`; regions like "Southern Indiana" are
skipped). Searches open Google or Google Maps in a new tab; nothing is sent.
"Add ... to my partners" opens Add partner with the type picked. The outreach
kit's Introduction email has its own wording for "Psychiatrist / other
therapist" partners (two-way, full counselors left out). Wording approved by
Luke: `Counselor Marking Co./half-done-steps/copy/01-partner-finder.md`.
Tests: `npm run test:finder`. No migration. Synced from template `94b2fee`.

## Google post library (half-done steps, piece 2, 2026-12-21)

The Google profile page (`/admin/analytics/gbp/`) has a "Your Google posts"
section (`#posts`, shown even when insights aren't connected): this month's
two ready posts and the rest of the year, each with Copy post, Copy link and
the button to pick in Google. The monthly "Post an update on your Google
profile" step links there ("See this month's post"). `src/lib/postLibrary.ts`
holds the 12 seasonal posts and 7 rotating practice posts (openings, meet a
counselor, service spotlight, new article, first session, fees, telehealth),
filled from the practice's live pages: name, city and state, Service Page /
Service Hub titles and search descriptions, counselor specialties, openings,
telehealth and fees, recent articles. Posts that don't fit are skipped (June
Men's Health only for practices that list men's work; openings only when
someone has room; an article only within 60 days; fees only when published).
No faith lines, no phone numbers, no promises; the openings post uses "Book".
Nothing is posted from the platform. Wording approved by Luke:
`Counselor Marking Co./half-done-steps/copy/02-post-library.md`. Tests:
`npm run test:posts`. No migration. Synced from template `86ce3a4`.

## Talk kit (half-done steps, piece 3, 2026-12-21, migration 0105)

Wording approved by Luke 2026-12-21
(`Counselor Marking Co./half-done-steps/copy/03-talk-kit.md`). The small
part of giving a community talk; building, citing and presenting the talk is
the Talk Builder, its own project (`Counselor Marking Co./talk-builder/plan.md`).

- **"Plan a talk"** on Referral partners (also `?talk=1`) opens the kit
  (`src/lib/talkKit.ts`): the rules (no client stories, a talk not a
  session, teach don't sell, review the event only and never one person, no
  referral payments), who to ask (9 host types with who to contact and what
  they usually want; Christian schools only when the practice offers
  faith-integrated counseling), "Add one as a partner" (preselects the
  partner type), after the talk, and the event card link in Reviews.
- **How often:** "How often would you like to give a talk?" (every 3 or 6
  months, or once a year) saves `business.talk_cadence_months` (0105,
  default 3). Owners only (`data-practice-only`).
- **Emails** in each partner's "Email or message" list (`outreachKit.ts`):
  "Ask to give a talk", "Talk: follow-up", "Talk: thank you to the host".
  `[topic]` is left for the counselor; the bracket check stops it going out
  unfilled. `{audience}` by partner type (`talkAudience`).
- **Step `next-talk`** ("Plan your next talk", Get referred, recurring,
  45 minutes, can skip) in `_shared/marketingSteps.ts`. It repeats on the
  practice's schedule through `repeatFor` (`StepFacts.talkEveryDays`, from
  `BUSINESS_STEP_COLUMNS`). Done for You: stays with the practice. Checks in
  `npm run test:fill`. Changing the step means redeploying
  `send-partner-digest`. **Apply 0105 before deploying**: the step facts
  read `talk_cadence_months`, and a missing column would empty the business
  facts.

## Article helper (half-done steps, piece 4, 2026-12-22, migration 0107)

Wording approved by Luke 2026-12-22
(`Counselor Marking Co./half-done-steps/copy/04-article-helper.md`). No AI:
the counselor's own answers become the first draft of an article.
- **Where:** the post editor (`admin/blog.astro`), only on posts started from
  the content plan ("Draft blog post"), in the `#ah-card` box under "Drafting
  from your Content plan". It follows `renderPlanContextPanel()`: when that
  panel shows, `openArticleHelper()` loads the plan item's answers. Open on an
  empty post, folded once the post has words.
- **Two kinds:** "Answer a question" (picked when the item has a
  `target_question`; the title starts as the question, the opening answer goes
  straight under the title with no heading) and "Teach about a topic" (title
  starts as the content plan topic, with a hint). Five questions each plus an opening; headings,
  questions and wording live in `src/lib/articleHelper.ts`
  (`KIND_QUESTIONS`); `npm run test:articles`.
- **Saved** as typed (debounced) in `content_plan_items.writing_answers`
  (`{kind, answer:{opening,q1..q5}, teach:{...}}`, 0107). 0107 also adds
  `writing_answers` to `enforce_content_plan_staff_update()`, so an assigned
  counselor can save answers on their own item and nothing else changes for
  them. `agent_snapshot()` names its content plan fields, so answers never
  reach the growth agents.
- **"Put my answers in the post"** writes Markdown into the editor (opening
  first, then `## heading` per answered question; blanks skipped); if the post
  has words it asks Add below / Replace / Cancel. No closing line: article
  pages already end with the request box.
- **Search checks are notes, not locks** (`titleNotes()`): an "Answer a
  question" title that drops the question's main words (two-thirds rule on
  the first five letters of each main word), any title over 60 characters,
  and a live word count with a note past 70 words on the opening.
- **Also fixed:** `.t-card h2` (card titles) was shrinking every Heading 2
  inside the post editor to 13px grey; `.t-card .prose h2` restores it.
- Step `next-article`'s how-to now points to the helper (redeploy
  send-partner-digest after changing `marketingSteps.ts`).

## Talk Builder, phase 1: plan and outline (2026-12-21, migration 0106)

Plan `Counselor Marking Co./talk-builder/plan.md`, wording approved by Luke
2026-12-21 (`talk-builder/copy/01-plan-and-outline.md`). Get referred →
**Talks** (`src/pages/admin/talks.astro`): every counselor builds their own
talks; owners and the agency see every talk (Counselor column) and can copy
one, but edit only their own. Staff see Talks only when linked to a counselor
page (`applyNavAccess`).

- **Logic** in `src/lib/talkBuilder.ts` (`npm run test:talks`): statuses,
  lengths, audiences, the five Plan questions, 7 structures with section
  shares (one follows the Pyramid Principle; never name Minto on screen),
  `allocateMinutes` (largest remainder, so sections always add up to the
  length exactly), the time check, the written opening and closing (the
  "believe or do" answer goes in as a bracketed speaker note, since answers
  rarely fit a fixed sentence), takeaways (a section's "Say it in one line",
  ticked; more than three warns), vague objective verbs, and the handout.
- **Table `talks`** (0106): RLS = admins read all; everyone reads, adds,
  changes and deletes only their own (`owner_user_id = auth.uid()`);
  `enforce_talk_partner` stops linking a partner the user can't see.
  Sections, answers, objectives and the handout are jsonb. The handout is
  built live from the talk until edited (`talks.handout`); "Refresh from my
  talk" sets it back to null (keeping the website page).
- **After the talk:** "Mark as given" adds one `talk` activity ("Gave a talk")
  to the host's timeline (`given_logged_at` stops a second one), links the
  thank-you email (`/admin/referral-partners/?partner=<id>&template=talk_thanks`)
  and offers to move the host to Active partner. The partner page has a
  "Talks with this host" section and "Plan a talk for {partner}"
  (`/admin/talks/?new=1&partner=<id>`); the talk kit links to Talks.
- **Writing help** = Edge Function `talk-assist` (Claude, `claude-opus-5-5`,
  server-side refusal fallbacks on). Actions outline, tighten, points,
  takeaways, objectives. It loads the talk through the caller's session (only
  the talk's owner), never cites or invents a source (`stripCitations` in
  `_shared/talkRules.ts` turns any "(Author, 2021)" into "[Needs a source]"),
  never logs talk text, and caps requests per New York day for the whole
  practice (`take_talk_assist`, table `talk_assist_usage`). Suggestions show
  as drafts with Use this / Use and edit / Discard; nothing changes until one
  is picked. **Secrets:** `ANTHROPIC_API_KEY` (Luke sets it in Supabase;
  without it the screen says writing help isn't available) and optional
  `TALK_ASSIST_DAILY_CAP` (default 100). **Writing help is hidden until the key
  is set:** Talks asks `talk-assist` for `{action: 'status'}` when it opens
  (needs a login, uses no allowance) and shows the buttons and their notes
  only when it answers `ready: true` (`html.tb-ai-ready`). Adding the key
  turns it on with no redeploy. Freedom waits on the key until TMC has
  revenue (Luke, 2026-12-22).
- **Deploy order:** apply 0106, then deploy `talk-assist`, then the site.
  `send-partner-digest` changes only because the `next-talk` step's third line
  now points to Talks. Talks is in the "Your data" export.
- **Sample practice:** the mock server answers `talk-assist` with fixed
  drafts (`MOCK_TALK_ASSIST=limit|error` shows the two error messages).

On Freedom: synced from template `b8ab627` 2026-12-21. Freedom's referral partners page differs from the template's on purpose, so the Talks changes were applied as a patch rather than copied.

## "Your website": the page as a guided outline (12/25/2026, no migration)

Luke: the screen overwhelmed first-time users, who didn't know the page's
sections or why they're in that order. Now (`PageBlocksEditor.astro`,
`lib/pageBlocksEditor.ts`):
- Every designed page shows as a numbered outline of its sections, with only
  one open at a time. Each row shows what the section does, a peek at its
  first words, or an "Empty" tag (empty sections don't show on the site).
- An open section starts with a note: Why it's here, What to change, Leave
  alone. The notes and each design's one-time intro (dismissed with "Got it",
  `localStorage` key `pt-intro-seen`) live in `src/designs/sectionGuides.ts`,
  keyed by design id and the section name from its `*.blocks.ts`.
  **When you add or rename a section in a `*.blocks.ts`, add or rename its
  note too.** Notes follow `platform-ux/rules.md`: plain words, no framework
  names, no em-dashes, no promised outcomes.
- The locked page headline moved into section 1, and text boxes grow with
  their words.
- Defaults: the "Note under in person / online" default is blank in the
  template, since it used to name Kentucky and Indiana. Freedom keeps that line,
  marked FREEDOM-ONLY in its four blocks files. The counselor page's Faith
  heading default is also blank now, so an empty Faith section hides.

## Articles screen (redesigned 12/29/2026, no migration)

One screen, `admin/content-plan.astro`, replaces the content plan board and the
posts list. `/admin/blog` forwards to it, so older notes that name
`admin/blog.astro`'s editor now mean this file. Approved by Luke; audit and
pictures in `Counselor Marking Co./platform-ux/screens/articles/`.

- **List** (`src/lib/articleList.ts`, `npm run test:articles`): Write these
  next (overdue first), Ideas for later, Going live soon, On your website, Done.
  Website pages are off this list (Luke, 12/29/2026): a line under the articles
  opens them at `?pages=1` until their own screen is built (`Counselor Marking
  Co./platform-ux/screens/pages-plan/`). An article shows once: the article itself says where it
  stands, not its idea's status. A writer or a date moves an idea up
  (`plannedStatus`).
- **Writing** is three steps, one open at a time, plus the "Before it goes
  live" checklist (`articleChecklist`, same rules as `saveProblem`). An article
  with no idea has no step 1 (the answers save on the idea). The questions
  inside step 1 also open one at a time (`openQuestion`), starting at the first
  unanswered one; closed ones show "Answered" and the start of the answer.
- **Drafts save as you type**, one save at a time (`save()` waits its turn, so
  a draft is never created twice), and again on the way out. No title yet =
  saved as `UNTITLED`, shown as blank. Live and scheduled articles wait for
  "Save changes".
- **The web address** follows the title while it's a draft (`freeAddress`
  avoids taken ones), and locks once published.
- **Only drafts can be deleted.** Take a live article off the website first;
  deleting a live one used to leave it up until the next site update.
- **Written by** is a picker of the counselor profiles, with credentials from
  the profile, or "Someone else". Topic starts on "Pick one", never a silent
  default.
- **Links:** `?write=<plan id>`, `?plan=<plan id>`, `?article=<page id>`.
- **Connected sites (0102)** plan here and mark articles done; no editor.
- The assignment email says it in plain words too
  (`notify-content-assignment`; redeploy it, and `send-partner-digest` for the
  step wording in `marketingSteps.ts`).

## Saving and publishing articles (12/29/2026, no migration)

Rules in `src/lib/articlePublishing.ts` (`npm run test:publishing`), shared by
the Articles editor (`admin/blog.astro`) and the site build.

- **A Google title or headline someone wrote is never replaced.** Only one we
  made from the old title follows the title when it changes. New articles get
  "<title> | <practice name>". `internal_links` and `nav_placement` are set
  once, at creation. (Every save used to write "<title> | Blog"; it replaced
  two of Freedom's approved titles.)
- **A published article stays up while it's edited.** It has "Save changes",
  no "Save draft"; "Take it off the website" asks first and turns it back into
  a draft. A live article's date can't be moved into the future.
- **A future date waits.** `getPublishedPages()` leaves the article out until
  its date (Eastern time, `PRACTICE_TIME_ZONE`).
  `.github/workflows/publish-due-articles.yml` checks each morning and runs
  the deploy only when something due isn't live. Any other deploy that day
  publishes it too. GitHub pauses scheduled workflows after 60 days without a
  push to a public repo (it emails first; click Enable): the check is its own
  file so the real deploy is never paused with it.
- **A draft needs only a title.** Leaving with unsaved changes asks first.
- "Today" is the practice's date, never UTC, which is tomorrow by evening.

## Your website: "What to work on" and page guides (12/31/2026, migration 0112)

"Your website" has two tabs for owners and TMC: **What to work on**
(`admin/content/pages.astro`, opens first) and **All pages**
(`page-copy.astro`). Counselors go straight to their own page. Audit and
pictures: Counselor Marking Co./platform-ux/screens/pages-plan/.

- **When a page slipped:** `_shared/searchSlips.ts` (3+ places below the
  search's usual spot, which is frozen when the slip starts). Researched at 3
  weeks, listed at 4. The growth agents keep a copy
  (`tmc-growth-agents/scripts/sync-search-slips.mjs`): run it after a change.
- **The list:** `src/lib/pageWork.ts`, pure, `npm run test:pages`. Fix these
  (only pages whose guide is ready), Create these, Already planned, Fixed
  waiting on Google, and one quiet line for dips.
- **Guides:** `page_guides`. Only the assistant files them
  (`agent_file_page_guide`); people change them only through
  `page_guide_update()` (check a fix off, published, skip the rest). A page
  becomes `fixed` once its changes are live, with a check 28 days later.
- **In the Page Builder:** `src/lib/pageGuideEditor.ts` (banner, panel, "Change
  this" / "Fixed" / "Leave as is"). Works for framework pages and original
  designs. A fix's `block` is a block key, or `faqs`.
- **Done for You:** the practice sees "We're fixing this" and no buttons.
- **"Create it"** opens the new-page check with `?name=&search=&idea=` filled in.
- The `search-drop` step now appears once per ready guide and opens it. Tracked
  positions are no longer loaded for the steps.
- `content-plan?pages=1` is only for counselors and connected sites.

## Monthly report: "What we found and did" (01/02/2027, migration 0113)

A second tab on Monthly report (`admin/analytics/work.astro`), one month at a
time. **Done for You owners only**, plus TMC on every site; `adminAuth.ts`
adds the tab once it reads `business.service_plan`, and a Self-Guided owner
who opens the address goes to Results. Plan and pictures: Counselor Marking
Co./platform-ux/screens/monthly-report/. It replaced TMC's monthly PDF.

- **Rules:** `src/lib/monthWork.ts`, pure, `npm run test:month`. Drops show as
  plainly as wins; "up" and "down" both take 3 places; a fix is never said to
  have caused a result; only work with a saved date is listed.
- **A week many searches dipped:** 4 or more, and 1 in 7 of those compared.
  "Nothing to fix" only when most came back the next week.
- **Who did it** comes from a saved role. Nothing saved, no claim.
- **Opens on last month** for the first 7 days of a month.
- **0113:** `page_guides.fixed_by_role`; a slip filed again keeps its first
  date; `approved_page_changes()` (the owner's read of approved titles,
  descriptions and wording, without notes or reasons); `report_items`, numbers
  the agents file through `agent_file_report_item()` (Google Maps changes, and
  where a page sits after an approved change). The screen writes the sentences.

## Search rankings: three tabs (01/02/2027, no migration)

Replaces the single screen from phase 3. Plan and pictures: Counselor Marking
Co./`platform-ux/screens/search-rankings/`. Rules in `src/lib/searchRankings.ts`
(`npm run test:rankings`), one shared load in `src/lib/searchRankingsView.ts`.

- **Overview** (`analytics/seo`): the stat cards and every tracked search, best
  spot first. The page named is the one Google usually shows, then the page
  written for the search, then the page about the same topic
  (`coveringPage`, built on `_shared/searchTargets.ts`). "No page yet" only
  when none of those exist. Before this, only an exact main-search match
  counted, which was wrong for 51 of Freedom's 76 searches; now 4.
- "Slipped MM/DD/YYYY" only for a slip of 4 weeks or more (`searchSlips.ts`).
  A search missing for one week says so and isn't "New" when it returns.
- **What to do** (`analytics/seo-pages`): one row per page, each page in one
  group. First: a guide that's ready, then spots 11 to 20. "Leave these for
  now": slipped with no guide yet, dipped, or just fixed (same as "What to
  work on"). Then page 1, then further back. Pages just off page 1 name up to
  two of the practice's own pages to link from (`linkFrom`; page text loads
  only when a row is opened).
- **New searches** (`analytics/seo-new`): one row per topic that no page or
  draft covers. "Create a page" opens the Page Builder's overlap check;
  "Save as an article idea" adds to `content_plan_items`. "Plan it" is gone.
- Done for You owners see "We're fixing this" and no steps. Connected sites
  name pages from the addresses Google shows and get no "Create a page".
- TMC's priority label is hidden from the list but still edited in the form.
