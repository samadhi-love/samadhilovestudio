// THE ZODIAC FREQUENCY · تردد الأبراج (Samadhi, Dec 17 2026): the starting words of the collection.
// These are only the first version: once the collection is saved in the owner area (/owner/zodiac),
// the stored copy is what the site shows, and Samadhi can change every word there.
//
// Every text has an English and an Arabic side, and each side has its own "show" switch.
// - Words from Samadhi's brief are on (showEn: true).
// - Words Claude drafted (the sign sections, and Arabic for the brief's English) are OFF until Samadhi
//   reads them and switches them on in the owner area, so nothing unapproved is presented as his.

export const t = (en = "", ar = "", showEn = Boolean(en), showAr = false) => ({ en, ar, showEn, showAr });
const his = (en, ar = "") => t(en, ar, true, Boolean(ar));   // from the brief: both sides approved when both given
const draft = (en, ar) => t(en, ar, false, false);           // drafted by Claude: hidden until approved

export const SECTION_KEYS = ["personality", "strengths", "humor", "love", "luck", "growth"];
export const SECTION_LABELS = {
  personality: ["Traditional personality", "الطباع التقليدية"],
  strengths: ["Strengths and gifts", "نقاط القوة والمواهب"],
  humor: ["The funny side", "الجانب الطريف"],
  love: ["Love and relationships", "الحب والعلاقات"],
  luck: ["Symbols of luck and opportunity", "رموز الحظ والفرص"],
  growth: ["Growth and spiritual wisdom", "النمو والحكمة الروحية"],
};
export const ELEMENTS = {
  fire: { en: "Fire", ar: "النار" },
  earth: { en: "Earth", ar: "الأرض" },
  air: { en: "Air", ar: "الهواء" },
  water: { en: "Water", ar: "الماء" },
};

export const DEFAULT_COLLECTION = {
  published: false,
  title: his("THE ZODIAC FREQUENCY", "تردد الأبراج"),
  navLabel: his("Zodiac Music", "موسيقى الأبراج"),
  slogan: his("TWELVE SIGNS. TWELVE FREQUENCIES. ONE UNIVERSE.", "اثنا عشر برجا، اثنا عشر ترددا، وكون واحد."),
  intro: t(
    "Every zodiac sign carries a symbolic personality, a unique rhythm and a different way of experiencing life.\n\nSAMADHI LOVE transforms these ancient archetypes into a joyful musical journey through character, humor, love, wisdom and human diversity.\n\nDiscover your sign. Enjoy its music. Celebrate your individuality.\n\nRemember that your zodiac sign does not define your limitations. Your choices, consciousness and love shape the person you become.",
    "لكل برج شخصية رمزية وإيقاع خاص وطريقة مختلفة في عيش الحياة.\n\nيحوّل SAMADHI LOVE هذه النماذج القديمة إلى رحلة موسيقية مبهجة عبر الطباع والفكاهة والحب والحكمة وتنوّع البشر.\n\nاكتشف برجك. استمتع بموسيقاه. احتفل بتفرّدك.\n\nوتذكّر أن برجك لا يحدّد حدودك. اختياراتك ووعيك ومحبتك هي التي تصنع الإنسان الذي تصبحه.",
    true, false),
  wisdom: his("THE STARS MAY SUGGEST YOUR CHARACTER.\nYOUR CHOICES CREATE YOUR DESTINY.\nYOUR LOVE DEFINES YOUR FREQUENCY.",
    "قد ترمز النجوم إلى طباعك،\nلكن اختياراتك تصنع مصيرك،\nومحبتك تحدد ترددك."),
  note: t(
    "Astrology is used here as artistic and cultural symbolism, a language of archetypes that many traditions have loved for thousands of years. It is not a prediction, a scientific personality test or a promise of luck. Your free will and your love come first.",
    "نستخدم علم الأبراج هنا رمزًا فنيًا وثقافيًا، لغةً من النماذج أحبّتها تقاليد كثيرة منذ آلاف السنين. وهو ليس تنبؤًا ولا اختبارًا علميًا للشخصية ولا وعدًا بالحظ. إرادتك الحرة ومحبتك تأتيان أولًا.",
    true, false),
  finaleTitle: his("DIFFERENT BY DESIGN. CONNECTED BY THE DIVINE."),
  finaleLine: his("INFINITE DIVERSITY. ONE DIVINE UNITY."),
  finaleText: t(
    "No zodiac sign is superior to another. Each represents a different symbolic expression of human experience. Our differences are not reasons for separation. They are opportunities to celebrate creation.",
    "لا يعلو برج على برج. فكل برج تعبير رمزي مختلف عن التجربة الإنسانية. واختلافاتنا ليست سببًا للفرقة، بل فرصٌ للاحتفاء بالخلق.",
    true, false),
};

