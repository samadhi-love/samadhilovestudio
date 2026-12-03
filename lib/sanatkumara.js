// Sanat Kumara: The Ancient of Days (Samadhi, Dec 2 2026), in Masters & Angels.
// The vow to keep the flame and the 144,000 are told as The Summit Lighthouse teaches them; the Hindu sage from the
// Chandogya Upanishad and the Puranas; Theosophy's earlier telling; Mount Kurama. Sources checked Dec 2 2026.
// If Samadhi's picture is at public/images/sanat-kumara.jpg it is shown; otherwise the drawn emblem.
import { existsSync } from "node:fs";

const PHOTO = new URL("../public/images/sanat-kumara.jpg", import.meta.url);

// The threefold flame (blue, gold, pink) rising over the morning star, in a starry sky.
function emblem() {
  const stars = [[70, 60], [520, 48], [120, 250], [500, 262], [40, 160], [565, 170], [200, 34], [420, 28], [300, 300]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.3 : 2}" fill="#fff" opacity=".75"/>`).join("");
  const plume = (dx, h, c1, c2, id) => `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}" stop-opacity=".9"/></linearGradient>
<path class="sk-flame" d="M${300 + dx} 210 C${300 + dx - 26} 180 ${300 + dx - 18} ${200 - h * .55} ${300 + dx} ${210 - h} C${300 + dx + 18} ${200 - h * .55} ${300 + dx + 26} 180 ${300 + dx} 210 Z" fill="url(#${id})"/>`;
  const ray = Array.from({ length: 16 }, (_, i) => `<line x1="300" y1="238" x2="${(300 + 40 * Math.sin(i * Math.PI / 8)).toFixed(1)}" y2="${(238 - 40 * Math.cos(i * Math.PI / 8)).toFixed(1)}" stroke="#ffe9a8" stroke-opacity="${i % 2 ? .25 : .5}" stroke-width="1.2"/>`).join("");
  return `<figure class="cross-hero ad-figure"><svg viewBox="0 0 600 320" role="img" aria-labelledby="sk-t" xmlns="http://www.w3.org/2000/svg"><title id="sk-t">The threefold flame of blue, gold and pink rising above the shining morning star, Venus, in a night sky</title>
<defs><radialGradient id="sk-sky" cx="50%" cy="70%" r="80%"><stop offset="0" stop-color="#3a2c52"/><stop offset="1" stop-color="#0b0a14"/></radialGradient>
<radialGradient id="sk-glow"><stop offset="0" stop-color="#fff6d6" stop-opacity=".8"/><stop offset="1" stop-color="#fff6d6" stop-opacity="0"/></radialGradient></defs>
<rect width="600" height="320" rx="18" fill="url(#sk-sky)"/>${stars}
<circle class="sj-breathe" cx="300" cy="200" r="120" fill="url(#sk-glow)" opacity=".5"/>
${plume(-34, 92, "#1d4fd8", "#9cc8ff", "sk-b")}${plume(34, 92, "#d8467a", "#ffc2d8", "sk-p")}${plume(0, 128, "#d99a16", "#fff1a8", "sk-g")}
${ray}<circle cx="300" cy="238" r="9" fill="#fffdf2"/><circle cx="300" cy="238" r="16" fill="none" stroke="#fff3c4" stroke-opacity=".6"/>
<text x="300" y="304" text-anchor="middle" font-family="Georgia, serif" font-size="13" letter-spacing="4" fill="#d9cfee">THE FLAME KEPT FOR EARTH</text></svg>
<figcaption class="fine">The threefold flame of power, wisdom and love, rising above the morning star. Drawn for SAMADHI LOVE.</figcaption></figure>`;
}

export function sanatArt() {
  if (existsSync(PHOTO)) return `<figure class="cross-hero sl-photo"><div class="sl-photo-frame"><img src="/images/sanat-kumara.jpg" width="1728" height="1152" alt="Sanat Kumara and Lady Master Venus side by side in rose-pink robes embroidered with gold, with silver-white hair, in a soft glow of pink and golden light; she wears a glowing heart-shaped pink jewel" loading="lazy" decoding="async"></div><figcaption class="fine">Sanat Kumara and his twin flame, Lady Master Venus. Picture shared by Samadhi.</figcaption></figure>`;
  return emblem();
}

