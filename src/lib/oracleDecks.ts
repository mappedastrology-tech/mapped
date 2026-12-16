/**
 * Oracle Deck Registry — central access point for all oracle decks.
 *
 * Import this instead of individual deck files when you need
 * to list available decks or select by ID.
 */

import { STITCHED_ANIMAL_ORACLE, type OracleDeckInfo, type OracleCard } from "./stitchedAnimalOracle";
import { BIRD_ORACLE, type BirdOracleCard } from "./birdOracle";
import { ORDINARY_DOGS_ORACLE } from "./ordinaryDogsOracle";

export type { OracleDeckInfo, OracleCard, BirdOracleCard };

/** All available oracle decks in display order */
export const ORACLE_DECKS: OracleDeckInfo[] = [
  STITCHED_ANIMAL_ORACLE,
  // Bird oracle has extra fields (reversed, suit) but base shape is compatible
  {
    id: BIRD_ORACLE.id,
    name: BIRD_ORACLE.name,
    description: BIRD_ORACLE.description,
    cardCount: BIRD_ORACLE.cardCount,
    coverImage: BIRD_ORACLE.coverImage,
    backImage: BIRD_ORACLE.backImage,
    cards: BIRD_ORACLE.cards.map(c => ({
      id: c.id,
      number: c.number,
      animal: c.animal,
      keyword: c.keyword,
      meaning: c.meaning,
      image: c.image,
      media: c.media,
    })),
  },
  // Fifty Ordinary Dogs: the shadow reading follows the upright one, since
  // the deck's base card shape has a single meaning field.
  {
    id: ORDINARY_DOGS_ORACLE.id,
    name: ORDINARY_DOGS_ORACLE.name,
    description: ORDINARY_DOGS_ORACLE.description,
    cardCount: ORDINARY_DOGS_ORACLE.cardCount,
    coverImage: ORDINARY_DOGS_ORACLE.coverImage,
    backImage: ORDINARY_DOGS_ORACLE.backImage,
    cards: ORDINARY_DOGS_ORACLE.cards.map(c => ({
      id: c.id,
      number: c.number,
      animal: c.animal,
      keyword: c.keyword,
      meaning: `${c.meaning} Shadow: ${c.shadow}`,
      image: c.image,
    })),
  },
];

/** Get a deck by ID */
export function getOracleDeck(id: string): OracleDeckInfo | undefined {
  return ORACLE_DECKS.find(d => d.id === id);
}

/** Get a random card from a specific deck, deterministic by seed */
export function getDailyOracleCard(deckId: string, seed: number): OracleCard | null {
  const deck = getOracleDeck(deckId);
  if (!deck) return null;
  const idx = ((seed * 7 + 13) % deck.cards.length + deck.cards.length) % deck.cards.length;
  return deck.cards[idx];
}

/** Default deck ID */
export const DEFAULT_ORACLE_DECK = "stitched-animal";

/** localStorage key for user's preferred oracle deck */
export const ORACLE_DECK_KEY = "mapped:oracle-deck";
