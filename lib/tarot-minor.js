// The 56 Minor Arcana of the 1909 Rider-Waite-Smith deck, with the Golden Dawn layer in plain English:
// each number card rules ten days of the year (a "decan") under a planet in a sign, and sits on a sphere of the Tree of Life;
// each court card is one element within its suit's element. No Hebrew letters or terms.

import { DEEP, COURT_ZODIAC_NOTE } from "./tarot-minor-deep.js";

export const SUITS = {
  wands: { name: "Wands", element: "Fire", season: "spring", signs: "Aries, Leo and Sagittarius", realm: "will, passion, creativity and action" },
  cups: { name: "Cups", element: "Water", season: "summer", signs: "Cancer, Scorpio and Pisces", realm: "feelings, love, relationships and intuition" },
  swords: { name: "Swords", element: "Air", season: "autumn", signs: "Libra, Aquarius and Gemini", realm: "the mind, truth, conflict and decisions" },
  pentacles: { name: "Pentacles", element: "Earth", season: "winter", signs: "Capricorn, Taurus and Virgo", realm: "the body, money, work, home and the natural world" },
};

export const SPHERES = ["", "the Crown", "Wisdom", "Understanding", "Mercy", "Severity", "Beauty", "Victory", "Splendor", "Foundation", "the Kingdom"];

export const NUMBERS = {
  1: "One is the seed: pure potential, the first spark of the suit.",
  2: "Two is duality and balance: a choice, a partnership, a meeting of opposites.",
  3: "Three is growth and creation: the first result, shared with others.",
  4: "Four is structure and stability: a foundation, rest or holding on.",
  5: "Five is challenge and change: conflict that breaks old patterns so growth can come.",
  6: "Six is harmony and healing: balance found again, giving and receiving.",
  7: "Seven is testing and inner work: courage, choices and spiritual questions.",
  8: "Eight is movement and mastery: power in motion, effort and change.",
  9: "Nine is near completion: fullness, inner strength, almost there.",
  10: "Ten is the end of a cycle: fulfilment, or a burden ready to be set down.",
};

// Golden Dawn decans: [planet, sign, dates]
const DECANS = {
  wands: { 2: ["Mars", "Aries", "March 21-30"], 3: ["the Sun", "Aries", "March 31 - April 10"], 4: ["Venus", "Aries", "April 11-20"], 5: ["Saturn", "Leo", "July 22 - August 1"], 6: ["Jupiter", "Leo", "August 2-11"], 7: ["Mars", "Leo", "August 12-22"], 8: ["Mercury", "Sagittarius", "November 23 - December 2"], 9: ["the Moon", "Sagittarius", "December 3-12"], 10: ["Saturn", "Sagittarius", "December 13-21"] },
  cups: { 2: ["Venus", "Cancer", "June 21 - July 1"], 3: ["Mercury", "Cancer", "July 2-11"], 4: ["the Moon", "Cancer", "July 12-21"], 5: ["Mars", "Scorpio", "October 23 - November 1"], 6: ["the Sun", "Scorpio", "November 2-12"], 7: ["Venus", "Scorpio", "November 13-22"], 8: ["Saturn", "Pisces", "February 19-28"], 9: ["Jupiter", "Pisces", "March 1-10"], 10: ["Mars", "Pisces", "March 11-20"] },
  swords: { 2: ["the Moon", "Libra", "September 23 - October 2"], 3: ["Saturn", "Libra", "October 3-12"], 4: ["Jupiter", "Libra", "October 13-22"], 5: ["Venus", "Aquarius", "January 20-29"], 6: ["Mercury", "Aquarius", "January 30 - February 8"], 7: ["the Moon", "Aquarius", "February 9-18"], 8: ["Jupiter", "Gemini", "May 21-31"], 9: ["Mars", "Gemini", "June 1-10"], 10: ["the Sun", "Gemini", "June 11-20"] },
  pentacles: { 2: ["Jupiter", "Capricorn", "December 22-30"], 3: ["Mars", "Capricorn", "December 31 - January 9"], 4: ["the Sun", "Capricorn", "January 10-19"], 5: ["Mercury", "Taurus", "April 21-30"], 6: ["the Moon", "Taurus", "May 1-10"], 7: ["Saturn", "Taurus", "May 11-20"], 8: ["the Sun", "Virgo", "August 23 - September 1"], 9: ["Venus", "Virgo", "September 2-11"], 10: ["Mercury", "Virgo", "September 12-22"] },
};

