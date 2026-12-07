// Healing from Harm: Abuse and the Way to Safety (Samadhi, Dec 6 2026). Its own tab beside Narcissism.
// Every form of abuse: emotional, mental, physical, sexual, financial, energetic and spiritual, neglect and control.
// Written for safety and healing, never for blame. Scripture checked Dec 2026: King James Bible; Pickthall's Qur'an (1930);
// Sunan al-Tirmidhi 3895; Mishnah Sanhedrin 4:5. Help lines checked Dec 2026 (US): National Domestic Violence Hotline
// 1-800-799-7233 (text START to 88788); RAINN 1-800-656-4673; Childhelp 1-800-422-4453; Eldercare Locator 1-800-677-1116;
// 988 Suicide & Crisis Lifeline; 911. NNEDV: financial abuse occurs in 99% of domestic violence cases.

const H = [
  ["healing-from-harm-understanding-abuse", "Understanding Abuse"],
  ["healing-from-harm-emotional-and-mental-abuse", "Emotional and Mental"],
  ["healing-from-harm-physical-and-sexual-abuse", "Physical and Sexual"],
  ["healing-from-harm-financial-abuse-and-control", "Financial and Control"],
  ["healing-from-harm-energetic-and-spiritual-abuse", "Energetic and Spiritual"],
  ["healing-from-harm-the-way-to-safety-and-healing", "Safety and Healing"],
];
const series = (n) => `*Healing from Harm · ${n} of ${H.length}: ${H.map(([s, t]) => `[${t}](/teachings/${s})`).join(" · ")}*`;
const carry = (line) => `\n\n## Carry this with you\n*${line}*`;

const help = `## If you need help now
- **In danger right now: call 911.**
- **National Domestic Violence Hotline:** 1-800-799-7233, or text START to 88788. Free and confidential, 24 hours a day.
- **RAINN, the National Sexual Assault Hotline:** 1-800-656-4673.
- **Childhelp, the National Child Abuse Hotline:** 1-800-422-4453 (call or text).
- **For an older adult or an adult with a disability:** the Eldercare Locator, 1-800-677-1116, connects you to Adult Protective Services.
- **If you are in emotional crisis:** call or text **988**.

These are United States numbers. In other countries, call your local emergency number or a local helpline.`;

const notYourFault = `> **It is not your fault. No one deserves to be harmed. You are not alone, and help is real.**`;