// [key, symbol, en, ar, element, [fromMonth, fromDay], [toMonth, toDay], song, musical, themes, visual]
const SIGNS = [
  ["aries", "♈", "ARIES", "الحمل", "fire", [3, 21], [4, 19], "CATCH ME IF YOU CAN", "Arabian house, light techno and energetic percussion.", "Courage, initiative, passion, impatience and leadership.", "Golden ram, sunrise, red and amber accents."],
  ["taurus", "♉", "TAURUS", "الثور", "earth", [4, 20], [5, 20], "LOVE ME, FEED ME", "Funky R&B, Persian instruments and warm bass.", "Loyalty, comfort, sensuality, determination and stubbornness.", "Elegant bull, natural gardens, emerald and gold accents."],
  ["gemini", "♊", "GEMINI", "الجوزاء", "air", [5, 21], [6, 20], "TWO MINDS, ONE SOUL", "Turkish melodic house, funky hip-hop and comedy rap.", "Curiosity, intelligence, communication, adaptability and playful indecision.", "Twin celestial figures, flowing air, silver and gold accents."],
  ["cancer", "♋", "CANCER", "السرطان", "water", [6, 21], [7, 22], "MY HEART IS MY HOME", "Lebanese melodic house, oud and emotional R&B.", "Family, sensitivity, emotional depth, protection and nostalgia.", "Moonlit ocean, pearl tones and soft blue accents."],
  ["leo", "♌", "LEO", "الأسد", "fire", [7, 23], [8, 22], "MAKE ROOM FOR THE KING", "African house, confident hip-hop and festival percussion.", "Confidence, generosity, charisma, creativity and love of attention.", "Majestic golden lion, sunlight and royal amber accents."],
  ["virgo", "♍", "VIRGO", "العذراء", "earth", [8, 23], [9, 22], "PERFECTLY IMPERFECT", "Sophisticated electro-funk and contemporary R&B.", "Precision, service, organization, intelligence and perfectionism.", "Botanical geometry, wheat, natural ivory and sage accents."],
  ["libra", "♎", "LIBRA", "الميزان", "air", [9, 23], [10, 22], "THE ART OF CHOOSING", "French house, Arabian strings and elegant dance grooves.", "Harmony, beauty, justice, romance and indecision.", "Golden scales, symmetrical geometry, rose and champagne accents."],
  ["scorpio", "♏", "SCORPIO", "العقرب", "water", [10, 23], [11, 21], "KISS OF MYSTERY", "Persian melodic trance, sensual R&B and deep bass.", "Intensity, loyalty, emotional depth, mystery and transformation.", "Refined scorpion constellation, burgundy, violet and gold accents."],
  ["sagittarius", "♐", "SAGITTARIUS", "القوس", "fire", [11, 22], [12, 21], "NO BORDERS, NO CHAINS", "Latin house, samba and international percussion.", "Adventure, optimism, freedom, honesty and exploration.", "Golden archer, open horizons, sunset and turquoise accents."],
  ["capricorn", "♑", "CAPRICORN", "الجدي", "earth", [12, 22], [1, 19], "WATCH ME CLIMB", "Armenian duduk, progressive house and powerful melodic rhythms.", "Discipline, ambition, patience, responsibility and determination.", "Mountain landscapes, traditional sea-goat symbolism, bronze and gold accents."],
  ["aquarius", "♒", "AQUARIUS", "الدلو", "air", [1, 20], [2, 18], "FROM ANOTHER PLANET", "Futuristic melodic techno, electronic textures and world instruments.", "Originality, independence, innovation, humanitarian ideals and unconventional thinking.", "Celestial water bearer, futuristic geometry, electric blue and silver accents."],
  ["pisces", "♓", "PISCES", "الحوت", "water", [2, 19], [3, 20], "SWIMMING AMONG THE STARS", "Ethereal melodic trance, Indian and Arabian fusion.", "Imagination, compassion, intuition, sensitivity and creativity.", "Two celestial fish, flowing water, lavender and pearl accents."],
];

