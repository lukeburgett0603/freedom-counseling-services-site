// JSON-LD generation, per frontend-site-builder's references/schema-markup.md.
// Same rules as the Wix version: one canonical business entity referenced by
// @id everywhere else, never invent a property value, no self-serving
// Review/AggregateRating markup, FAQPage only on pages with real visible Q&A.
import { licensedStates } from './places.ts';
import type { Business, Page } from './pages';
import { pageUrl } from './url';

function businessId(siteUrl: string): string {
  return `${siteUrl}/#business`;
}

// The one place the full business entity is declared (Homepage only).
export function buildBusinessSchema(business: Business, siteUrl: string) {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': business.business_subtype,
    '@id': businessId(siteUrl),
    name: business.display_name,
    url: siteUrl,
  };

  if (business.legal_name) schema.legalName = business.legal_name;
  if (business.logo_url) schema.logo = business.logo_url;
  if (business.founding_year) schema.foundingDate = `${business.founding_year}-01-01`;
  if (business.price_range) schema.priceRange = business.price_range;
  if (business.telephone) schema.telephone = business.telephone;
  if (business.email) schema.email = business.email;

  if (
    business.street_address ||
    business.address_locality ||
    business.address_region ||
    business.postal_code
  ) {
    // schema.org's PostalAddress has no separate suite/unit property —
    // street_address_2 gets folded into streetAddress here, the same
    // way every other renderer of this address combines the two.
    const streetAddress = [business.street_address, business.street_address_2].filter(Boolean).join(', ');
    schema.address = {
      '@type': 'PostalAddress',
      ...(streetAddress && { streetAddress }),
      ...(business.address_locality && { addressLocality: business.address_locality }),
      ...(business.address_region && { addressRegion: business.address_region }),
      ...(business.postal_code && { postalCode: business.postal_code }),
    };
  }

  if (business.latitude != null && business.longitude != null) {
    schema.geo = {
      '@type': 'GeoCoordinates',
      latitude: business.latitude,
      longitude: business.longitude,
    };
  }

  if (business.opening_hours) schema.openingHoursSpecification = business.opening_hours;
  if (business.same_as?.length) schema.sameAs = business.same_as;
  if (business.photos?.length) schema.image = business.photos;
  if (business.google_maps_url) schema.hasMap = business.google_maps_url;

  return schema;
}

export function buildWebsiteSchema(business: Business, siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: business.display_name,
    url: siteUrl,
  };
}

export function buildServiceSchema(page: Page, siteUrl: string) {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: page.title,
    provider: { '@id': businessId(siteUrl) },
  };
  // `purpose` is internal planning metadata (has held things like pricing
  // tiers) — never surface it in public output. `meta_description` is the
  // field written for public consumption, same as it is in <head>.
  if (page.meta_description) schema.description = page.meta_description;
  if (page.area_served_name) schema.areaServed = page.area_served_name;
  schema.url = pageUrl(siteUrl, page.slug);
  return schema;
}

export function buildArticleSchema(page: Page, siteUrl: string, hasBlog: boolean) {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': hasBlog ? 'BlogPosting' : 'Article',
    headline: page.h1 ?? page.title,
    publisher: { '@id': businessId(siteUrl) },
  };
  if (page.author_name) schema.author = { '@type': 'Person', name: page.author_name };
  if (page.date_published) schema.datePublished = page.date_published;
  if (page.date_modified) schema.dateModified = page.date_modified;
  if (page.images.hero) schema.image = page.images.hero.url;
  if (page.meta_description) schema.description = page.meta_description;
  // Google's own Article structured-data example includes this — an
  // explicit self-reference declaring this URL as the article's one
  // canonical location, not left implicit via the <link rel="canonical">
  // tag alone.
  if (page.slug) {
    schema.mainEntityOfPage = { '@type': 'WebPage', '@id': pageUrl(siteUrl, page.slug) };
  }
  // Real, computed from the actual body — never a hand-typed estimate that
  // can drift out of sync with the content.
  if (page.copy) schema.wordCount = page.copy.trim().split(/\s+/).length;
  // The KeyTakeaways card (see ContentPillar.astro) is genuinely a summary
  // of the piece — `abstract` is the schema.org property for exactly that,
  // and only ever reflects what's actually rendered on the page.
  if (page.key_takeaways.length > 0) schema.abstract = page.key_takeaways.join(' ');
  if (page.category) schema.about = page.category;
  return schema;
}

