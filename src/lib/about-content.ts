import { renderButtonLinks, renderMarkdown } from './markdown';
import { getSiteContent, saveSiteContent } from './site-content';

/**
 * Every editable field on the About page. Prose fields are Markdown; headings
 * are plain text.
 */
export interface AboutContent {
  eyebrow: string;
  heading: string;
  introMd: string;
  valuesHeading: string;
  valuesMd: string;
  workHeading: string;
  workMd: string;
  nowHeading: string;
  nowMd: string;
  linksMd: string;
}

/**
 * The `site_content` key each field is stored under. `now` has no `about.`
 * prefix on purpose: it predates this editor, so keeping the key means the
 * blurb written in the old "Now section" screen still shows.
 */
const KEYS: Record<keyof AboutContent, string> = {
  eyebrow: 'about.eyebrow',
  heading: 'about.heading',
  introMd: 'about.intro',
  valuesHeading: 'about.values_heading',
  valuesMd: 'about.values',
  workHeading: 'about.work_heading',
  workMd: 'about.work',
  nowHeading: 'about.now_heading',
  nowMd: 'now',
  linksMd: 'about.links',
};

/**
 * Built-in copy. A field left empty in the admin portal — or a database that
 * can't be reached — falls back to this, so /about is never blank.
 */
export const ABOUT_DEFAULTS: AboutContent = {
  eyebrow: 'About',
  heading: 'Building practical tools, thoughtfully.',
  introMd: `I’m Paul Savvas, an 11th grader at the SMCPS STEM Academy in Maryland. I like figuring out how things work, especially airplanes. One of my favorite ways to explore a design is to model it in CAD, print a prototype, and see where it falls short.

A circuit that won’t turn on, a bug in a program, or a print that warps gives me a place to start. I test one piece at a time and keep track of what changed so I can tell whether the next version works any better.

At school, I maintain straight A’s and help classmates work through technical problems. Sometimes that means writing clearer instructions. Other times it just takes a second set of eyes.`,
  valuesHeading: 'What I care about',
  valuesMd: `- **Simplicity.** Someone else should be able to understand how the parts fit together.
- **Durability.** A design should still work when the conditions change.
- **Usefulness.** I try to start with a problem someone actually has.
- **Communication.** I document decisions so others can pick up where I left off.
- **Learning from failure.** A failed test should tell me what to try next.`,
  workHeading: 'What I work on',
  workMd: `- **Software.** Small apps, utilities, and scripts that save time on everyday tasks.
- **Hardware.** Electronics projects that get me working with sensors, power limits, and physical materials.
- **3D design.** CAD models and printed prototypes, from aircraft cabin layouts to experiments in shock absorption.`,
  nowHeading: 'Now',
  nowMd: `I’m working on a platform where independent learners can connect, collaborate, and teach one another. You can follow my other builds on GitHub and Thingiverse.`,
  linksMd: `[Visit GitHub](https://github.com/psavvas)
[Visit Thingiverse](https://www.thingiverse.com/psavvas/)`,
};

const FIELDS = Object.keys(KEYS) as Array<keyof AboutContent>;

function fromStore(values: Record<string, string>): AboutContent {
  const content = {} as AboutContent;

  for (const field of FIELDS) {
    const stored = values[KEYS[field]]?.trim();
    content[field] = stored || ABOUT_DEFAULTS[field];
  }

  return content;
}

/** The About page as stored, with built-in copy filling any gap. */
export async function getAboutContent(): Promise<AboutContent> {
  try {
    return fromStore(await getSiteContent());
  } catch (error) {
    console.warn(
      'Failed to load the About page content from the database; using fallback copy.',
      error
    );
    return { ...ABOUT_DEFAULTS };
  }
}

/** Render-ready counterpart to {@link AboutContent}. */
export interface AboutContentHtml {
  eyebrow: string;
  heading: string;
  introHtml: string;
  valuesHeading: string;
  valuesHtml: string;
  workHeading: string;
  workHtml: string;
  nowHeading: string;
  nowHtml: string;
  linksHtml: string;
}

/** The About page with its Markdown fields rendered to HTML. */
export async function getAboutContentHtml(): Promise<AboutContentHtml> {
  const content = await getAboutContent();

  return {
    eyebrow: content.eyebrow,
    heading: content.heading,
    introHtml: renderMarkdown(content.introMd),
    valuesHeading: content.valuesHeading,
    valuesHtml: renderMarkdown(content.valuesMd),
    workHeading: content.workHeading,
    workHtml: renderMarkdown(content.workMd),
    nowHeading: content.nowHeading,
    nowHtml: renderMarkdown(content.nowMd),
    linksHtml: renderButtonLinks(content.linksMd),
  };
}

// ---------------------------------------------------------------------------
// Admin portal
// ---------------------------------------------------------------------------

/**
 * Same as {@link getAboutContent} but lets database errors through, so the
 * editor can show them instead of silently editing fallback copy.
 */
export async function adminGetAboutContent(): Promise<AboutContent> {
  return fromStore(await getSiteContent());
}

export async function adminSaveAboutContent(
  content: AboutContent
): Promise<void> {
  const values: Record<string, string> = {};

  for (const field of FIELDS) {
    // Store the default as an empty value: the page falls back to it anyway,
    // and unedited fields then keep tracking the built-in copy.
    const value = content[field].trim();
    values[KEYS[field]] = value === ABOUT_DEFAULTS[field].trim() ? '' : value;
  }

  await saveSiteContent(values);
}

/** Reads the editor form. Blank fields come back as the built-in copy. */
export function readAboutForm(form: FormData): AboutContent {
  const content = {} as AboutContent;

  for (const field of FIELDS) {
    const value = String(form.get(field) ?? '').trim();
    content[field] = value || ABOUT_DEFAULTS[field];
  }

  return content;
}
