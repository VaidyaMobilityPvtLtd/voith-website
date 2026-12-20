/**
 * The content bundle built purely from the bundled `src/data` files.
 *
 * Used by the site whenever the CMS API is unset, down, slow or returns an
 * incomplete bundle, and by the API's seed script to import today's content.
 * Milestone bodies are '' here (the site then renders the bundled MDX file;
 * the seed reads the MDX files itself).
 *
 * Relative imports only (no `@/` alias) and no React/Next/browser imports:
 * the API imports this file through tsx/vitest from outside the Next app.
 */

import type { ContentBundle } from "./cms-types";
import {
  companyFullName,
  footerContact,
  footerContent,
  footerSocial,
  globalFeatures,
  mission,
  navContent,
  navLogo,
  pageMeta,
  siteMeta,
  values,
  vision,
  VOITH_FOUNDED_YEAR,
} from "../data/shared";
import {
  brandStatementSection,
  businessesSection,
  founderSpotlight,
  futureSection,
  globalSection,
  heroSection,
  historySection,
  homeSections,
  milestonesSection,
  philosophySection,
  testimonialsSection,
} from "../data/home";
import {
  industriesPage,
  industryDropdown,
  sectors,
} from "../data/industries";
import { impactPage, milestones, storyMilestones } from "../data/impact";
import { footprintMap, mapBrands, mapDots } from "../data/footprint-map";
import {
  founder,
  management,
  peoplePage,
  voithFamily,
  voithFamilyStats,
} from "../data/people";
import { futureItems, futurePage } from "../data/future";
import {
  contactDirect,
  contactFormPanel,
  contactMap,
  contactPage,
} from "../data/contact";
import { whyChooseUsClosing, whyPage, whyReasons } from "../data/why";
import { legalPage, legalSections, legalUpdated } from "../data/legal";

export function buildFallbackBundle(): ContentBundle {
  const bundle: ContentBundle = {
    site: {
      companyFullName,
      foundedYear: VOITH_FOUNDED_YEAR,
      metaTitle: siteMeta.metaTitle,
      metaDescription: siteMeta.metaDescription,
      navLogo,
      email: footerContact.email,
      addressLines: footerContact.addressLines,
      social: footerSocial,
      vision,
      mission,
      values,
      globalFeatures,
      industryDropdown,
      nav: navContent,
      footer: footerContent,
    },
    home: {
      sections: homeSections,
      hero: heroSection,
      brandStatement: brandStatementSection,
      founder: founderSpotlight,
      philosophy: philosophySection,
      businesses: businessesSection,
      global: globalSection,
      milestones: milestonesSection,
      history: historySection,
      future: futureSection,
      testimonials: testimonialsSection,
    },
    pages: {
      industries: {
        ...industriesPage,
        hero: pageMeta.industries,
      },
      impact: {
        metaTitle: impactPage.metaTitle,
        hero: pageMeta.impact,
        missionLabel: impactPage.missionLabel,
        visionLabel: impactPage.visionLabel,
        valuesLabel: impactPage.valuesLabel,
        voices: impactPage.voices,
        timeline: { ...impactPage.timeline, items: storyMilestones },
      },
      people: {
        metaTitle: peoplePage.metaTitle,
        hero: pageMeta.people,
        founderEyebrow: peoplePage.founderEyebrow,
        founder,
        managementHeading: peoplePage.managementHeading,
        management,
        familyHeading: peoplePage.familyHeading,
        familyLead: peoplePage.familyLead,
        familyStats: voithFamilyStats,
        familyTeams: voithFamily,
      },
      future: {
        metaTitle: futurePage.metaTitle,
        hero: pageMeta.future,
        eyebrow: futurePage.eyebrow,
        title: futurePage.title,
        items: futureItems,
      },
      contact: {
        metaTitle: contactPage.metaTitle,
        hero: pageMeta.contact,
        channels: contactDirect,
        form: contactFormPanel,
        map: contactMap,
      },
      why: {
        metaTitle: whyPage.metaTitle,
        hero: pageMeta.why,
        eyebrow: whyPage.eyebrow,
        title: whyPage.title,
        lead: whyPage.lead,
        reasons: whyReasons,
        closing: whyChooseUsClosing,
        ctaLabel: whyPage.ctaLabel,
        ctaHref: whyPage.ctaHref,
      },
      legal: {
        metaTitle: legalPage.metaTitle,
        hero: pageMeta.legal,
        updated: legalUpdated,
        sections: legalSections,
      },
    },
    sectors,
    milestones: milestones.map((m) => ({ ...m, body: "" })),
    footprint: {
      ...footprintMap,
      brands: mapBrands,
      dots: mapDots,
    },
  };

  // Fresh copy on every call so callers (seed scripts, tests) can mutate it
  // without touching the module-level data.
  return JSON.parse(JSON.stringify(bundle)) as ContentBundle;
}