// The single source of truth for which real, already-declared facts
// describe a Counselor Profile page's Person entity. Two very different
// readers need this same list: buildPersonSchema() below (feeds Google's
// invisible JSON-LD) and the counselor-facing writing guidance shown in
// admin/content/page-copy.astro (feeds a human writing their own bio,
// reminding them these are real facts worth naturally mentioning). Add a
// fact here once and both pick it up automatically — the alternative
// (each reader independently listing the fields it cares about) is
// exactly the "two lists that happen to agree today, with nothing
// stopping them from silently drifting apart tomorrow" shape this
// project has hit before elsewhere. Each entry names the real
// schema.org `Person` property it maps to, alongside a short label
// meant for display to a non-technical reader — never invented, only
// fields the page actually has set.
//
// Deliberately typed on a minimal structural shape rather than the full
// `Page` type — the admin UI reader only ever has its own narrower local
// row type in scope (it fetches a subset of columns, not every `Page`
// field), and this function only ever touches these specific fields
// anyway. Requiring the full `Page` type would force that caller to
// either over-fetch columns it doesn't use or fight a type mismatch for
// no real benefit.
//
// Returns one entry per atomic real fact — including one per specialty
// and one per modality, not a single joined string — because two
// different things need two different shapes from the same data:
// buildPersonSchema() needs a real string[] for `knowsAbout` (schema.org
// expects an array, not one comma-joined value), while the admin
// guidance panel wants to group and display them together. Keeping this
// function's output atomic and letting each reader shape it how it
// needs is simpler than baking one reader's formatting into the shared
// source of truth.
export function getPersonEntityTerms(
  page: {
    credentials: string | null;
    professional_title?: string | null;
    specialties?: { label: string; page_slug: string | null }[] | null;
    modalities?: string[] | null;
  }
): { label: string; value: string; schemaProperty: string }[] {
  const terms: { label: string; value: string; schemaProperty: string }[] = [];
  if (page.credentials) {
    terms.push({ label: 'Credentials', value: page.credentials, schemaProperty: 'honorificSuffix' });
  }
  if (page.professional_title) {
    terms.push({ label: 'Professional title', value: page.professional_title, schemaProperty: 'jobTitle' });
  }
  for (const specialty of page.specialties ?? []) {
    terms.push({ label: 'Specialty', value: specialty.label, schemaProperty: 'knowsAbout' });
  }
  for (const modality of page.modalities ?? []) {
    terms.push({ label: 'Modality', value: modality, schemaProperty: 'knowsAbout' });
  }
  return terms;
}

export function buildPersonSchema(page: Page, siteUrl: string) {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: page.title,
    worksFor: { '@id': businessId(siteUrl) },
  };
  // Multiple terms can map to the same schema property (every specialty
  // and modality maps to `knowsAbout`) — the first one sets it, a second
  // promotes it to an array, a third+ just appends. Generic on purpose:
  // this coalescing works for any future property that gains more than
  // one contributing term, without needing to special-case a property
  // name here.
  for (const term of getPersonEntityTerms(page)) {
    const existing = schema[term.schemaProperty];
    if (existing === undefined) {
      schema[term.schemaProperty] = term.value;
    } else if (Array.isArray(existing)) {
      existing.push(term.value);
    } else {
      schema[term.schemaProperty] = [existing, term.value];
    }
  }
  // See buildServiceSchema above — purpose is internal-only, never public.
  if (page.meta_description) schema.description = page.meta_description;
  if (page.images.headshot) schema.image = page.images.headshot.url;
  schema.url = pageUrl(siteUrl, page.slug);
  // Core facts from Counselor settings (Page Builder, migration 0110). Only
  // what the counselor entered; nothing is inferred.
  const credentials: Record<string, unknown>[] = [];
  if (page.license_number || page.credentials) {
    const license: Record<string, unknown> = { '@type': 'EducationalOccupationalCredential', credentialCategory: 'license' };
    license.name = page.professional_title || page.credentials;
    if (page.license_number) license.identifier = page.license_number;
    // validIn takes a place (AdministrativeArea); recognizedBy would need an organization.
    if (page.license_state) license.validIn = licensedStates(page).map((name) => ({ '@type': 'State', name }));
    credentials.push(license);
  }
  for (const t of page.trainings ?? []) credentials.push({ '@type': 'EducationalOccupationalCredential', name: t });
  if (credentials.length) schema.hasCredential = credentials;
  if (page.school) schema.alumniOf = { '@type': 'CollegeOrUniversity', name: page.school };
  return schema;
}