export const sanatKumara = {
  slug: "sanat-kumara", tag: "Ascended Master", title: "Sanat Kumara: The Ancient of Days",
  summary: "The eternal youth of the Upanishads, and in the Ascended Master teachings the great one who came from Venus with 144,000 souls, vowing to keep the flame of life for Earth until humanity could keep it again.",
  body: `{{add-sanat}}

**Sanat Kumara** means "the eternal youth". His name is ancient, found in the holy books of India. In the Ascended Master teachings he is honoured as the **Ancient of Days**, the great one who loved this Earth so much that he came to save it when its light had almost gone out.

## The eternal youth of the Upanishads
- **The four Kumaras.** In the Hindu Puranas, the four Kumaras (Sanaka, Sanandana, Sanatana and Sanatkumara) are the first sons born from the mind of Brahma, the creator. They chose the spiritual life over making worlds, and remain forever young sages.
- **The teacher of Narada.** In the *Chandogya Upanishad* (chapter 7), the sage Narada comes to Sanatkumara and says that though he has learned all the sciences, he still knows sorrow. Sanatkumara leads him step by step, from name and speech to mind, spirit and life, up to the highest truth: **the infinite is happiness**. At the end the text says that people call him **Skanda**, a name of Karttikeya, the son of Shiva and Parvati.

## The vow: keeping the flame for Earth
*This is the story as The Summit Lighthouse teaches it.*

Long ago, the teaching says, humanity had turned so far from the light that **not one soul on Earth still honoured the threefold flame**, the spark of God in the heart, the flame of power, wisdom and love. The Cosmic Council therefore decreed that the Earth and her people should be dissolved.

Then **Sanat Kumara**, the great teacher of the planet **Venus**, raised his hand and offered his heart. He volunteered to leave his home and come to Earth, a voluntary exile, and to **keep the flame of life for all humanity**, holding it on their behalf until enough souls would wake up and begin to keep it again for their brothers and sisters.

## The 144,000
He did not come alone. In the Summit Lighthouse teaching, **144,000 souls** of light from Venus volunteered to come with him, together with legions of angels. They took on human bodies to live among humanity and to fan the fire in people's hearts, to woo them back to their First Love. They are remembered as the **first Keepers of the Flame**.

His twin flame, **Lady Master Venus**, stayed on Venus to keep the flame there during his long exile, and in time came to Earth herself.

## Shamballa, the White Island
Sanat Kumara set the focus of the threefold flame in his retreat of **Shamballa**, built, the teaching says, on the **White Island** in a great sea where the **Gobi Desert** now lies. Shamballa stood in the physical world for many centuries, and later was withdrawn to the etheric octave, the realm of light above the physical, where it is taught to shine today.

## The Lord of the World
For ages Sanat Kumara held the office of **Lord of the World**. His disciples Gautama Buddha, Lord Maitreya and the Maha Chohan carried his light to humanity. In the Summit Lighthouse teaching, on **1 January 1956**, **Gautama Buddha** took up the office of Lord of the World, and Sanat Kumara became **Regent of the World**, free at last to return to Venus and to Lady Master Venus, while still guiding the Earth.

## His names
- **The Ancient of Days.** The prophet Daniel saw "the Ancient of days" seated on a throne of fire, "whose garment was white as snow, and the hair of his head like the pure wool" (Daniel 7:9). The Ascended Master teachings say this was a vision of Sanat Kumara.
- **Skanda, or Karttikeya,** in the Hindu tradition, with whom he is sometimes identified.
- **The Great Guru** and **the Hierarch of Venus.**

## Mount Kurama in Japan
North of Kyoto, the temple of **Kurama-dera** honours **Maōson**, the Defender Lord, who, the temple teaches, came down to Mount Kurama from Venus about **6.5 million years ago** and is forever sixteen years old, ever young. Some teachers see in him the same eternal youth, Sanat Kumara.

## The story in other traditions
The story of a great being who came from Venus was first told in **Theosophy**, around the beginning of the 20th century, by C. W. Leadbeater, Annie Besant and later Alice Bailey, who wrote that he came to Earth about eighteen and a half million years ago. In their telling he came with a small band of "**Lords of the Flame**". The **144,000** and the vow to keep the threefold flame are the telling of the I AM and Summit Lighthouse teachings.

## An honest note
The sage Sanatkumara of the Upanishads belongs to ancient scripture. The coming from Venus, the 144,000 and Shamballa are spiritual teachings of the Theosophical and Ascended Master traditions, held in faith and inner experience; they are not events that history or science can confirm. The surface of Venus is far too hot for physical life, and the teachings themselves say that its people live on a higher, etheric level. Take what resonates with your heart.

## Samadhi's view
*This is Samadhi's own understanding.*

Sanat Kumara's story is a story of love: one great soul who would not let the light of Earth go out, and thousands who came with him. Every heart that keeps its flame burning today, in kindness, prayer and service, is keeping that same vow. The flame he kept for us is now ours to keep for one another.

## Explore the connection
- [The Ascended Masters](/teachings/ascended-masters): where these teachings come from.
- [The I AM Teachings](/teachings/the-i-am-teachings): the Presence of God within.
- [Saint Germain and the Violet Flame](/teachings/saint-germain-and-the-violet-flame): the master of the violet flame.
- [Bija Mantra for Chakra Purification](/teachings/bija-mantras): the seed sounds, from the same Ascended Master teachings.

## Sources

- *Chandogya Upanishad*, chapter 7 (Sanatkumara and Narada; 7.26.2 on the name Skanda).
- *Bhagavata Purana*, book 3, on the four Kumaras, the mind-born sons of Brahma.
- Daniel 7:9, King James Bible.
- The Summit Lighthouse, [*TSL Encyclopedia*: "Sanat Kumara and Lady Master Venus"](https://encyclopedia.summitlighthouse.org/w/Sanat_Kumara_and_Lady_Master_Venus), on the vow, the 144,000, Shamballa, Lady Master Venus and 1 January 1956; Mark L. Prophet and Elizabeth Clare Prophet, *The Path of the Universal Christ* (Climb the Highest Mountain series).
- Alice A. Bailey, *Initiation, Human and Solar* (1922), and the writings of C. W. Leadbeater and Annie Besant, on the Lords of the Flame.
- Kurama-dera, Kyoto, on Maōson, the Defender Lord.`,
};