// Claude's drafted Arabic for the brief's musical identity and themes (hidden until approved).
const AR = {
  aries: ["هاوس عربي وتكنو خفيف وإيقاعات حيوية.", "الشجاعة والمبادرة والشغف ونفاد الصبر والقيادة."],
  taurus: ["آر أند بي فانكي وآلات فارسية وباص دافئ.", "الوفاء وحب الراحة والحسّ المرهف والعزيمة والعناد."],
  gemini: ["هاوس تركي لحني وهيب هوب فانكي وراب كوميدي.", "الفضول والذكاء والتواصل والمرونة والتردد المرح."],
  cancer: ["هاوس لبناني لحني وعود وآر أند بي عاطفي.", "العائلة والرهافة وعمق المشاعر والحماية والحنين."],
  leo: ["هاوس أفريقي وهيب هوب واثق وإيقاعات المهرجانات.", "الثقة والكرم والجاذبية والإبداع وحب الأضواء."],
  virgo: ["إلكترو فانك راقٍ وآر أند بي معاصر.", "الدقة والخدمة والتنظيم والذكاء والسعي إلى الكمال."],
  libra: ["فرنش هاوس وأوتار عربية وإيقاعات رقص أنيقة.", "الانسجام والجمال والعدل والرومانسية والتردد."],
  scorpio: ["ترانس فارسي لحني وآر أند بي حالم وباص عميق.", "الشدة والوفاء وعمق المشاعر والغموض والتحوّل."],
  sagittarius: ["لاتين هاوس وسامبا وإيقاعات عالمية.", "المغامرة والتفاؤل والحرية والصراحة والاستكشاف."],
  capricorn: ["دودوك أرمني وبروغريسف هاوس وإيقاعات لحنية قوية.", "الانضباط والطموح والصبر والمسؤولية والعزيمة."],
  aquarius: ["تكنو لحني مستقبلي وأنسجة إلكترونية وآلات من العالم.", "الأصالة والاستقلال والابتكار والمُثُل الإنسانية والتفكير المختلف."],
  pisces: ["ترانس لحني أثيري ومزيج هندي وعربي.", "الخيال والرحمة والحدس والرهافة والإبداع."],
};