// Counselor pages are profile pages: the Person is the page's main entity
// (Page Builder, 12/26/2026). The Person keeps its own @context-free shape
// inside, and the page carries the date it last changed.
export function buildProfilePageSchema(page: Page, siteUrl: string) {
  const { ['@context']: _ctx, ...person } = buildPersonSchema(page, siteUrl);
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: pageUrl(siteUrl, page.slug),
    mainEntity: person,
  };
  if (page.date_modified) schema.dateModified = page.date_modified;
  return schema;
}

// The practice, short form: who it is and how to reach it, from Business info.
function businessBrief(business: Business, siteUrl: string, withOffice: boolean): Record<string, unknown> {
  const full = buildBusinessSchema(business, siteUrl);
  const keys = ['@type', '@id', 'name', 'url', 'telephone', 'email', ...(withOffice ? ['address', 'geo', 'openingHoursSpecification', 'hasMap'] : [])];
  return Object.fromEntries(keys.filter((k) => full[k] !== undefined).map((k) => [k, full[k]]));
}

/** A list of pages (or full items) in the order they're shown. Null when there's nothing to list. */
export function buildItemListSchema(name: string, items: ({ name: string; url: string } | { item: Record<string, unknown> })[]): Record<string, unknown> | null {
  if (!items.length) return null;
  return { '@context': 'https://schema.org', '@type': 'ItemList', name, itemListElement: items.map((i, n) => ({ '@type': 'ListItem', position: n + 1, ...i })) };
}

// A location page is a page about a place, and the practice serves that
// place. The address and hours are added only when the office is there.
export function buildServiceAreaSchema(business: Business, page: Page, siteUrl: string): Record<string, unknown>[] {
  const place = page.area_served_name ?? page.title;
  return [
    { ...buildWebPageSchema(page, siteUrl), about: { '@type': 'Place', name: place } },
    { '@context': 'https://schema.org', ...businessBrief(business, siteUrl, page.location_reason === 'office'), areaServed: { '@type': 'Place', name: place } },
  ];
}

export function buildContactPageSchema(business: Business, siteUrl: string, page: Page) {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: page.title,
    url: pageUrl(siteUrl, page.slug),
    // Phone, email, address and hours belong to the practice, not the page.
    mainEntity: businessBrief(business, siteUrl, true),
  };
  if (page.meta_description) schema.description = page.meta_description;
  return schema;
}

// Fees: the page, with the range of what a session costs, from the
// counselors' own rates. No rates set means no prices are claimed.
export function buildFeesSchema(page: Page, siteUrl: string, rates: number[]): Record<string, unknown> {
  const schema = buildWebPageSchema(page, siteUrl);
  if (rates.length) {
    schema.mainEntity = {
      '@type': 'Service',
      name: 'Counseling session',
      provider: { '@id': businessId(siteUrl) },
      offers: {
        '@type': 'Offer',
        priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'USD', minPrice: Math.min(...rates), maxPrice: Math.max(...rates) },
      },
    };
  }
  return schema;
}