const COURT = {
  11: { rank: "Page", element: "Earth", sphere: 10, person: "a young person, student or messenger; someone new to", energy: "curious and eager" },
  12: { rank: "Knight", element: "Fire", sphere: 6, person: "a person on a mission, moving fast in", energy: "bold and moving" },
  13: { rank: "Queen", element: "Water", sphere: 3, person: "a mature, caring person who has mastered", energy: "deep and nurturing" },
  14: { rank: "King", element: "Air", sphere: 2, person: "a mature leader with authority in", energy: "commanding and steady" },
};

// Book T zodiac spans of the court cards (King = Book T's Prince, Knight = the mounted Lord). Pages have none.
const ZODIAC = {
  wands: { 12: "21° Scorpio to 20° Sagittarius", 13: "21° Pisces to 20° Aries", 14: "21° Cancer to 20° Leo" },
  cups: { 12: "21° Aquarius to 20° Pisces", 13: "21° Gemini to 20° Cancer", 14: "21° Libra to 20° Scorpio" },
  swords: { 12: "21° Taurus to 20° Gemini", 13: "21° Virgo to 20° Libra", 14: "21° Capricorn to 20° Aquarius" },
  pentacles: { 12: "21° Leo to 20° Virgo", 13: "21° Sagittarius to 20° Capricorn", 14: "21° Aries to 20° Taurus" },
};
export { COURT_ZODIAC_NOTE };

