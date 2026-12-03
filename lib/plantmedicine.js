// Plant Medicine: a short tab in the Sacred Sciences family. Reworked with Samadhi, 30 Nov 2026: only ayahuasca and the
// sacred traditions around it. The site does not support or encourage the use of any substance. No doses, amounts, recipes,
// preparation, plant species or "where to find". The safety box (lib/pages.js) shows at the top of each page.
// Facts checked Nov 2026: Gonzales v. O Centro (US Supreme Court, 2006); Brazil's CONAD rules on ritual use (1987 onward);
// Peru's 2008 heritage declaration for ayahuasca and kené; Callaway & Grob 1998 (ayahuasca and SSRIs).
// The old pages on psilocybin, DMT, mescaline, LSD, the brain and integration were retired; their addresses lead to the overview.

const series = (n) => `*Plant Medicine · ${n} of 3: [Overview](/teachings/plant-medicine-overview) · [Ayahuasca](/teachings/ayahuasca) · [Safety and the Law](/teachings/plant-medicine-safety).*`;

const noSupport = `\n\n**This site does not support or encourage the use of ayahuasca or any other substance.** These pages honour sacred traditions and the peoples who keep them; they are not a guide, and they are not medical or legal advice.`;

// Samadhi's own experience, in his words (Nov 2026), shown on an ancient scroll on the Ayahuasca page.
export const samadhiAyahuascaView = [
  "I have sat in three ayahuasca ceremonies. They were so profound.",
  "I know I was with God and the Masters. I came back with visions of the future, and the ceremonies opened the doors to finding the way home.",
  "Ayahuasca has been used for healing and spiritual awakening, and every person reacts to it differently, according to their own journey. Results may vary.",
  "If you are thinking about it, please speak with a doctor or a qualified specialist first, especially if you take any medicine, and decide with care whether it is right for you.",
  "This is my own experience and insight, not medical advice. Every person and every soul is unique and different.",
];
export const samadhiViewScroll = () => `<figure class="cover pm-vision"><img src="/images/plant-medicine/samadhi-vision.jpg" width="1400" height="788" alt="A man by candlelight looks through a great window into a world of glowing green vines, where beings of light walk along a golden path toward a radiant centre" decoding="async"><figcaption class="fine">Samadhi&#39;s vision. AI-painted artwork for SAMADHI LOVE.</figcaption></figure><figure class="about-scroll judge-scroll pm-view" aria-label="Samadhi's view, written on an ancient scroll"><img class="as-roll" src="/images/about-scroll-top.png" width="800" height="133" alt="" aria-hidden="true"><div class="as-unroll"><div class="as-inner"><div class="as-text">${samadhiAyahuascaView.map((l) => `<p>${l}</p>`).join("")}<p class="as-sign">Samadhi</p></div></div></div><img class="as-roll as-roll-bot" src="/images/about-scroll-bot.png" width="800" height="132" alt="" aria-hidden="true"></figure>`;