export function buildWebPageSchema(page: Page, siteUrl: string, type: 'WebPage' | 'AboutPage' | 'CollectionPage' = 'WebPage') {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': type,
    name: page.title,
    url: pageUrl(siteUrl, page.slug),
  };
  // Every page that reaches this generic fallback (About, Services
  // Overview, Blog Index, Other) still has a real meta_description written
  // for its <head> tag — no reason WebPage schema shouldn't carry the same
  // description Google already reads from the page.
  if (page.meta_description) schema.description = page.meta_description;
  if (page.date_modified) schema.dateModified = page.date_modified;
  return schema;
}

// Informational only, not a ranking lever (Google retired FAQ rich results
// in May 2026) — only call this for a page whose `faqs` are actually
// rendered visibly (see FAQ.astro), never to disguise marketing copy as
// questions just to get the schema type on the page.
export function buildFAQSchema(page: Page) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: page.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

// Generated from the page's real parent_page_id chain — never hand-write
// breadcrumb text that doesn't match the actual nav hierarchy.
export function buildBreadcrumbSchema(chain: Page[], siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: chain.map((page, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: page.title,
      item: page.page_type === 'Homepage' ? `${siteUrl}/` : pageUrl(siteUrl, page.slug),
    })),
  };
}

// Dispatches a page to its schema type(s) per the mapping table in
// schema-markup.md. Returns an array since Homepage needs two nodes.
export function buildPageSchemas(
  page: Page,
  business: Business,
  siteUrl: string,
  // serviceDesign: the page renders with the site system v2 service design
  // (src/designs/service.astro), so a 'Service Hub' row is a real service
  // page and gets Service markup, not Article.
  // services: the practice's live service pages, listed in the homepage's
  // business entity as what it offers (real pages only).
  // rates: every counselor's session rate, for the Fees page.
  options: { hasBlog?: boolean; serviceDesign?: boolean; services?: Page[]; rates?: number[] } = {}
): Record<string, unknown>[] {
  const schemas = ((): Record<string, unknown>[] => {
    if (page.slug === 'fees') return [buildFeesSchema(page, siteUrl, options.rates ?? [])];
    switch (page.page_type) {
      case 'Homepage': {
        const biz = buildBusinessSchema(business, siteUrl);
        const services = options.services ?? [];
        if (services.length) {
          biz.hasOfferCatalog = {
            '@type': 'OfferCatalog',
            name: 'Counseling services',
            itemListElement: services.map((p) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: p.title, url: pageUrl(siteUrl, p.slug) } })),
          };
        }
        return [biz, buildWebsiteSchema(business, siteUrl)];
      }
      case 'Service Page':
        return [buildServiceSchema(page, siteUrl)];
      case 'Service Hub':
        if (options.serviceDesign) return [buildServiceSchema(page, siteUrl)];
        return [buildArticleSchema(page, siteUrl, options.hasBlog ?? false)];
      case 'Content Pillar':
      case 'Blog Post':
        return [buildArticleSchema(page, siteUrl, options.hasBlog ?? false)];
      case 'Counselor Profile':
        return [buildProfilePageSchema(page, siteUrl)];
      case 'Service Area':
        return buildServiceAreaSchema(business, page, siteUrl);
      case 'Contact':
        return [buildContactPageSchema(business, siteUrl, page)];
      case 'About': {
        const about: Record<string, unknown> = buildWebPageSchema(page, siteUrl, 'AboutPage');
        about.about = { '@id': businessId(siteUrl) };
        return [about];
      }
      case 'Services Overview':
      case 'Counselors Overview':
      case 'Service Areas Overview':
        return [buildWebPageSchema(page, siteUrl, 'CollectionPage')];
      case 'Blog Index':
      case 'Other':
      default:
        return [buildWebPageSchema(page, siteUrl)];
    }
  })();

  // Independent of page_type: any page with real, visibly-rendered Q&A
  // (see FAQ.astro) gets an additional FAQPage node alongside its primary
  // schema, not instead of it.
  // Contact pages never show their questions, so Google isn't told about any.
  if (page.faqs.length > 0 && page.page_type !== 'Contact') schemas.push(buildFAQSchema(page));

  return schemas;
}
