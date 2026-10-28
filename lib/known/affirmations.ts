/**
 * lib/known/affirmations.ts
 *
 * The practice home's daily line (NEXT_PUBLIC_PRACTICE_DAILY): one trait a
 * day from the ones a person follows, in the direction their report found
 * (low, mid or high). Fixed copy, no generation. DRAFT: written for sign-off,
 * not yet approved. Plain words, "you" voice, one kind thing about the trait
 * and one small thing to try today.
 */

export type Direction = 'low' | 'mid' | 'high'

export const AFFIRMATIONS: Record<string, Record<Direction, string>> = {
  // Emotional range
  Anxiety: {
    low: 'You stay calm when things are unclear. Let that calm help someone else today.',
    mid: 'You notice what could go wrong, then you carry on. Trust that balance today.',
    high: 'You see what others miss. Name one worry today, then let it rest.',
  },
  Anger: {
    low: 'Little things roll off you. That steadiness makes you easy to be around.',
    mid: 'You know where your lines are. Say one of them kindly today.',
    high: 'You feel strongly when something matters. Take one slow breath before you answer today.',
  },
  Depression: {
    low: 'Your mood bounces back. Share some of that lightness with someone today.',
    mid: 'You take the ups and downs in your stride. Notice one good moment today.',
    high: 'Some days feel heavy, and that is allowed. Do one small thing that is kind to you today.',
  },
  'Self-Consciousness': {
    low: 'You feel at ease with people. Help someone else feel the same today.',
    mid: 'You know how you come across, and you still show up. That takes care.',
    high: 'You pay close attention to how you come across. Today, let one moment just be.',
  },
  Immoderation: {
    low: 'You know when to stop. That is a quiet kind of strength.',
    mid: 'You enjoy things without going overboard. Enjoy one thing fully today.',
    high: 'You go after what you want. Pick one thing today and give it your whole heart.',
  },
  Vulnerability: {
    low: 'You stay steady when things pile up. Others lean on that.',
    mid: 'You bend without breaking. Give yourself credit for that today.',
    high: 'You feel the weight of a full day. Pick one thing to set down today.',
  },

  // Social energy
  Friendliness: {
    low: 'You take your time with people, and your trust means more for it.',
    mid: 'Your warmth is easy to feel. Pass some of it on today.',
    high: 'You make people feel welcome fast. Notice who could use that today.',
  },
  Gregariousness: {
    low: 'You know the value of your own company. Make some room for it today.',
    mid: 'You enjoy people and you enjoy quiet. Choose what you need today.',
    high: 'You light up around people. Reach out to one of them today.',
  },
  Assertiveness: {
    low: 'You give others room to lead. Your listening shapes more than you think.',
    mid: 'You speak up when it counts. Trust your timing today.',
    high: 'You can set the direction today. Leave room for one other voice too.',
  },
  'Activity Level': {
    low: 'You move at a pace that lets you notice things. Enjoy that today.',
    mid: 'You keep a good rhythm. Protect a little breathing room today.',
    high: 'You like a full day. Give your best pace to the one thing that matters most.',
  },
  'Excitement-Seeking': {
    low: 'You find joy in the calm and familiar. Savor one quiet moment today.',
    mid: 'You like a little adventure. Say yes to one small new thing today.',
    high: 'You come alive with a bit of thrill. Find a safe spark of it today.',
  },
  Cheerfulness: {
    low: 'You take things seriously, and people trust you for it. Let one thing make you smile today.',
    mid: 'You find the bright side without forcing it. Share one good thing today.',
    high: 'Your good mood is catching. Spend some of it on someone today.',
  },

  // Ideas and experiences
  Imagination: {
    low: 'You see things as they are. That clear view helps others today.',
    mid: 'You mix real life with a little daydreaming. Follow one idea today.',
    high: 'Your mind loves to wander and wonder. Write down one idea today.',
  },
  'Artistic Interests': {
    low: 'You like what is useful and real. Notice one thing today that works beautifully.',
    mid: 'You notice beauty in everyday things. Stop for one of them today.',
    high: 'Beauty feeds you. Look for one thing today that you find lovely.',
  },
  Emotionality: {
    low: 'You keep a cool head when feelings run high. That helps the people around you.',
    mid: 'You know what you feel and you can say it. Name one feeling today.',
    high: 'You feel things fully. Let that tell you what matters today.',
  },
  Adventurousness: {
    low: 'You know what works for you. Enjoy one familiar comfort today.',
    mid: 'You like a little change. Try one new thing, however small, today.',
    high: 'New places and ideas pull you in. Go somewhere new today, even in your head.',
  },
  Intellect: {
    low: 'You like ideas you can use. Put one to work today.',
    mid: 'You ask good questions. Follow one of them today.',
    high: 'You love to think things through. Give one puzzle your full attention today.',
  },
  Liberalism: {
    low: 'You value what has stood the test of time. Lean on one good habit today.',
    mid: 'You are open to new ways and you respect old ones. Weigh one choice today.',
    high: 'You like to question how things are done. Ask one good why today.',
  },

  // Getting along
  Trust: {
    low: 'You look before you leap with people. That care protects you.',
    mid: 'You give trust where it is earned. Notice who has earned yours.',
    high: 'You see the good in people. Let someone know you believe in them today.',
  },
  Morality: {
    low: 'You know how the world works and you deal with it. Use that sense well today.',
    mid: 'You keep your word. Someone is counting on that today.',
    high: 'You say what you mean. Your honesty is a gift today.',
  },
  Altruism: {
    low: 'You know how to stand on your own. Let someone help you today, too.',
    mid: 'You think of others without losing yourself. Do one kind thing today.',
    high: 'You give a lot to others. Save a little of that care for yourself today.',
  },
  Cooperation: {
    low: 'You say things straight. Pair that with a kind word today.',
    mid: 'You can stand firm and still meet people halfway. Use that today.',
    high: 'You help people get along. Remember that your view counts too.',
  },
  Modesty: {
    low: 'You know what you are good at. Let it show today.',
    mid: 'You hold your strengths lightly. Accept one compliment today.',
    high: 'You let others shine. Take a moment to notice your own good work today.',
  },
  Sympathy: {
    low: 'You keep a clear head when others are upset. That steadiness helps.',
    mid: 'You care, and you stay grounded. Check in on one person today.',
    high: 'You feel for others deeply. Be just as gentle with yourself today.',
  },

  // Drive and discipline
  'Self-Efficacy': {
    low: 'You question things before you start. That care is worth something. Begin one small task today.',
    mid: 'You can handle what comes. Trust that today.',
    high: 'You believe you can do it, and often you can. Take on one hard thing today.',
  },
  Orderliness: {
    low: 'You go with the flow. Enjoy one unplanned moment today.',
    mid: 'You keep things in good enough order. Tidy one small corner today.',
    high: 'You like things in their place. Let one small thing stay messy today.',
  },
  Dutifulness: {
    low: 'You choose your own commitments. Pick one that matters and keep it today.',
    mid: 'People can count on you. Count on yourself today too.',
    high: 'You keep your promises. Make one to yourself today.',
  },
  'Achievement-Striving': {
    low: 'You know that rest matters. Enjoy doing enough today.',
    mid: 'You push for progress. Take one real step forward today.',
    high: 'You aim high. Celebrate one thing you already did today.',
  },
  'Self-Discipline': {
    low: 'You follow your energy. Pick the one task that feels right and start it today.',
    mid: 'You keep going most of the time. Finish one thing today.',
    high: 'You see things through. Allow yourself a real break after one today.',
  },
  Cautiousness: {
    low: 'You act fast and learn by doing. Pause once before a big choice today.',
    mid: 'You think, then you act. Trust that order today.',
    high: 'You think things through. Make one small choice quickly today.',
  },
}

/** Today's trait from the ones a person follows: one a day, in turn. */
export function affirmationIndex(count: number, date: Date = new Date()): number {
  if (count <= 0) return 0
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000)
  return day % count
}

/** The line for a trait in a direction; the middle line when the direction is unknown. */
export function affirmationFor(facet: string, direction: Direction | null | undefined): string | null {
  const set = AFFIRMATIONS[facet]
  return set ? set[direction ?? 'mid'] : null
}
