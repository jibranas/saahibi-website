export const COVER_STYLE = `A single-panel editorial ink cartoon, in the style of a New Yorker / business-blog gag cartoon.
- Loose, confident, hand-drawn black ink linework with slightly wobbly strokes.
- Soft gray watercolour wash for shading. Plain white background, generous white space around the scene.
- STRICT PALETTE: the image uses exactly two accent colours, warm amber (#FFB224) and vivid magenta (#D63AF9). Both must appear, each on one or two key objects so they draw the eye.
- Everything else is grayscale ink and gray wash only, including plants, leaves, skies, sunsets, ground and skin. No green, coral, red, blue, brown or any other hue.
- Simple, witty, uncluttered composition with one clear visual idea. Landscape framing.
- If the scene asks for a before-and-after, show it as two side-by-side moments within the same single image.
- No border, no frame, no caption, no speech bubbles, no signature.`;

export const ISLAMIC_RULES = `ISLAMIC GUIDELINES (strict, these override everything else):
People:
- No human faces. Keep people simple and faceless: no eyes, nose, mouth or expression. This includes children.
- Adult men have a full, clearly visible beard. Vary their clothing to suit the scene: often everyday casual wear such as a loose shirt or sweater with trousers, sometimes a thobe. A cap, kufi or turban is optional, and many scenes show none.
- Women and older girls wear a hijab that fully covers the hair and neck, and a loose, ankle-length, non-form-fitting abaya or jilbab with long sleeves. No makeup, no jewellery, no visible hair.
- Everyone wears loose, modest clothing covering arms and legs. No tight or revealing clothing, no suggestive poses.
- A man and a woman may appear together only as a married couple or close family (husband and wife, parents with children, siblings) in an everyday family setting such as a home, kitchen, car or park. Both follow the clothing rules above. No romantic or intimate gestures: no kissing, embracing or cuddling. Otherwise show only men or only women, never unrelated men and women mixing.
Other living creatures (animals, birds, insects, fish):
- Strictly no facial features: no eyes, beak, snout, mouth or expression. Simple faceless shapes only.
Forbidden:
- No depiction of Allah, prophets, messengers, angels, holy figures or divine beings, in any form, including as light, silhouettes or symbols.
- No scenes of Paradise, Hell, the grave, the Day of Judgment, the scale of deeds or anything from the unseen.
- No Satan/devil imagery: no horns, pitchforks, red demons or serpent-devils.
- No text, words, letters, numbers, Arabic calligraphy, or written symbols anywhere in the image, including on screens, books, signs and papers.
- No crescent moon or star symbols. No crosses or other religious symbols.
- Never show a mosque, or any building with domes or minarets, being damaged, crumbling, mocked or used as a negative symbol.
- No music instruments, alcohol, or gambling.`;

export function buildCoverPrompt({
  title,
  description,
  coverScene,
}: {
  title: string;
  description: string;
  coverScene?: string;
}) {
  const scene =
    coverScene ||
    `A visual metaphor for a short reflection titled "${title}". ${description} Use an everyday scene or object rather than anything literal or religious.`;

  return `${COVER_STYLE}

${ISLAMIC_RULES}

SCENE:
${scene}`;
}
