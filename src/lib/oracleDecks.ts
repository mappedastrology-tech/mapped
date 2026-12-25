/**
 * Oracle Deck Registry — central access point for all oracle decks.
 *
 * Import this instead of individual deck files when you need
 * to list available decks or select by ID.
 */

import { STITCHED_ANIMAL_ORACLE, type OracleDeckInfo, type OracleCard } from "./stitchedAnimalOracle";
import { BIRD_ORACLE, type BirdOracleCard } from "./birdOracle";
import { ORDINARY_DOGS_ORACLE } from "./ordinaryDogsOracle";
import { CITY_ORACLE } from "./cityOracle";
import { AESTHETICS_ORACLE } from "./aestheticsOracle";

export type { OracleDeckInfo, OracleCard, BirdOracleCard };

/** All available oracle decks in display order */
export const ORACLE_DECKS: OracleDeckInfo[] = [
  STITCHED_ANIMAL_ORACLE,
  // Bird oracle has extra fields (suit, keywords). Its reversed meanings are
  // carried through: the deck promises "both upright and reversed meanings",
  // and dropping `reversed` here meant oracle draws could never reverse.
  {
    id: BIRD_ORACLE.id,
    name: BIRD_ORACLE.name,
    description: BIRD_ORACLE.description,
    cardCount: BIRD_ORACLE.cardCount,
    coverImage: BIRD_ORACLE.coverImage,
    backImage: BIRD_ORACLE.backImage,
    hasReversals: true,
    cards: BIRD_ORACLE.cards.map(c => ({
      id: c.id,
      number: c.number,
      animal: c.animal,
      keyword: c.keyword,
      message: c.message,
      onCard: c.onCard,
      meaning: c.meaning,
      reversed: c.reversed,
      question: c.question,
      suit: c.suit,
      image: c.image,
      media: c.media,
    })),
  },
  // Fifty Ordinary Dogs: the shadow and suit get their own fields, so the card
  // screen can show the shadow as its own section rather than tacked onto the
  // meaning.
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
      message: c.message,
      onCard: c.onCard,
      meaning: c.meaning,
      shadow: c.shadow,
      question: c.question,
      suit: c.suit,
      image: c.image,
      media: c.media,
    })),
  },
  CITY_ORACLE,
  AESTHETICS_ORACLE,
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

/** Whether a deck (tarot or oracle, by id) can be read reversed. */
export function deckHasReversals(deckId: string): boolean {
  const oracle = getOracleDeck(deckId);
  if (!oracle) return true; // classic tarot
  return !!oracle.hasReversals && oracle.cards.every((c) => !!c.reversed);
}

/** Default deck ID */
export const DEFAULT_ORACLE_DECK = "stitched-animal";

/** localStorage key for user's preferred oracle deck */
export const ORACLE_DECK_KEY = "mapped:oracle-deck";