const RANKS = ["", "Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];

// Per card: keywords up | keywords rev | meaning up | meaning rev | symbols ("thing~meaning; ...") | love | work | spirit | lesson | question
const T = {
  wands: [
    null,
    ["inspiration, new passion, creative spark", "delays, lack of drive", "A spark of fire is offered to you: a new passion, idea or calling. Take it and act.", "The spark is there but stalls. Clear what blocks your energy.", "Hand from a cloud~a gift from spirit; Sprouting wand~new life and growth; Castle on the hill~the goal ahead", "New attraction and passion.", "A new venture or creative idea.", "A spiritual calling awakens.", "Act on inspiration while it burns.", "What passion is asking you to begin?"],
    ["planning, future vision, decisions", "fear of the unknown, poor planning", "You hold the world in your hand. Plan boldly and choose your direction.", "Playing it safe keeps you small, or plans lack vision.", "Man holding a globe~the world of possibilities; Fixed wand~what is already secure", "Deciding where a relationship is going.", "Planning growth or a move abroad.", "Choosing your spiritual direction.", "Vision comes before the journey.", "Where do you truly want to go?"],
    ["expansion, foresight, ships coming in", "obstacles, delays, frustration", "Your efforts set sail. Look far ahead; opportunity and expansion are coming.", "Delays in return, or plans too narrow.", "Man watching ships~waiting for returns; Wide sea~room to grow", "Love grows across distance.", "Trade, travel and expansion.", "A wider vision of life.", "Patience lets your ships come home.", "What are you waiting to arrive?"],
    ["celebration, home, harmony", "transition, unsettled home", "Celebration and homecoming. A happy milestone and a stable base.", "Tension at home, or a time of transition.", "Garland on four wands~a joyful gateway; Dancers~shared joy; Castle~safe home", "Engagement, wedding or happy home.", "A milestone reached; team joy.", "Gratitude and sacred community.", "Joy grows when shared.", "What are you ready to celebrate?"],
    ["conflict, competition, tension", "avoiding conflict, inner struggle", "Clashing wills and competition. Use the struggle to grow, not to wound.", "Conflict avoided, or settled; or the fight is within.", "Five youths waving wands~rivalry and play; No one hurt~friction more than harm", "Arguments and different wills.", "Competition at work.", "Testing your inner fire.", "Struggle sharpens strength.", "What is this friction teaching you?"],
    ["victory, recognition, success", "ego, fall from grace, no credit", "Victory and public praise. You have earned this success.", "Pride before a fall, or success not recognised.", "Rider with a laurel wreath~triumph; Crowd~public support", "Being proud of each other.", "Recognition and promotion.", "Confidence in your path.", "Success is sweeter when humble.", "How can you honour your own victory?"],
    ["courage, standing your ground, defence", "overwhelm, giving up", "Hold your ground. You have the high position; defend what you believe in.", "Feeling overwhelmed or ready to give up.", "Man on high ground fighting six wands~standing firm; Odd shoes~a hasty but brave stand", "Defending your relationship.", "Holding your position against rivals.", "Standing up for your faith.", "Courage holds the high ground.", "What is worth defending?"],
    ["speed, movement, swift news", "delays, waiting, frustration", "Things move fast. News, travel and quick progress are on the way.", "Delays and slowdowns. Wait for the right moment.", "Eight wands flying~swift motion; Open sky~a clear path", "Swift love, messages, sudden feelings.", "Fast progress and news.", "Spirit moving quickly.", "When the way opens, move.", "What is ready to move quickly now?"],
    ["resilience, persistence, last stand", "exhaustion, defensiveness", "You are tired but nearly there. Hold on; one last effort brings you through.", "Worn out and guarded. Rest, then go on.", "Bandaged man with wand~wounded but standing; Eight wands behind~past battles", "Guarded heart from past hurt.", "Persevere through the last test.", "Strength from hard lessons.", "Endurance is its own victory.", "What gives you strength to keep going?"],
    ["burden, responsibility, hard work", "release, delegation, letting go", "You carry too much. Success has brought heavy load; ask what to put down.", "Letting go of burdens and sharing the load.", "Man carrying ten wands~heavy load; Home ahead~the goal is near", "Doing all the work in love.", "Overwork and stress.", "Releasing what is not yours.", "Not every burden is yours.", "What can you set down?"],
    ["enthusiasm, discovery, free spirit", "setbacks, hasty plans", "A message of new adventure. Explore with curiosity and fire.", "Ideas without follow-through, or bad news.", "Youth gazing at a sprouting wand~fresh ideas; Desert~a new land to explore", "A flirt, a new passion.", "Exciting news or a new idea.", "A curious, eager seeker.", "Curiosity lights the way.", "What new adventure calls you?"],
    ["energy, passion, adventure", "haste, scattered energy, anger", "Charge ahead with passion. Bold action and adventure.", "Rushing, impatience, burning out.", "Knight on a rearing horse~fiery action; Salamanders on his tunic~the spirit of fire", "Passionate, exciting romance.", "Bold moves and travel.", "Fiery devotion.", "Passion needs direction.", "Where are you charging, and why?"],
    ["confidence, warmth, determination", "jealousy, demanding, insecurity", "Confident, warm and magnetic. Lead with courage and heart.", "Jealousy or self-doubt dims your fire.", "Queen with sunflower~joy and warmth; Black cat~intuition and protection", "Warm, confident love.", "A strong, inspiring leader.", "Radiant faith.", "Shine without dimming others.", "How can you shine more fully?"],
    ["vision, leadership, honour", "impulsive, overbearing", "A visionary leader. Take charge with vision and honour.", "Bossiness or acting before thinking.", "King with lion and salamander throne~mastery of fire; Sprouting wand~living power", "A strong, loyal partner.", "Leadership and big vision.", "Spiritual leadership.", "Lead by inspiring others.", "What vision will you lead?"],
  ],
  cups: [
    null,
    ["new love, compassion, overflowing feeling", "blocked emotion, emptiness", "Your heart overflows. New love, compassion and spiritual feeling pour in.", "Feelings are blocked or held back. Open your heart.", "Cup overflowing with five streams~love pouring out; Dove with a wafer~divine grace; Lotus pond~spiritual growth", "New love or deep feeling.", "Joy in work; creative flow.", "Grace and divine love.", "Let love flow.", "What would it mean to open your heart?"],
    ["union, partnership, mutual love", "imbalance, broken bond", "A sacred bond of love and respect. Two hearts meet as equals.", "Imbalance or a rift in a bond.", "Couple sharing cups~mutual vows; Winged lion over caduceus~passion and healing", "Soul connection, romance, commitment.", "Good partnership.", "Inner union.", "Love is shared, not owned.", "Which bond deserves your care?"],
    ["friendship, celebration, community", "overindulgence, gossip", "Joy with friends. Celebrate together and share the harvest.", "Too much partying, or gossip among friends.", "Three women raising cups~friendship; Fruit at their feet~abundance", "Celebrations, maybe a third party.", "Team spirit.", "Spiritual community.", "Joy multiplies with friends.", "Who are you grateful to celebrate with?"],
    ["contemplation, apathy, re-evaluation", "new awareness, moving on", "Bored or withdrawn, you may miss a gift offered. Look up.", "Waking from apathy; accepting new chances.", "Man under a tree with crossed arms~withdrawal; Hand offering a cup~a missed gift", "Disinterest; re-evaluating love.", "Missed opportunities.", "Meditation and inner seeking.", "Gifts come to the open-eyed.", "What gift might you be overlooking?"],
    ["loss, grief, regret", "acceptance, moving on, forgiveness", "Grief for what was lost. Yet two cups still stand behind you.", "Healing from loss; turning to what remains.", "Cloaked figure over spilled cups~grief; Two standing cups~what remains; Bridge~the way home", "Heartbreak or regret.", "Disappointment.", "Learning through sorrow.", "Not all is lost.", "What still stands for you?"],
    ["nostalgia, innocence, childhood", "stuck in the past, moving forward", "Sweet memories and innocent kindness. The past brings gifts.", "Living in the past; time to move on.", "Child giving a cup of flowers~innocent kindness; Old village~the past", "An old love returns; tenderness.", "Returning to old skills.", "Healing the inner child.", "Innocence heals.", "What memory gives you strength?"],
    ["choices, fantasy, illusion", "clarity, focus, decision", "Many dreams and choices. Not all are real; choose wisely.", "Clarity cuts through illusion.", "Seven cups of visions~dreams and temptations; Figure in shadow~confusion", "Fantasies about love.", "Too many options.", "Visions and illusions.", "Dreams need grounding.", "Which dream is real?"],
    ["walking away, seeking deeper meaning", "fear of leaving, aimless drifting", "Walking away from what no longer fulfils, to seek something deeper.", "Fear of leaving, or wandering without aim.", "Figure walking toward mountains~the journey on; Eight stacked cups~what is left behind; Moon~intuition", "Leaving a relationship that no longer fits.", "Leaving a job for meaning.", "The spiritual quest.", "Some things must be left behind.", "What is your soul walking toward?"],
    ["wishes fulfilled, contentment, satisfaction", "dissatisfaction, greed", "The wish card. Contentment and fulfilment of your desires.", "Wishes go empty, or indulgence without joy.", "Content man before nine cups~wishes fulfilled", "Happiness in love.", "Satisfaction and reward.", "Gratitude.", "Contentment is the real wish.", "What would make you truly content?"],
    ["harmony, family, emotional fulfilment", "broken family, disharmony", "Lasting happiness and family love. The rainbow of the heart.", "Strain in the family or home.", "Rainbow of ten cups~divine blessing; Family dancing~happiness at home", "Lasting love, family joy.", "Work that serves the family.", "Peace of the heart.", "Love makes the home.", "What makes your home a place of peace?"],
    ["creative message, intuition, new feelings", "emotional immaturity, blocked creativity", "A sweet message of love or creative inspiration. Trust your feelings.", "Moodiness or blocked creativity.", "Page with a fish in a cup~surprising intuition; Waves~emotion", "A love letter or new feeling.", "Creative offers.", "Intuitive messages.", "Be open to the heart's surprises.", "What is your heart whispering?"],
    ["romance, charm, following the heart", "moodiness, unrealistic dreams", "Following the heart. Romance, charm and invitations.", "Moody, over-idealistic or unreliable.", "Knight holding a cup~romantic offer; Calm horse~gentle approach", "A romantic proposal.", "Creative offers.", "Following your heart's call.", "Follow the heart with your feet on the ground.", "What is your heart seeking?"],
    ["compassion, intuition, emotional security", "emotional insecurity, codependence", "Deep compassion and intuition. Care for others and yourself.", "Overwhelmed by feelings; give to yourself too.", "Queen gazing into an ornate covered cup~the depths of the heart; Sea~the unconscious", "A loving, nurturing partner.", "Caring professions.", "Psychic and empathic gifts.", "Compassion begins at home.", "How can you care for your own heart?"],
    ["emotional balance, wisdom, diplomacy", "emotional manipulation, moodiness", "Calm mastery of feeling. Steady, wise and kind.", "Hidden moods, or using feelings to control.", "King on a throne at sea~calm amid emotions; Fish amulet~creativity", "A mature, caring partner.", "Calm leadership.", "Wisdom of the heart.", "Calm feelings, wise actions.", "How can you stay calm amid the waves?"],
  ],
  swords: [
    null,
    ["clarity, truth, breakthrough", "confusion, misuse of power", "A breakthrough of clarity. Truth cuts through confusion.", "Confusion, or harsh words that wound.", "Hand holding a crowned sword~victory of truth; Mountains~clear heights", "Honest talks bring clarity.", "A clear idea or decision.", "Spiritual insight.", "Truth sets you free.", "What truth needs to be spoken?"],
    ["stalemate, hard decision, avoidance", "information overload, indecision", "A hard choice you avoid by covering your eyes. Look and decide.", "Confusion lifts, or too much information.", "Blindfolded woman crossing swords~blocked choice; Calm sea~hidden feelings", "Avoiding a choice in love.", "Stalemate.", "Inner peace through decision.", "Not choosing is also a choice.", "What decision are you avoiding?"],
    ["heartbreak, sorrow, painful truth", "healing, release, forgiveness", "A painful truth pierces the heart. Let grief move through you.", "Healing after heartbreak.", "Heart pierced by three swords~sorrow; Rain~release", "Heartbreak or betrayal.", "Painful news.", "Growth through pain.", "Pain spoken begins to heal.", "What sorrow is asking to be felt?"],
    ["rest, recovery, contemplation", "restlessness, burnout", "Rest and recover. Retreat in silence to heal.", "Restless; rest is overdue.", "Knight lying in a chapel~rest; Stained glass~sacred peace", "A break to recover.", "Time off.", "Meditation and stillness.", "Rest is part of the path.", "What would deep rest look like?"],
    ["conflict, winning at a cost, defeat", "reconciliation, making amends", "A victory that costs too much. Is the fight worth it?", "Making peace and moving on.", "Man collecting swords~winning at a cost; Walking-away figures~defeat", "Bitter arguments.", "Winning but losing.", "Ego against spirit.", "Some battles are not worth winning.", "What will this victory cost you?"],
    ["transition, moving on, calmer waters", "stuck, resistance to change", "Moving away from trouble toward calmer waters.", "Unable to move on.", "Boat crossing water~passage; Calm water ahead~peace", "Leaving a hard time.", "A move or change.", "A healing journey.", "Moving on brings peace.", "What calmer shore are you heading for?"],
    ["deception, strategy, secrecy", "confession, conscience", "Strategy, or something hidden. Be wise, not sneaky.", "Coming clean; a conscience stirs.", "Man sneaking away with swords~secrecy; Camp~others unaware", "Secrets in love.", "Office politics.", "Self-deception.", "Truth outlasts tricks.", "Where is honesty needed?"],
    ["restriction, self-limiting beliefs", "freedom, release", "Bound by fear. The way out is open; the bonds are loose.", "Freeing yourself from limits.", "Bound, blindfolded woman~self-imposed limits; Open path~the way out", "Feeling trapped.", "Feeling stuck at work.", "Freeing the mind.", "The mind can bind or free.", "What belief holds you?"],
    ["anxiety, worry, nightmares", "hope, recovery", "Worry keeps you up at night. Much of the fear lives in the mind.", "Worry eases; hope returns.", "Woman sitting up in bed~sleepless worry; Swords on wall~fearful thoughts", "Worry about love.", "Stress at work.", "Inner darkness before dawn.", "Fears shrink in the light.", "What fear would you hand over to the light?"],
    ["ending, rock bottom, release", "recovery, regeneration", "A painful ending. It cannot get worse; dawn is coming.", "Recovery begins.", "Figure struck by ten swords~a final ending; Dawn~new beginning", "A painful ending.", "Endings at work.", "Rebirth after defeat.", "The night ends at dawn.", "What is truly over now?"],
    ["curiosity, new ideas, vigilance", "gossip, all talk", "A curious, alert mind. Learn and stay watchful.", "Gossip or ideas without action.", "Youth with raised sword~alertness; Wind~new ideas", "Careful honest talk.", "Learning.", "Truth-seeking.", "Watch, learn, speak true.", "What are you learning?"],
    ["ambition, swift action, drive", "recklessness, aggression", "Charging after a goal with speed. Act fast but wisely.", "Rash words or aggression.", "Knight charging on horse~swift action; Storm clouds~urgency", "Rushed love.", "Driven work.", "Zeal for truth.", "Speed needs wisdom.", "Where should you slow down?"],
    ["clear judgement, independence, honesty", "coldness, bitterness", "Clear-minded and honest. Speak truth with care.", "Coldness or bitterness.", "Queen with raised sword~clear judgement; Open hand~invitation", "Honest love; independence.", "Clear judgement.", "Wisdom from experience.", "Truth with kindness.", "What truth do you need to speak kindly?"],
    ["authority, truth, intellect", "manipulation, abuse of power", "Fair, wise authority. Decide with clear reason.", "Harsh judgement or power misused.", "King with upright sword~truth and law; Butterflies~transformation", "A rational partner.", "Authority and decisions.", "Wisdom of mind.", "Clear mind, fair decisions.", "How can you lead with truth?"],
  ],
  pentacles: [
    null,
    ["opportunity, prosperity, new venture", "missed chance, poor planning", "A golden gift: a new chance for prosperity and grounded growth.", "Missed opportunity or poor planning.", "Hand offering a pentacle~a material gift; Garden gate~path to growth", "Stable new love.", "A new job or income.", "Grounded spirit.", "Plant the seed well.", "What opportunity is in your hands?"],
    ["balance, adaptability, juggling", "overwhelm, disorganisation", "Juggling life with grace. Stay flexible and balanced.", "Too much to juggle.", "Juggler with infinity loop~balancing; Ships on waves~life's ups and downs", "Balancing love and life.", "Juggling tasks.", "Balance in daily life.", "Flow with change.", "What needs balancing?"],
    ["teamwork, skill, building", "disharmony, poor work", "Skilled teamwork. Build something lasting together.", "Poor teamwork or work done badly.", "Craftsman in a church~skill; Monks with plans~teamwork", "Building love together.", "Teamwork and craft.", "Sacred work.", "Great work is shared.", "What are you building with others?"],
    ["security, saving, control", "greed, letting go", "Holding tight to security. Save, but do not cling.", "Greed, or learning to let go.", "Man clutching coins~holding on; City behind~material world", "Possessive love.", "Saving money.", "Releasing attachment.", "Security is not the same as freedom.", "What are you holding too tightly?"],
    ["hardship, poverty, isolation", "recovery, help received", "Hard times and feeling left out. Help is near if you look.", "Recovery; help arrives.", "Beggars in snow~hardship; Lit church window~help near", "Feeling left out in love.", "Money troubles.", "Faith in hard times.", "Help is near; ask.", "Where can you find help?"],
    ["generosity, charity, sharing", "strings attached, debt", "Giving and receiving fairly. Share your abundance.", "Help with strings attached.", "Merchant weighing coins~fairness; Beggars~receiving", "Fair giving in love.", "Generosity; good pay.", "Charity as practice.", "Give as you have received.", "How can you share your blessings?"],
    ["patience, investment, waiting for harvest", "impatience, poor returns", "Your work grows slowly. Be patient; the harvest is coming.", "Impatience or poor returns.", "Farmer resting on hoe~patience; Growing bush~slow growth", "Patient love.", "Long-term investment.", "Spiritual patience.", "Good things take time.", "What are you patiently growing?"],
    ["mastery, diligence, craft", "perfectionism, lack of focus", "Devoted to your craft. Practice brings mastery.", "Perfectionism or careless work.", "Craftsman carving coins~practice; Town in distance~focus", "Working at love.", "Skill and diligence.", "Daily practice.", "Mastery is in the practice.", "What skill are you mastering?"],
    ["abundance, independence, luxury", "overwork, dependence", "Self-made abundance. Enjoy the fruits of your work.", "Overwork, or relying on others.", "Lady in a garden with a falcon~refined independence; Grapes~abundance", "Self-love and independence.", "Financial independence.", "Enjoying blessings.", "Enjoy what you have earned.", "How can you enjoy your harvest?"],
    ["legacy, family wealth, lasting success", "family trouble, loss", "Lasting wealth and family legacy. What you build endures.", "Family or money trouble.", "Elder with family and dogs~legacy; Archway~generations", "Lasting family love.", "Long-term wealth.", "Legacy and ancestors.", "Build to last.", "What legacy are you building?"],
    ["learning, ambition, new venture", "lack of focus, procrastination", "A student of the world. Study and plan your goals.", "Procrastination or lost focus.", "Youth studying a coin~learning; Fresh fields~potential", "Steady new love.", "Study and new skills.", "Grounded seeking.", "Learn step by step.", "What are you ready to learn?"],
    ["hard work, routine, reliability", "laziness, stuck", "Steady and reliable. Slow, careful progress wins.", "Stuck or bored with routine.", "Knight on a still horse~steady progress; Ploughed field~hard work", "Loyal, steady love.", "Hard work and routine.", "Discipline.", "Steady steps win.", "Where can you keep going steadily?"],
    ["nurturing, practical, abundance", "self-neglect, smothering", "Caring and practical. Make home and work a place of plenty.", "Self-neglect or smothering others.", "Queen with coin in a garden~nurturing abundance; Rabbit~fertility", "A caring, earthy partner.", "Practical success.", "Care for body and nature.", "Care for yourself as you care for others.", "How can you care for yourself?"],
    ["wealth, security, success", "greed, stubbornness", "Material mastery and security. Lead with generosity.", "Greed or stubbornness.", "King with bull throne~wealth; Vines~abundance", "A secure, generous partner.", "Business success.", "Spirit in matter.", "Wealth serves the soul.", "How can your success serve others?"],
  ],
};

const kw = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
const sym = (s) => s.split(";").map((x) => x.split("~").map((y) => y.trim()));

export function buildMinor() {
  const out = [];
  for (const suit of Object.keys(SUITS)) {
    const S = SUITS[suit];
    for (let r = 1; r <= 14; r++) {
      const t = T[suit][r];
      const name = `${RANKS[r]} of ${S.name}`;
      let astro, timing, person, energy, sphere;
      if (r === 1) {
        astro = `The root of ${S.element}`;
        sphere = 1;
        timing = `A beginning; the season of ${S.season}.`;
        person = `Someone at the very start of a new chapter in ${S.realm}.`;
        energy = `pure ${S.element.toLowerCase()}, a seed of new life`;
      } else if (r <= 10) {
        const [p, s, d] = DECANS[suit][r];
        astro = `${p} in ${s}`;
        sphere = r;
        timing = `About ${d}, the ten days ruled by ${p} in ${s}.`;
        person = `Someone living out ${S.realm} in the spirit of ${s}.`;
        energy = `${S.element.toLowerCase()} shaped by ${p}`;
      } else {
        const C = COURT[r];
        astro = `${C.element} of ${S.element}${ZODIAC[suit][r] ? `; in the zodiac from ${ZODIAC[suit][r]}` : ""}`;
        sphere = C.sphere;
        timing = `Within the ${S.season} season of ${S.signs}; when this kind of person enters the story.`;
        person = `${C.person[0].toUpperCase()}${C.person.slice(1)} ${S.realm}.`;
        energy = `${C.energy}; ${C.element.toLowerCase()} within ${S.element.toLowerCase()}`;
      }
      // Samadhi (Dec 10, 2026): the deeper layer for every Minor card, added to what was here (nothing removed).
      const D = DEEP[suit][r];
      out.push({
        id: `${suit}-${String(r).padStart(2, "0")}`,
        name,
        arcana: "minor",
        suit,
        number: r,
        image: `rws-1909/${suit}-${String(r).padStart(2, "0")}.jpg`,
        keywords: { upright: kw(t[0]), reversed: kw(t[1]) },
        meaning: { upright: `${t[2]} ${D[1]}`, reversed: `${t[3]} ${D[2]}` },
        symbols: [...sym(t[4]), ...sym(D[0])].map(([thing, meaning]) => ({ thing, meaning })),
        history: `Pamela Colman Smith drew this card in 1909. Hers was among the first decks to give every number card a full scene, so the meaning can be read from the picture. The suit of ${S.name} speaks of ${S.realm}. ${D[4]}`,
        waite: `In Waite's own book (1910): ${D[3]}`,
        hidden_wisdom: { astrology: astro, element: S.element, tree_of_life_path: `The sphere of ${SPHERES[sphere]}` },
        number_meaning: r <= 10 ? NUMBERS[r] : `${RANKS[r]}: one face of ${S.element.toLowerCase()} in human form.`,
        timing, person, energy,
        life_areas: { love: t[5], work_money: t[6], spirit: t[7] },
        lesson: t[8],
        reflection_question: t[9],
        your_teachings: "",
      });
    }
  }
  return out;
}
