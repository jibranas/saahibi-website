import { compile } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import { gemini, geminiModel } from "@/lib/gemini";
import type { CaptureDraft } from "@/lib/models/capture";

const ALLOWED_COMPONENTS = ["Ayah", "Arabic", "Callout", "Highlight", "WordOrder", "Screenshot", "AppLinks"];

const INSTRUCTIONS = `You write blog posts and newsletters for Saahibi (saahibi.com), an app that teaches Arabic directly from the Quran. The author is Jibran. You turn his raw captured notes (voice note transcripts, photo descriptions, typed notes) into one post.

VOICE
- First person, as Jibran. Warm, conversational, clear. Short paragraphs. Plain words.
- Keep his ideas, examples and phrasing where they work. Organise and tighten; don't pad.
- Typical length is 300 to 800 words unless the notes or the intent ask otherwise.

ACCURACY (strict)
- Use only what is in the notes. Don't invent quotes, stories, statistics, scholars' statements, hadith or references.
- Quranic Arabic must be exact. Quote an ayah in Arabic only if it appears in the notes or you are completely certain of the exact wording with full diacritics; otherwise give the surah and ayah number in English only.
- Keep honorifics and respectful phrases the way the author uses them (e.g. subhanahu wa taʿala, hafizahullah).

MDX BODY RULES
- The body is MDX without frontmatter. Don't start with a heading; the title is shown separately. Use "##" for section headings only if the post is long.
- No import or export statements. Escape a literal "<" as "&lt;" and "{" as "&#123;" in prose.
- Markdown is fine: **bold**, > quotes, lists, links.
- You may use only these components:
  <Ayah reference="Surah Al-Sharh 94:5-6">Arabic text of the ayah</Ayah>   a highlighted ayah block
  <Arabic>الْعُسْرِ</Arabic>   an inline Arabic word or phrase inside a sentence
  <Callout>**Key idea.** One or two sentences.</Callout>   a single key takeaway
  <Highlight>word</Highlight>   bold, coloured emphasis on a word or phrase; color is "red" (default), "amber" or "magenta", e.g. <Highlight color="amber">word</Highlight>. Works in prose and inside <Ayah> and <Arabic>, e.g.
    <Ayah reference="Surah Fussilat 41:34">... أَحْسَنُ <Highlight>فَإِذَا</Highlight> الَّذِي ...</Ayah>
  <WordOrder word="لَهُ" rest="مَا فِي السَّمَاوَاتِ" wordAt="start" usualMeaning="..." quranMeaning="..." tag="حَصْر · exclusivity" />   compares usual vs Quranic word order
  <Screenshot src="/path.png" alt="..." /> and <AppLinks android="..." ios="..." />   only if the notes provide the URLs
- Put the English translation of an ayah in a "> " blockquote right after the <Ayah>.
- When bolding or highlighting inside an ayah, only wrap existing words. Never change, add or remove any Arabic letters or diacritics.
- There is no other way to colour, size or style text. If an edit can't be done with Markdown and these components, leave the draft unchanged and say why in "note".

FIELDS
- slug: lowercase words joined by hyphens, from the title, at most 60 characters.
- title: sentence case, short and specific, no clickbait.
- description: one sentence, at most 160 characters, saying what the reader will learn.
- coverScene: one everyday visual metaphor for a hand-drawn ink cartoon. Any people are faceless, men bearded, in modest clothing that suits the scene (casual or traditional, head covering optional), women in hijab and abaya. Men and women appear together only as a married couple or family in an everyday family setting, with no romantic or intimate gestures; never unrelated men and women mixing. Name one or two key objects to be coloured warm amber and vivid magenta. No text, writing, religious symbols, mosques, prophets, angels or scenes of the unseen.
- newsletterSubject: the email subject line, usually the title or a close variant.
- newsletterPreview: the inbox preview line, at most 120 characters, complementing the subject.
- note: one short sentence to the author. For an edit, say what you changed, or why you couldn't make the change. For a first draft, say what angle you took.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["slug", "title", "description", "coverScene", "body", "newsletterSubject", "newsletterPreview", "note"],
  properties: {
    slug: { type: "string" },
    title: { type: "string" },
    description: { type: "string" },
    coverScene: { type: "string" },
    body: { type: "string" },
    newsletterSubject: { type: "string" },
    newsletterPreview: { type: "string" },
    note: { type: "string" },
  },
} as const;

const DRAFT_KEYS = [
  "slug",
  "title",
  "description",
  "coverScene",
  "body",
  "newsletterSubject",
  "newsletterPreview",
] as const;

type DraftFields = Omit<CaptureDraft, "date">;

/** The draft plus the model's message to the author, which isn't part of the post. */
export type DraftResult = { fields: DraftFields; note: string };

function cleanSlug(slug: string) {
  return slug
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/** Returns a description of what's wrong with the MDX, or null if it compiles. */
export async function mdxProblem(body: string) {
  const unknown = [...body.matchAll(/<([A-Z][A-Za-z0-9]*)/g)]
    .map((match) => match[1])
    .filter((name) => !ALLOWED_COMPONENTS.includes(name));
  if (unknown.length) {
    return `Uses components that don't exist: ${[...new Set(unknown)].join(", ")}. Use only ${ALLOWED_COMPONENTS.join(", ")}.`;
  }
  if (/^\s*(import|export)\s/m.test(body)) return "Contains import or export statements.";
  try {
    await compile(body, { format: "mdx", remarkPlugins: [remarkGfm] });
    return null;
  } catch (error) {
    return `MDX doesn't compile: ${error instanceof Error ? error.message : String(error)}`;
  }
}