export const plantMedicine = [
  { slug: "plant-medicine-overview", tag: "Overview", title: "Plant Medicine: Sacred Plants of the Traditions",
    image: { small: true, src: "/images/plant-medicine/overview.jpg", width: 1000, height: 1000, caption: "AI-painted artwork for SAMADHI LOVE.", alt: "A coiled Amazonian vine, a small cactus, a dried mushroom, a clay bowl, an old book, a brass astrolabe and a candle on an ancient wooden desk" },
    summary: "How peoples of many lands used sacred plants in prayer, ceremony and healing, to seek connection with Spirit, and why this site honours the traditions without supporting the use of any substance.",
    body: `${series(1)}

Since the oldest times, peoples in many parts of the world have used certain sacred plants in **prayer, ceremony and healing**. They did not see them as drugs to be taken for pleasure, but as teachers and doorways: a way to seek guidance, to meet the spirit world, to honour the ancestors and to feel their connection with the Creator. Each was held inside a living tradition, with elders, songs, prayers, rules and years of training.${noSupport}

## What the traditions held
- **The Amazon.** For many peoples of the rainforest, ayahuasca, "the vine of the soul", was a teacher and a healer, used by trained healers in ceremony. See [Ayahuasca: The Vine of the Soul](/teachings/ayahuasca).
- **North America.** Members of the Native American Church hold peyote as a sacrament of prayer, and many Native leaders ask outsiders to leave it to the communities who keep it sacred.
- **India.** The Vedas praise *soma*, a sacred drink offered to the gods. What plant it was is still debated, and may never be known.
- **Greece.** Initiates of the Mysteries of Eleusis drank a sacred barley drink, the *kykeon*. Scholars still disagree about what it contained.

In every case, the plant was never "the whole thing". The prayer, the community, the healer's long training and the life lived afterwards were the heart of the medicine.

## An honest word
Modern claims about sacred plants run far ahead of what is known. **The evidence is not clear**, the risks are real, and in most countries these plants are against the law. Many people who seek them today find them in retreats run for visitors, some careful and some not. Please read the [safety page](/teachings/plant-medicine-safety).

## The other way: no substance at all
The great paths teach that awakening comes through **prayer, breath, stillness, service and love**, with nothing taken at all. **Buddhism's fifth precept** asks followers to refrain from intoxicants that cloud the mind; **Islam** forbids intoxicants (Qur'an 5:90); and the yoga and contemplative traditions teach that what a moment of vision may show, a life of practice can make into a lasting way of being. Patanjali lists five sources of inner powers, among them birth, herbs, mantra, discipline and **samadhi**, deep absorption through practice, and teaches that only what is born of meditation leaves the mind free of new imprints (*Yoga Sutras* 4.1 and 4.6).

This is the path this site offers to everyone: [breath](/teachings/breath-of-peace), [stillness and prayer](/teachings/meditation-and-prayer), [gazing meditation](/teachings/trataka) and [the Practices](/library?tab=practices). They need nothing but a willing heart.

## In this section
1. [Ayahuasca: The Vine of the Soul](/teachings/ayahuasca)
2. [Safety, Medicine Interactions and the Law](/teachings/plant-medicine-safety)` },

  { slug: "ayahuasca", tag: "Ayahuasca", title: "Ayahuasca: The Vine of the Soul",
    image: { src: "/images/plant-medicine/ayahuasca.jpg", width: 1400, height: 788, caption: "AI-painted artwork for SAMADHI LOVE.", alt: "The twisting ayahuasca vine and green leaves on a carved wooden table, with a clay bowl, a candle and a cloth embroidered with geometric patterns" },
    summary: "The sacred vine of the Amazon: what its name means, the peoples who have used it for generations and why, the healers and their songs, the purge and the diet, and the churches of Brazil.",
    body: `${series(2)}

**Ayahuasca** comes from the Quechua language of the Andes: *aya* means spirit, soul or the dead, and *waska* means vine or rope. It is usually translated **"the vine of the soul"**. Peoples of the Amazon and Orinoco basins have used it in healing and ceremony since long before written records.${noSupport}

## Who used it, and why
Ayahuasca belongs first to the peoples of the rainforest, among them the **Shipibo-Conibo**, the **Asháninka**, the **Shuar** and the **Kichwa** of Peru, Ecuador, Colombia and Brazil. In their traditions it was taken in ceremony, at night, with a trained healer, and for serious reasons:
- **Healing.** To find the spiritual root of an illness of the body or the heart, and to cleanse it.
- **Guidance.** To ask the spirits of the forest for direction for a person, a family or the whole community.
- **Connection.** To meet the spirit world, the ancestors and the Creator, and to remember that all life is one family.

Many peoples call ayahuasca a **teacher**, a **grandmother** or a **doctor**, and speak of it as a living being. In 2008, **Peru** declared the traditional knowledge and use of ayahuasca by its Amazonian peoples part of the nation's cultural heritage, to protect it as sacred and to keep it apart from commercial use.

## The healers and their songs
Among the Shipibo-Conibo, healers train for many years in solitude with the plants. In ceremony they sing **icaros**, healing songs said to be received from the plant spirits. The Shipibo are also known for **kené**, intricate geometric patterns painted and embroidered on cloth and pottery, which healers describe as connected to the songs and the visions. Peru declared kené part of its cultural heritage too.

## La purga: the purge
In the traditions, the vomiting that often comes is not seen as a side effect but as **cleansing**: the release of what is heavy, physical, emotional or spiritual. Ayahuasca is often called *la purga*, "the purge".

## La dieta: the diet
Traditional work with the plants is surrounded by a **dieta**: a time before and after of simple food, no alcohol, no sexual activity, quiet and solitude. It prepares the body and opens a relationship with the plant spirits. Some healers keep such diets for weeks or months.

## The churches of Brazil
In the twentieth century, ayahuasca became a sacrament of new Christian-influenced religions in Brazil: **Santo Daime**, founded in the 1930s by Raimundo Irineu Serra, and the **União do Vegetal (UDV)**, founded in 1961 by José Gabriel da Costa. Brazil has allowed its ritual use since 1987. In 2006, the **US Supreme Court** ruled in *Gonzales v. O Centro Espírita Beneficente União do Vegetal* that the UDV could continue its sacramental use under religious freedom law.

## Things to hold gently
- **It is not a shortcut.** The traditions describe ayahuasca as hard work, sometimes frightening, and never a substitute for the long labour of a changed life.
- **It can be dangerous.** It can cause life-threatening reactions with many common medicines, especially antidepressants. See the [safety page](/teachings/plant-medicine-safety).
- **Respect for the peoples.** Demand from visitors has changed Amazon communities and their forests. Many indigenous voices ask outsiders to honour the source, the lineage and the land, and not to treat a sacred medicine as a product.
- **The evidence is not clear.** Studies are few and small. Ayahuasca is not an approved medicine anywhere.

## Samadhi's view
{{pm-view}}

See also: [The Practices](/library?tab=practices): breath, stillness and prayer, open to everyone.` },

  { slug: "plant-medicine-safety", tag: "Safety", title: "Safety, Medicine Interactions and the Law",
    image: { src: "/images/plant-medicine/safety.jpg", width: 1400, height: 788, caption: "AI-painted artwork for SAMADHI LOVE.", alt: "An old apothecary cabinet of dark wood with brass-handled drawers, amber glass bottles, a brass balance scale, a book of laws and a candle" },
    summary: "Plain safety information: ayahuasca's dangerous interactions with many medicines, who faces serious risks, and the law.",
    body: `${series(3)}

This page is here because people deserve honest information. **This site does not support or encourage the use of ayahuasca or any other substance.** This page is not medical, legal or professional advice.

> **If someone is in danger right now**, call your local emergency number (in the US, **911**). If you are struggling emotionally, in the US you can call or text **988** at any time.

## Dangerous medicine interactions
**Always speak with a doctor before combining anything with prescribed medicines, and never stop a prescribed medicine on your own:** stopping some antidepressants suddenly is itself risky.

The vine in ayahuasca blocks an enzyme in the body called MAO. Combined with medicines or substances that raise serotonin, this can cause **serotonin syndrome**, which can be life-threatening. Signs include agitation, confusion, fever, sweating, shivering, muscle twitching or rigidity, and a racing heart. Combinations of special concern include:
- **SSRIs and SNRIs** (many common antidepressants), and **MAOI antidepressants**
- **Tricyclic antidepressants**, **lithium**, **tramadol** and some other painkillers
- **Stimulants** (including amphetamines, cocaine and MDMA) and some cold and cough medicines (such as dextromethorphan)
- **St John's wort** and some other herbal remedies

**Food.** Medicines that block MAO can cause a dangerous rise in blood pressure (a **hypertensive crisis**) with foods rich in **tyramine**, such as aged cheeses and cured or fermented meats. This is one practical reason behind the traditional diet.

## Who faces serious risks
- Anyone with a personal or **family history of psychosis or schizophrenia**, or of **bipolar disorder (mania)**.
- Anyone with **heart disease, high blood pressure** or a history of stroke, or of **seizures**.
- Anyone who is **pregnant** or breastfeeding.

Strong experiences can also leave people frightened or shaken for days or longer, and there have been reports of abuse of vulnerable guests and of **deaths** at unregulated retreats. If something feels wrong, you are always free to say no and to leave.

## The law
- In the **United States**, DMT, the active part of the brew, is a **Schedule I** controlled substance under federal law: illegal to possess, sell or give away, with serious penalties.
- **Religious exemptions** exist for a few specific churches, following court cases such as the Supreme Court's 2006 *O Centro* decision.
- In **most countries** it remains illegal. Laws change often: always check the current law where you are.

## A last word
The safest path is always the one that needs no substance: [breath](/teachings/breath-of-peace), [stillness](/teachings/meditation-and-prayer), prayer, nature and love. May every path be walked with honesty, care and respect for life.` },
];

// Words for the Glossary: [term, pronunciation, language, meaning, link].
export const plantMedicineGlossary = [
  ["Ayahuasca", "eye-uh-WAH-skuh", "Quechua", "\"Vine of the soul\": the sacred brew of the Amazon peoples, used by trained healers in healing and ceremony.", "/teachings/ayahuasca"],
  ["Entheogen", "en-THEE-oh-jen", "Greek", "\"God generated within\": a plant used in sacred, spiritual ways by a tradition.", "/teachings/plant-medicine-overview"],
  ["MAOI", "em-ay-oh-EYE", "English", "Monoamine oxidase inhibitor: a substance that blocks an enzyme that breaks down serotonin; dangerous with many medicines.", "/teachings/plant-medicine-safety"],
];

// Addresses of the retired pages: each now leads to the overview.
export const retiredPlantPages = ["psilocybin-sacred-mushrooms", "dmt-and-5-meo-dmt", "mescaline-peyote-and-san-pedro", "lsd-hofmanns-discovery", "psychedelics-and-the-brain", "set-setting-and-integration"];