// Claude's drafted sign sections, English then Arabic (hidden until Samadhi approves each one).
const S = {
  aries: {
    personality: ["In the old tradition Aries is the first spark of spring: bold, direct and ready to begin. It is the archetype of the pioneer who moves before the map is drawn.", "في التقليد القديم الحمل هو الشرارة الأولى للربيع: جريء ومباشر ومستعد للبدء. إنه نموذج الرائد الذي يتحرك قبل أن تُرسم الخريطة."],
    strengths: ["Courage, honesty and the energy to start what others only talk about. Aries lifts a room and opens the door for everyone behind.", "الشجاعة والصدق وطاقة البدء بما يكتفي الآخرون بالحديث عنه. الحمل يرفع معنويات المكان ويفتح الباب لمن خلفه."],
    humor: ["Aries has already left for the adventure while everyone else is still reading the instructions, and then asks why you are late.", "الحمل يكون قد انطلق إلى المغامرة بينما الجميع ما زالوا يقرأون التعليمات، ثم يسألك لماذا تأخرت."],
    love: ["Love for Aries is a chase, a spark and a promise to be real. Its lesson is that the gentlest flame often burns the longest.", "الحب عند الحمل مطاردة وشرارة ووعد بالصدق. ودرسه أن اللهب الأهدأ هو غالبًا الأطول عمرًا."],
    luck: ["Traditionally linked with Mars and with Tuesday. Its symbolic opportunity is in new beginnings and in the first step taken with a clear heart.", "يرتبط تقليديًا بكوكب المريخ وبيوم الثلاثاء. وفرصته الرمزية في البدايات الجديدة وفي الخطوة الأولى بقلب صافٍ."],
    growth: ["The fire is a gift when it serves love. Patience is not the end of courage; it is courage that has learned to listen.", "النار هبة حين تخدم المحبة. والصبر ليس نهاية الشجاعة، بل هو شجاعة تعلّمت أن تُصغي."],
  },
  taurus: {
    personality: ["Taurus is the archetype of the garden: steady, sensual and rooted in the beauty of the earth. It builds slowly and keeps what it builds.", "الثور هو نموذج الحديقة: ثابت ومحبّ للجمال ومتجذّر في خيرات الأرض. يبني ببطء ويحافظ على ما يبنيه."],
    strengths: ["Loyalty, patience and a rare gift for making life comfortable and beautiful for the people it loves.", "الوفاء والصبر وموهبة نادرة في جعل الحياة مريحة وجميلة لمن يحب."],
    humor: ["Taurus will forgive almost anything, except someone eating the last piece from its plate.", "الثور يسامح تقريبًا على كل شيء، إلا أن يأكل أحدٌ آخر لقمة من صحنه."],
    love: ["Love for Taurus is shown, not spoken: a cooked meal, a warm home, a hand that stays. Its lesson is to let love change and still feel safe.", "الحب عند الثور يُعاش ولا يُقال: طبق مطبوخ وبيت دافئ ويد لا تترك. ودرسه أن يسمح للحب بأن يتغيّر ويبقى آمنًا."],
    luck: ["Traditionally linked with Venus and with Friday. Its symbolic opportunity grows from patience, like a seed that blossoms in its own season.", "يرتبط تقليديًا بكوكب الزهرة وبيوم الجمعة. وفرصته الرمزية تنمو بالصبر، كبذرة تُزهر في موسمها."],
    growth: ["What we hold too tightly cannot grow. True security is in the soul, not only in what we own.", "ما نمسكه بقوة لا يستطيع أن ينمو. والأمان الحقيقي في الروح، لا فيما نملك فقط."],
  },
  gemini: {
    personality: ["Gemini is the archetype of the messenger: quick, curious and always in conversation with the world. Two voices, one seeking soul.", "الجوزاء هو نموذج الرسول: سريع وفضولي ودائم الحوار مع العالم. صوتان وروح واحدة تبحث."],
    strengths: ["Intelligence, wit and the gift of connecting people and ideas. Gemini makes learning feel like play.", "الذكاء وخفة الظل وموهبة الربط بين الناس والأفكار. الجوزاء يجعل التعلّم لعبًا ممتعًا."],
    humor: ["Gemini has three opinions on every subject, and all of them are very convincing, especially the one it had five minutes ago.", "للجوزاء ثلاثة آراء في كل موضوع، وكلها مقنعة جدًا، خصوصًا الرأي الذي كان لديه قبل خمس دقائق."],
    love: ["Love for Gemini begins in the mind: a good conversation is its flower. Its lesson is that depth can be as exciting as variety.", "الحب عند الجوزاء يبدأ في العقل: الحديث الجميل وردته. ودرسه أن العمق قد يكون مثيرًا كالتنوّع."],
    luck: ["Traditionally linked with Mercury and with Wednesday. Its symbolic opportunity comes through words, meetings and messages.", "يرتبط تقليديًا بكوكب عطارد وبيوم الأربعاء. وفرصته الرمزية تأتي عبر الكلمات واللقاءات والرسائل."],
    growth: ["Many thoughts become wisdom when they meet one quiet heart. Silence is also a conversation with God.", "الأفكار الكثيرة تصبح حكمة حين تلتقي بقلب واحد هادئ. والصمت أيضًا حديث مع الله."],
  },
  cancer: {
    personality: ["Cancer is the archetype of the home and the moon: tender, protective and deeply feeling. Its shell guards a very soft heart.", "السرطان هو نموذج البيت والقمر: حنون وحامٍ وعميق الإحساس. قوقعته تحرس قلبًا رقيقًا جدًا."],
    strengths: ["Care, memory and the gift of making people feel they belong. Cancer remembers what everyone else forgot.", "الرعاية والذاكرة وموهبة أن يشعر الناس بالانتماء. السرطان يتذكر ما نسيه الجميع."],
    humor: ["Cancer says it is fine, packs you food for the road, and then cries at an advertisement about grandparents.", "السرطان يقول إنه بخير، ويحضّر لك زوادة الطريق، ثم يبكي أمام إعلان عن الأجداد."],
    love: ["Love for Cancer is family, loyalty and safety. Its lesson is to care for itself with the same tenderness it gives to others.", "الحب عند السرطان عائلة ووفاء وأمان. ودرسه أن يعتني بنفسه بالحنان نفسه الذي يمنحه للآخرين."],
    luck: ["Traditionally linked with the Moon and with Monday. Its symbolic opportunity is in home, in family and in following the tides of the heart.", "يرتبط تقليديًا بالقمر وبيوم الاثنين. وفرصته الرمزية في البيت والعائلة واتباع مدّ القلب وجزره."],
    growth: ["The past is a teacher, not a home. The heart that feels deeply can also heal deeply.", "الماضي معلّم لا مسكن. والقلب الذي يشعر بعمق يستطيع أيضًا أن يُشفى بعمق."],
  },
  leo: {
    personality: ["Leo is the archetype of the sun: warm, proud and generous with its light. It was born to shine and to help others shine.", "الأسد هو نموذج الشمس: دافئ وفخور وكريم بنوره. وُلد ليتألّق وليساعد الآخرين على التألّق."],
    strengths: ["Generosity, creativity and a big, loyal heart. Leo brings celebration wherever it walks.", "الكرم والإبداع وقلب كبير وفيّ. الأسد يحمل الاحتفال أينما مشى."],
    humor: ["Leo does not need the spotlight. The spotlight simply follows Leo, and Leo is too polite to ask it to stop.", "الأسد لا يحتاج إلى الأضواء. الأضواء تتبعه وحدها، وهو مهذّب جدًا فلا يطلب منها أن تتوقف."],
    love: ["Love for Leo is grand, loyal and full of warmth. Its lesson is that the quiet love it receives is as royal as the love it shows.", "الحب عند الأسد كبير ووفيّ ومليء بالدفء. ودرسه أن الحب الهادئ الذي يتلقّاه ملكيّ كالحب الذي يُظهره."],
    luck: ["Traditionally linked with the Sun and with Sunday. Its symbolic opportunity is in creativity and in sharing its light generously.", "يرتبط تقليديًا بالشمس وبيوم الأحد. وفرصته الرمزية في الإبداع وفي مشاركة نوره بسخاء."],
    growth: ["The true king serves. When the heart shines for others, the light never fades.", "الملك الحقيقي يخدم. وحين يتألّق القلب من أجل الآخرين لا ينطفئ نوره أبدًا."],
  },
  virgo: {
    personality: ["Virgo is the archetype of the healer and the harvest: careful, thoughtful and devoted to doing things well.", "العذراء هي نموذج الشافي والحصاد: دقيقة ومتأمّلة ومخلصة لإتقان العمل."],
    strengths: ["Precision, service and a clear mind. Virgo notices the small things that make life work for everyone.", "الدقة والخدمة والعقل الصافي. العذراء تلاحظ التفاصيل الصغيرة التي تجعل الحياة تسير للجميع."],
    humor: ["Virgo has a list for everything, including a list of the lists, and it will gently correct the spelling on yours.", "للعذراء قائمة لكل شيء، حتى قائمة بالقوائم، وستصحّح بلطف الأخطاء الإملائية في قائمتك."],
    love: ["Love for Virgo is shown through care and small acts of service. Its lesson is that love does not need to be perfect to be true.", "الحب عند العذراء يظهر بالرعاية وبأفعال الخدمة الصغيرة. ودرسها أن الحب لا يحتاج إلى الكمال ليكون صادقًا."],
    luck: ["Traditionally linked with Mercury and with Wednesday. Its symbolic opportunity is in useful work done with love.", "ترتبط تقليديًا بكوكب عطارد وبيوم الأربعاء. وفرصتها الرمزية في العمل النافع المؤدّى بمحبة."],
    growth: ["Perfection belongs to God; our part is sincerity. There is grace in what is perfectly imperfect.", "الكمال لله، ونصيبنا الإخلاص. وفي النقص الجميل نعمة."],
  },
  libra: {
    personality: ["Libra is the archetype of the scales: graceful, fair and in love with harmony and beauty.", "الميزان هو نموذج الكفّتين: رشيق وعادل وعاشق للانسجام والجمال."],
    strengths: ["Diplomacy, kindness and a sense of justice. Libra makes peace look elegant.", "الدبلوماسية واللطف والإحساس بالعدل. الميزان يجعل السلام يبدو أنيقًا."],
    humor: ["Ask Libra where to eat and you will both be very hungry, very polite and still deciding an hour later.", "اسأل الميزان أين نأكل، وستكونان جائعين جدًا ومهذّبين جدًا وما زلتما تقرّران بعد ساعة."],
    love: ["Love for Libra is partnership, romance and beauty shared. Its lesson is to keep its own voice inside the harmony.", "الحب عند الميزان شراكة ورومانسية وجمال مشترك. ودرسه أن يحتفظ بصوته داخل الانسجام."],
    luck: ["Traditionally linked with Venus and with Friday. Its symbolic opportunity is in partnership, art and fair agreements.", "يرتبط تقليديًا بكوكب الزهرة وبيوم الجمعة. وفرصته الرمزية في الشراكة والفن والاتفاقات العادلة."],
    growth: ["Balance is not standing still; it is returning to the center again and again. Choosing is also an act of love.", "التوازن ليس وقوفًا ساكنًا، بل عودة إلى المركز مرة بعد مرة. والاختيار أيضًا فعل محبة."],
  },
  scorpio: {
    personality: ["Scorpio is the archetype of depth and transformation: intense, loyal and never satisfied with the surface.", "العقرب هو نموذج العمق والتحوّل: شديد ووفيّ ولا يكتفي أبدًا بالسطح."],
    strengths: ["Loyalty, focus and the courage to face what is hidden. Scorpio can rise again from any ending.", "الوفاء والتركيز والشجاعة لمواجهة الخفيّ. العقرب يستطيع أن ينهض من جديد بعد أي نهاية."],
    humor: ["Scorpio knows exactly what you did last summer, and it is still deciding whether to tell you that it knows.", "العقرب يعرف تمامًا ما فعلته الصيف الماضي، وما زال يقرّر إن كان سيخبرك بأنه يعرف."],
    love: ["Love for Scorpio is all or nothing, deep and devoted. Its lesson is that trust grows when we let the light in.", "الحب عند العقرب كل شيء أو لا شيء، عميق ومخلص. ودرسه أن الثقة تنمو حين نسمح للنور بالدخول."],
    luck: ["Traditionally linked with Mars and with Tuesday. Its symbolic opportunity is in renewal, letting the old fall away so the new can come.", "يرتبط تقليديًا بكوكب المريخ وبيوم الثلاثاء. وفرصته الرمزية في التجدّد، أن يترك القديم يسقط ليأتي الجديد."],
    growth: ["The deepest mystery is the soul itself. Transformation is love that dared to go all the way down.", "أعمق الأسرار هي الروح ذاتها. والتحوّل محبة تجرّأت على النزول إلى الأعماق."],
  },
  sagittarius: {
    personality: ["Sagittarius is the archetype of the archer and the traveler: free, honest and always aiming at a farther horizon.", "القوس هو نموذج الرامي والرحّالة: حرّ وصريح ويصوّب دائمًا نحو أفق أبعد."],
    strengths: ["Optimism, generosity and a big appetite for learning. Sagittarius turns life into a journey of meaning.", "التفاؤل والكرم والشغف الكبير بالتعلّم. القوس يحوّل الحياة إلى رحلة معنى."],
    humor: ["Sagittarius tells the truth so honestly that it sometimes needs a passport to get away from the conversation.", "القوس يقول الحقيقة بصراحة شديدة حتى إنه يحتاج أحيانًا إلى جواز سفر للهروب من الحديث."],
    love: ["Love for Sagittarius is adventure, laughter and freedom shared. Its lesson is that commitment can be the widest horizon of all.", "الحب عند القوس مغامرة وضحك وحرية مشتركة. ودرسه أن الالتزام قد يكون أوسع الآفاق."],
    luck: ["Traditionally linked with Jupiter and with Thursday. Its symbolic opportunity is in travel, study and an open mind.", "يرتبط تقليديًا بكوكب المشتري وبيوم الخميس. وفرصته الرمزية في السفر والعلم والعقل المنفتح."],
    growth: ["The longest journey is inward. Truth spoken with kindness travels farther than any arrow.", "أطول رحلة هي الرحلة إلى الداخل. والحقيقة المقولة بلطف تسافر أبعد من أي سهم."],
  },
  capricorn: {
    personality: ["Capricorn is the archetype of the mountain and the sea-goat: patient, responsible and built for the long climb.", "الجدي هو نموذج الجبل وماعز البحر: صبور ومسؤول ومخلوق للصعود الطويل."],
    strengths: ["Discipline, wisdom and reliability. Capricorn keeps its promises and builds what lasts.", "الانضباط والحكمة والجدارة بالثقة. الجدي يفي بوعوده ويبني ما يدوم."],
    humor: ["Capricorn was born forty years old and becomes younger every year, until one day it finally takes a holiday.", "يولد الجدي وعمره أربعون عامًا ثم يصغر كل عام، حتى يأتي يوم يأخذ فيه أخيرًا إجازة."],
    love: ["Love for Capricorn is loyal, protective and proven in actions over time. Its lesson is to let its heart be seen, not only its strength.", "الحب عند الجدي وفيّ وحامٍ ويُثبت بالأفعال مع الزمن. ودرسه أن يُظهر قلبه لا قوته فقط."],
    luck: ["Traditionally linked with Saturn and with Saturday. Its symbolic opportunity is in steady effort that becomes mastery.", "يرتبط تقليديًا بكوكب زحل وبيوم السبت. وفرصته الرمزية في الجهد الثابت الذي يصير إتقانًا."],
    growth: ["The summit is not the goal; who we become while climbing is. Rest is part of the climb.", "القمة ليست الهدف، بل من نصبح ونحن نصعد. والراحة جزء من الصعود."],
  },
  aquarius: {
    personality: ["Aquarius is the archetype of the water bearer: original, independent and pouring new ideas for all of humanity.", "الدلو هو نموذج حامل الماء: أصيل ومستقل يسكب الأفكار الجديدة للبشرية كلها."],
    strengths: ["Vision, friendship and a humanitarian heart. Aquarius sees the future and invites everyone into it.", "الرؤية والصداقة وقلب إنساني. الدلو يرى المستقبل ويدعو الجميع إليه."],
    humor: ["Aquarius loves humanity deeply, and would just like a little space from the humans while it designs a better world for them.", "الدلو يحب البشرية حبًا عميقًا، ويريد فقط بعض المسافة عن البشر ريثما يصمّم لهم عالمًا أفضل."],
    love: ["Love for Aquarius begins as friendship and grows through freedom. Its lesson is that closeness does not cancel independence.", "الحب عند الدلو يبدأ صداقة وينمو بالحرية. ودرسه أن القرب لا يلغي الاستقلال."],
    luck: ["Traditionally linked with Saturn and with Saturday. Its symbolic opportunity is in community, invention and ideas that serve others.", "يرتبط تقليديًا بكوكب زحل وبيوم السبت. وفرصته الرمزية في الجماعة والابتكار والأفكار التي تخدم الآخرين."],
    growth: ["We are all from another planet and all from the same Source. The future is built with the heart as much as the mind.", "كلنا من كوكب آخر، وكلنا من المصدر نفسه. والمستقبل يُبنى بالقلب كما يُبنى بالعقل."],
  },
  pisces: {
    personality: ["Pisces is the archetype of the ocean and the dream: compassionate, intuitive and close to the unseen.", "الحوت هو نموذج المحيط والحلم: رحيم وحدسيّ وقريب من الغيب."],
    strengths: ["Compassion, imagination and a gift for art and healing. Pisces feels what others cannot say.", "الرحمة والخيال وموهبة في الفن والشفاء. الحوت يشعر بما لا يستطيع الآخرون قوله."],
    humor: ["Pisces went to the shop for milk and came back with a poem, a stray cat and a new life purpose, but no milk.", "ذهب الحوت إلى الدكان ليشتري حليبًا، فعاد بقصيدة وقطة شاردة وهدف جديد للحياة، ولكن بلا حليب."],
    love: ["Love for Pisces is devotion, tenderness and soul connection. Its lesson is to love with open eyes and keep its own shore.", "الحب عند الحوت تفانٍ وحنان واتصال روحي. ودرسه أن يحب بعينين مفتوحتين وأن يحفظ شاطئه الخاص."],
    luck: ["Traditionally linked with Jupiter and with Thursday. Its symbolic opportunity is in art, intuition and quiet acts of kindness.", "يرتبط تقليديًا بكوكب المشتري وبيوم الخميس. وفرصته الرمزية في الفن والحدس وأفعال اللطف الهادئة."],
    growth: ["The drop remembers the ocean. Boundaries are not walls; they are how the river reaches the sea.", "القطرة تتذكّر المحيط. والحدود ليست جدرانًا، بل هي ما يوصل النهر إلى البحر."],
  },
};

