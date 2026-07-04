export type Gender = "male" | "female";

export type Theme = {
  id: string;
  title: string;
  /** Poster image shown on the selection card (in /public). */
  poster: string;
  /** Tailwind gradient classes used as a placeholder while the poster loads. */
  gradient: string;
  /** Accent color used for the show label in the create flow. */
  accent: string;
  /** Curated generation prompt per gender. */
  prompt: Record<Gender, string>;
};

/**
 * Every prompt is combined at request time with a shared identity-preservation
 * instruction in lib/prompts.ts. Keep these focused on wardrobe / setting / mood.
 */
export const THEMES: Theme[] = [
  {
    id: "squid-game",
    title: "Squid Game",
    poster: "/posters/squid-game.jpg",
    gradient: "from-[#0f766e] via-[#065f56] to-[#022c26]",
    accent: "#25c2a0",
    prompt: {
      male: "Dress the person as a Squid Game contestant: the iconic teal-green tracksuit with a white numbered jacket, a printed player number, standing in a stark pastel-colored dormitory or geometric staircase set with dramatic cinematic lighting. Serious, tense expression fitting the survival-game mood.",
      female:
        "Dress the person as a Squid Game contestant: the iconic teal-green tracksuit with a white numbered jacket, a printed player number, standing in a stark pastel-colored dormitory or geometric staircase set with dramatic cinematic lighting. Serious, tense expression fitting the survival-game mood.",
    },
  },
  {
    id: "money-heist",
    title: "Money Heist",
    poster: "/posters/money-heist.jpg",
    gradient: "from-[#dc2626] via-[#991b1b] to-[#450a0a]",
    accent: "#ef4444",
    prompt: {
      male: "Style the person as a member of the Money Heist (La Casa de Papel) crew: the iconic red jumpsuit, a Salvador Dalí mask pushed up or held in hand so the face stays fully visible, dramatic warm heist-thriller lighting inside a bank vault or Royal Mint setting. Bold, defiant expression.",
      female:
        "Style the person as a member of the Money Heist (La Casa de Papel) crew: the iconic red jumpsuit, a Salvador Dalí mask pushed up or held in hand so the face stays fully visible, dramatic warm heist-thriller lighting inside a bank vault or Royal Mint setting. Bold, defiant expression.",
    },
  },
  {
    id: "bridgerton",
    title: "Bridgerton",
    poster: "/posters/bridgerton.jpg",
    gradient: "from-[#c084fc] via-[#7e22ce] to-[#3b0764]",
    accent: "#d8b4fe",
    prompt: {
      male: "Reimagine the person as a Regency-era Bridgerton gentleman: an elegant embroidered tailcoat with a high collar and cravat, refined pastel palette, set in an opulent ballroom or a sunlit English garden with soft romantic lighting. Poised, aristocratic expression.",
      female:
        "Reimagine the person as a Regency-era Bridgerton lady of the ton: an elegant empire-waist gown with delicate embroidery and jewelry, an ornate updo, set in an opulent ballroom or a sunlit English garden with soft romantic lighting. Poised, graceful expression.",
    },
  },
];

export function getTheme(id: string): Theme | undefined {
  return THEMES.find((t) => t.id === id);
}
