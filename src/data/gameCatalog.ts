import type { GameSlug } from '../types/casino.ts';

export interface GameCatalogItem {
  slug: GameSlug;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  rulesSummary: string;
  payoutHighlight: string;
}

export const HERO_LIQUID_CHROME_IMAGE = '/src/assets/images/hero_liquid_chrome_1796367666162.jpg';

export const GAME_CATALOG: GameCatalogItem[] = [
  {
    slug: 'blackjack',
    title: 'Obsidian Blackjack',
    subtitle: 'Six-Deck Salon',
    description: 'Beat the croupier to 21 without busting. Natural blackjacks pay 3:2 with Double Down on opening pairs.',
    image: '/src/assets/images/game_blackjack_table_1796367668834.jpg',
    rulesSummary: 'Dealer stands on all 17s. Face cards count 10, Aces count 1 or 11. Double Down doubles your stake for one final draw.',
    payoutHighlight: '3:2 Blackjack · 1:1 Win',
  },
  {
    slug: 'roulette',
    title: 'Liquid Chrome Roulette',
    subtitle: 'Single-Zero European',
    description: 'Precision 37-pocket wheel with red/black, dozens, high/low, and straight-up single pocket stakes.',
    image: '/src/assets/images/game_roulette_wheel_1796367667973.jpg',
    rulesSummary: 'Pick Red/Black, Even/Odd, High/Low (1:1), Dozens (2:1), or any Straight pocket 0–36 (35:1) before spinning.',
    payoutHighlight: 'Up to 35:1 Straight',
  },
  {
    slug: 'baccarat',
    title: 'Champagne Punto Banco',
    subtitle: 'High-Salon Cards',
    description: 'Wager on Player, Banker, or Tie under authentic third-card drawing rules with rapid studio pacing.',
    image: '/src/assets/images/game_baccarat_lounge_1796367667385.jpg',
    rulesSummary: 'Closest total to 9 wins (tens and face cards count 0). Ties return Player/Banker stakes automatically.',
    payoutHighlight: '8:1 Tie · 1:1 Player',
  },
  {
    slug: 'dice',
    title: 'Smoked Glass Dice Vault',
    subtitle: 'Twin Die Forecast',
    description: 'Predict Under 7, Over 7, Exact Lucky 7, or Matched Doubles on twin precision-machined glass dice.',
    image: '/src/assets/images/game_dice_vault_1796367668234.jpg',
    rulesSummary: 'Two fair 6-sided dice are cast per round. Lucky 7 pays 4:1 net; Matched Doubles pay 4.5:1 net.',
    payoutHighlight: 'Up to 5.5× Return',
  },
];