export function defaultEntries() {
  const signs = SIGNS.map(([key, symbol, en, ar, element, from, to, song, musical, themes, visual], i) => ({
    key, order: i + 1, kind: "sign", status: "draft", symbol, element, from, to,
    name: his(en, ar), song: t(song), musical: t(musical, AR[key][0], true, false), themes: t(themes, AR[key][1], true, false),
    visual, sections: Object.fromEntries(Object.entries(S[key]).map(([k, [enText, arText]]) => [k, draft(enText, arText)])),
    quote: t(), teaching: "", songId: "", art: null,
  }));
  signs.push({
    key: "one-universe", order: 13, kind: "finale", status: "draft", symbol: "", element: "", from: null, to: null,
    name: his("ONE UNIVERSE", "كون واحد"), song: t("ONE UNIVERSE"),
    musical: t("Grand multicultural dance anthem combining the musical identities of the album.", "نشيد رقص كبير متعدد الثقافات يجمع الهويات الموسيقية للألبوم كله.", true, false),
    themes: t("Infinite diversity, one divine unity.", "تنوّع لا نهائي، ووحدة إلهية واحدة.", true, false),
    visual: "All twelve zodiac symbols united within one luminous celestial circle.",
    sections: Object.fromEntries(SECTION_KEYS.map((k) => [k, t()])), quote: t(), teaching: "", songId: "", art: null,
  });
  return signs;
}