export const healingHarm = [
  { slug: "healing-from-harm-understanding-abuse", tag: "Healing from Harm · 1", title: "Understanding Abuse: Its Many Forms and Its Roots in Control",
    summary: "What abuse is: a pattern of power and control, not a single bad day. Its many forms (emotional, mental, physical, sexual, financial, energetic, spiritual, neglect), the cycle it moves in, why it is so hard to leave, and what every tradition teaches about the sacred duty to protect the vulnerable.",
    body: `${series(1)}

${notYourFault}

**Abuse is a pattern of behaviour that one person uses to gain power and control over another.** It is not one argument or one bad day. It repeats, it grows, and it leaves the other person smaller, more afraid and less free. It can happen between partners, from parents to children, from grown children to elderly parents, between relatives, at work, and in communities of faith.

## The many forms of abuse
- **Emotional:** insults, humiliation, threats, constant criticism, coldness used as punishment. See [Emotional and Mental Abuse](/teachings/healing-from-harm-emotional-and-mental-abuse).
- **Mental (psychological):** confusing someone until they doubt their own memory and mind, often called *gaslighting*.
- **Physical:** hitting, pushing, choking, restraining, or harming with objects. See [Physical and Sexual Abuse](/teachings/healing-from-harm-physical-and-sexual-abuse).
- **Sexual:** any sexual act or touch without free and full consent, inside or outside marriage.
- **Financial (economic):** controlling money, work and property to trap someone. See [Financial Abuse and Control](/teachings/healing-from-harm-financial-abuse-and-control).
- **Control and isolation:** watching phones, deciding who someone may see, cutting them off from family and friends.
- **Energetic:** draining, invading or manipulating another person's energy, attention and inner peace. See [Energetic and Spiritual Abuse](/teachings/healing-from-harm-energetic-and-spiritual-abuse).
- **Spiritual:** using God, scripture, a teacher's authority or fear of punishment to control.
- **Neglect:** withholding the care a child, an elder or a dependent person needs: food, safety, medicine, attention and love.
- **Digital:** tracking, spying, threatening or shaming through phones and the internet.

## The cycle
Many survivors describe a repeating cycle: **tension builds**, then comes an **outburst**, then **apologies, gifts and promises**, then a **calm** that feels like hope, until the tension builds again. The calm is real, but so is the pattern. Watch the pattern, not the promises.

## Why it is so hard to leave
People stay for many reasons, and none of them is weakness: love and hope, fear of what the abuser will do, children, money, shame, faith, family pressure, nowhere to go. Leaving is often the most dangerous moment, which is why a **safety plan** with trained help matters. See [The Way to Safety and Healing](/teachings/healing-from-harm-the-way-to-safety-and-healing).

## What the traditions teach
- **To save one life.** The Mishnah teaches that whoever saves a single life is as if they saved an entire world (Sanhedrin 4:5). And the Torah commands: "neither shalt thou stand against the blood of thy neighbour" (Leviticus 19:16), which the sages read as: do not stand by while your neighbour's blood is shed.
- **Kindness in the home.** The Qur'an commands husbands: "consort with them in kindness" (4:19, Pickthall), and the Prophet Muhammad said, "The best of you is the one who is best to his family, and I am the best of you to my family" (Sunan al-Tirmidhi 3895).
- **Love without bitterness.** "Husbands, love your wives, and be not bitter against them" (Colossians 3:19). "Fathers, provoke not your children to wrath" (Ephesians 6:4).
- **Do no harm.** Hinduism, Buddhism and Jainism teach *ahimsa*, non-harming of any living being, in deed, word and thought.
- **The honour of women.** The *Manusmriti* teaches that where women are honoured, the gods rejoice (3.56).

No scripture asks anyone to accept abuse. Faith is meant to protect the vulnerable, never to trap them.

${help}

## Sources
- National Domestic Violence Hotline, "Types of Abuse", thehotline.org.
- Mishnah Sanhedrin 4:5; Leviticus 19:16, Colossians 3:19 and Ephesians 6:4 (King James Bible); Qur'an 4:19 (Pickthall, 1930); Sunan al-Tirmidhi 3895; *Manusmriti* 3.56.${carry("Love never needs fear to hold it together. Where there is control and fear, it is time to reach for help.")}` },

  { slug: "healing-from-harm-emotional-and-mental-abuse", tag: "Healing from Harm · 2", title: "Emotional and Mental Abuse: The Wounds No One Can See",
    summary: "The hidden forms of abuse: insults and humiliation, threats, silent punishment, gaslighting that makes you doubt your own mind, isolation and coercive control. The signs, what they do to the heart and the nervous system, and how to start trusting yourself again.",
    body: `${series(2)}

${notYourFault}

Emotional and mental abuse leave no bruises, so they are often the hardest to name. Many survivors say these wounds took the longest to heal.

## The signs
- **Words that cut:** name-calling, mocking, insults about your body, mind, family or faith, often "only joking".
- **Humiliation:** shaming you in front of others or online.
- **Threats:** to leave, to take the children, to hurt you, themselves, a pet, or to expose your secrets.
- **Silent punishment:** freezing you out for days when you disagree.
- **Gaslighting:** denying what happened, twisting your words, telling you that you are "crazy", "too sensitive" or "remembering it wrong", until you doubt your own mind.
- **Isolation:** making it hard to see friends and family, or turning them against you.
- **Control:** checking your phone, choosing your clothes, deciding where you go and when.
- **Blame:** making every problem your fault.
- **Walking on eggshells:** you plan every word to avoid their anger.

## What it does
Living with constant criticism and fear keeps the body in a state of alarm. Survivors often describe anxiety, sleeplessness, sadness, headaches, stomach trouble, numbness and a lost sense of who they are. Children who grow up with it may carry it into adulthood.

## Coercive control
When many of these behaviours work together to dominate a person's daily life, professionals call it **coercive control**. In England and Wales it has been a crime since 2015 (Serious Crime Act 2015, section 76), and a growing number of US states recognise it in their laws.

## The spiritual view
The traditions teach that **words carry great power**: "Death and life are in the power of the tongue" (Proverbs 18:21). Words used to wound are a misuse of a sacred gift. See [The Power of Words](/teachings/the-power-of-words).

## Coming back to yourself
- **Name it.** Write down what was said and done, with dates. It protects your clarity.
- **Tell someone you trust.** Isolation is the abuser's strongest tool; connection is yours.
- **Trust your body.** If you feel afraid, small or confused around someone, that feeling is information.
- **Seek counselling** with someone who understands emotional abuse.
- **Rebuild your inner voice:** prayer, journaling and time with kind people help you hear yourself again.

See also [Narcissism: Protecting Yourself](/teachings/narcissism-protecting-yourself).

${help}

## Sources
- National Domestic Violence Hotline, "Emotional and Verbal Abuse" and "What Is Gaslighting?", thehotline.org.
- UK Serious Crime Act 2015, section 76, "Controlling or coercive behaviour in an intimate or family relationship".
- Proverbs 18:21 (King James Bible).${carry("Your mind is not broken. Your memory is not wrong. Your feelings are telling you the truth.")}` },

  { slug: "healing-from-harm-physical-and-sexual-abuse", tag: "Healing from Harm · 3", title: "Physical and Sexual Abuse: The Body Is Sacred",
    summary: "Violence against the body and any sexual act without free consent: the signs, the warning signs of danger, consent inside and outside marriage, care for children, and the teaching of every tradition that the body is a temple that no one has the right to violate.",
    body: `${series(3)}

${notYourFault}

The traditions teach that the body is a temple (1 Corinthians 6:19). **No one, not a partner, a parent, a relative, a teacher or a stranger, has the right to violate it.**

## Physical abuse
- Hitting, slapping, kicking, pushing, biting, burning, choking or strangling.
- Restraining, locking someone in or out, blocking the door.
- Using or threatening to use a weapon or an object.
- Denying food, sleep, medicine or medical care.
- Harming or threatening children or pets to frighten you.

**Choking or strangling is a serious danger sign.** Any hand on the throat means the violence may become deadly. Call for help.

## Sexual abuse
**Sexual abuse is any sexual act, touch or pressure without free, full and continuing consent.**
- Consent cannot be given by a child, by someone asleep, drunk or drugged, or by someone who is afraid to say no.
- **Marriage does not erase consent.** Forcing or pressuring a spouse is abuse.
- Pressure, threats, guilt or "you owe me" are not consent.
- Sharing or threatening to share intimate pictures is abuse.

## Protecting children
Children cannot protect themselves. Watch for sudden fear of a person or place, changes in sleep or behaviour, withdrawn sadness, or knowledge beyond their age. **Believe a child who tells you.** Stay calm, thank them for telling, and call Childhelp or the authorities. See [Every Child Is a Sacred Trust](/library?tab=children).

## After an assault
- Get to a safe place, and call 911 if you are in danger or hurt.
- Medical care matters even if you feel fine; RAINN can connect you to a local center that offers care and support, whether or not you report.
- What happened is never your fault, no matter what you wore, drank, said or did.

## The spiritual view
Every tradition treats violence against the innocent as a grave wrong. The Prophet Muhammad never struck a woman or a servant, as his wife Aisha reported (Sahih Muslim 2328). Jesus warned that whoever harms a little one would be better off with a millstone around their neck (Matthew 18:6). The soul of the one who was harmed is not stained by what was done to it; the light within remains whole.

${help}

## Sources
- RAINN, "Types of Sexual Violence" and "What Consent Looks Like", rainn.org.
- National Domestic Violence Hotline, "Physical Abuse", thehotline.org.
- 1 Corinthians 6:19 and Matthew 18:6 (King James Bible); Sahih Muslim 2328.${carry("Your body is a temple. What was done to it was wrong, and the light within you was never broken.")}` },

  { slug: "healing-from-harm-financial-abuse-and-control", tag: "Healing from Harm · 4", title: "Financial Abuse and Control: When Money Becomes a Chain",
    summary: "Financial abuse is present in almost every case of domestic abuse: controlling money, blocking work, running up debt in another's name, stealing from elders. The signs, how it traps people, and the first steps to financial freedom.",
    body: `${series(4)}

${notYourFault}

Money can be a tool of love and care, or a chain. **The National Network to End Domestic Violence reports that financial abuse occurs in 99% of domestic violence cases**, and that worry about money is one of the main reasons survivors stay with, or return to, an abusive partner.

## The signs
- Taking all the money, or giving a tiny "allowance" and demanding receipts for everything.
- Forbidding you to work, or sabotaging your job by calling, stalking or causing scenes there.
- Hiding the family's money, accounts or debts.
- Running up debt or taking loans in your name, or ruining your credit.
- Stealing your wages, savings, property or inheritance.
- Making you work in a family business without pay.
- Refusing to pay bills or child support to keep you weak.

## Elders and the vulnerable
Older people and people with disabilities are often targeted by relatives, carers or strangers: pressure to sign papers, misuse of their cards and accounts, or "loans" never repaid. If you suspect it, contact the Eldercare Locator (1-800-677-1116) to reach Adult Protective Services.

## First steps to freedom
- **Know what is yours.** Quietly learn about accounts, debts and property in your name.
- **Keep copies** of important papers (ID, birth certificates, bank and tax papers) somewhere safe outside the home, or with someone you trust.
- **Open your own account** if it is safe to do so.
- **Check your credit report** for debts you did not make.
- **Ask a domestic violence program** for financial help: many offer budgeting, credit repair and emergency support.

## The spiritual view
The traditions teach that wealth is a trust from God, lent to us to care for one another. The Qur'an warns against devouring one another's property wrongfully (2:188), and the Torah forbids withholding a worker's wages overnight (Leviticus 19:13). Using money to cage another person betrays that trust. See [Charity: Sharing the Blessings We Were Lent](/teachings/charity-sharing-our-blessings).

${help}

## Sources
- National Network to End Domestic Violence, "About Financial Abuse" and the Financial Abuse Fact Sheet, nnedv.org.
- Qur'an 2:188 (Pickthall, 1930); Leviticus 19:13 (King James Bible).${carry("Money was lent to us to care for one another, never to cage one another.")}` },

  { slug: "healing-from-harm-energetic-and-spiritual-abuse", tag: "Healing from Harm · 5", title: "Energetic and Spiritual Abuse: When Light Is Used to Control",
    summary: "The subtle forms of harm: people who drain, invade and manipulate another's energy and peace, and leaders who use God, scripture, fear or a teacher's authority to control. The signs, how to protect your field, and how to keep your faith while leaving a harmful group.",
    body: `${series(5)}

${notYourFault}

## Energetic abuse
The energy traditions teach that every person has a field of light (see [The Human Aura](/library?tab=aura)), and that this field can be drained or invaded. Energetic abuse is the deliberate or habitual misuse of another person's energy, attention and peace:
- **Constant draining:** endless crises, complaints and demands, until you have nothing left for yourself.
- **Invading:** pushing into your space, your thoughts and your quiet, ignoring every "no".
- **Feeding on reactions:** provoking anger, tears or fear because the drama gives them energy.
- **Using fear of the unseen:** threatening curses, the evil eye or "bad energy" to frighten you into obedience.
- **Guilt and obligation:** "after all I have done for you" used to bind you.

**How to protect your field:** clear boundaries, time apart, prayer, the tube of light and the violet flame, time in nature, and cutting the cords of attachment in prayer. See [Cleansing, Protecting and Brightening the Aura](/teachings/aura-cleansing-protecting-brightening) and [Boundaries and Spiritual Protection](/teachings/boundaries-and-spiritual-protection).

## Spiritual abuse
Spiritual abuse is **using God, faith, scripture or spiritual authority to control, shame or exploit a person.** It can happen in any religion, any spiritual group and any family.
- "God will punish you if you question me", or "your doubts are the devil".
- A teacher or leader who must never be questioned, and who claims a special line to God.
- Scripture quoted to justify violence, to demand obedience in the home, or to silence a victim.
- Shaming people for illness, poverty or grief as "lack of faith".
- Demands for money, labour, secrecy or sexual favours in the name of the path.
- Cutting members off from family and friends outside the group.

## The healthy path looks different
A true teacher points you to God within you, not to themselves. A healthy community welcomes questions, respects your family and your freedom, is open about money, and lets you leave in peace. Jesus said of false prophets, "Ye shall know them by their fruits" (Matthew 7:16), and the Buddha told the Kalamas not to accept a teaching only because of a teacher's authority, but to test it by whether it leads to welfare and happiness (Kalama Sutta, AN 3.65).

## Keeping your faith
Leaving a harmful group or teacher does not mean leaving God. Many survivors find that their faith becomes **more** their own, gentler and more true, once fear is removed. Take your time; let love, not fear, lead you back.

${help}

## Sources
- Lisa Oakley and Justin Humphreys, *Escaping the Maze of Spiritual Abuse* (SPCK, 2019).
- Matthew 7:16 (King James Bible); *Kalama Sutta*, Anguttara Nikaya 3.65.${carry("God's love never needs fear to hold you. Any light that cages you is not the true Light.")}` },

  { slug: "healing-from-harm-the-way-to-safety-and-healing", tag: "Healing from Harm · 6", title: "The Way to Safety and Healing: From Surviving to Shining Again",
    summary: "How to make a safety plan, how to help a friend or family member, neglect of children and elders, and the long road of healing: body, mind and soul. Why forgiveness never requires going back, and how the light within a survivor shines again.",
    body: `${series(6)}

${notYourFault}

## Making a safety plan
A safety plan is a simple, personal plan for how to stay as safe as possible, whether you stay, are preparing to leave, or have left. Trained advocates at the National Domestic Violence Hotline can make one with you, free and in confidence.
- Know where you can go and who you can call at any hour.
- Keep a bag ready: ID, papers, money, medicine, keys, phone charger.
- Agree on a code word with a trusted person that means "call for help".
- Be careful with phones and computers that may be watched; use a safer device to look for help.
- Leaving is often the most dangerous time: plan it with trained help.

## Neglect
Neglect is abuse by absence: a child left without food, safety, schooling, medicine or love; an elder left alone, unwashed, unfed or without care. If you see it, speak up: call Childhelp (1-800-422-4453) for a child, or the Eldercare Locator (1-800-677-1116) for an older adult.

## Helping someone you love
- **Listen and believe.** Do not judge, push or blame.
- **Say it is not their fault**, and that they deserve to be safe.
- **Do not confront the abuser**; it can raise the danger.
- **Share the help lines**, and offer practical help: a ride, a place to stay, keeping a bag.
- **Be patient.** People often leave more than once before they leave for good.

## Healing: body, mind and soul
- **Body:** rest, gentle movement, good food, sleep, and medical care for old injuries.
- **Mind:** trauma-informed counselling helps the nervous system learn that the danger has passed. Survivor groups help you see you are not alone.
- **Soul:** prayer, meditation, music, nature and loving community help the light return. See [Breathing in Nature](/teachings/breathing-in-nature) and [The Human Aura](/library?tab=aura).

## Forgiveness never means going back
The traditions treasure forgiveness, but **forgiveness is not reconciliation, and it is not permission.** You may forgive, in time and in your own way, for the freedom of your own heart, and still never return, never trust again, and seek justice. See [The Power of Forgiveness](/teachings/the-power-of-forgiveness).

## Shining again
The soul is never destroyed by what was done to it. Many survivors become the kindest helpers, the clearest teachers and the strongest protectors of others. Healing is not forgetting; it is the day you realise that what happened is part of your story, and no longer the whole of it.

${help}

## Sources
- National Domestic Violence Hotline, "Create a Safety Plan", thehotline.org.
- Childhelp, childhelp.org; Eldercare Locator, eldercare.acl.gov.
- Judith Herman, *Trauma and Recovery* (1992).${carry("You survived. Now, step by step, with help and with love, you can shine again.")}` },
];