/** Parses the model's JSON, tolerating a ```json fence around it. */
function parseDraftJson(raw: string): DraftResult {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const parsed = JSON.parse(text) as Partial<DraftFields> & { note?: unknown };
  const fields = {} as DraftFields;
  for (const key of DRAFT_KEYS) {
    const value = parsed[key];
    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`The draft is missing "${key}"`);
    }
    fields[key] = value;
  }
  return { fields, note: typeof parsed.note === "string" ? parsed.note.trim() : "" };
}

async function generate(input: string): Promise<DraftResult> {
  let attempt = input;
  for (let tries = 0; tries < 2; tries++) {
    const interaction = await gemini().interactions.create({
      model: geminiModel(),
      system_instruction: INSTRUCTIONS,
      input: attempt,
      response_format: { type: "text", mime_type: "application/json", schema: SCHEMA },
    });
    const raw = String(interaction.output_text ?? "");

    let problem: string | null;
    let result: DraftResult | null = null;
    try {
      result = parseDraftJson(raw);
      const { fields } = result;
      fields.slug = cleanSlug(fields.slug || fields.title) || `post-${Date.now()}`;
      problem = await mdxProblem(fields.body);
    } catch (error) {
      problem = `The response wasn't valid draft JSON: ${error instanceof Error ? error.message : String(error)}`;
    }
    if (result && !problem) return result;
    if (tries === 1) throw new Error(`The draft was still invalid after a retry. ${problem}`);
    attempt = `${input}\n\nYOUR PREVIOUS ANSWER:\n${raw}\n\nThat answer has a problem: ${problem}\nReturn the full corrected JSON.`;
  }
  throw new Error("unreachable");
}

export function generateDraft({ context, intent }: { context: string; intent?: string | null }) {
  const text = [
    intent ? `INTENT FROM THE AUTHOR: ${intent}` : "No intent note was given; infer the angle from the notes.",
    "",
    "CAPTURED NOTES:",
    context,
  ].join("\n");
  return generate(text);
}

export async function reviseDraft({
  draft,
  instruction,
  context,
  lockSlug,
}: {
  draft: CaptureDraft;
  instruction: string;
  context: string;
  lockSlug: boolean;
}) {
  const current: DraftFields = {
    slug: draft.slug,
    title: draft.title,
    description: draft.description,
    coverScene: draft.coverScene,
    body: draft.body,
    newsletterSubject: draft.newsletterSubject,
    newsletterPreview: draft.newsletterPreview,
  };
  const text = [
    "Here is the current draft as JSON:",
    JSON.stringify(current, null, 2),
    "",
    "The original captured notes, for reference:",
    context,
    "",
    `EDIT INSTRUCTION FROM THE AUTHOR: ${instruction}`,
    "",
    "Apply the instruction and return the full updated JSON. Change only what the instruction asks for (and anything it directly implies, e.g. a new title may need a new description); keep everything else as it is.",
    lockSlug ? "The post is already published, so keep the slug exactly the same." : "",
  ].join("\n");

  const revised = await generate(text);
  if (lockSlug) revised.fields.slug = draft.slug;
  return revised;
}

/** Today's date in the owner's time zone, as YYYY-MM-DD for frontmatter. */
export function todayForPost() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.OWNER_TIMEZONE || "America/New_York",
  }).format(new Date());
}
