import type { GameState } from "../game/GameState";
import type { SeededRandom } from "../game/SeededRandom";
import { CARD_CHOICE_COUNT, CARD_UPGRADE_INCREMENT, PART_CARDS, type PartCardData } from "./parts";

export class CardSystem {
  private readonly random: SeededRandom;

  public constructor(random: SeededRandom) {
    this.random = random;
  }

  public drawChoices(): PartCardData[] {
    const pool = [...PART_CARDS];
    const choices: PartCardData[] = [];

    while (choices.length < CARD_CHOICE_COUNT && pool.length > 0) {
      const index = this.random.nextInt(pool.length);
      const card = pool.splice(index, 1)[0];
      choices.push(card);
    }

    return choices;
  }

  public selectCard(gameState: GameState, card: PartCardData): void {
    gameState.addOrUpgradePart(card.id, CARD_UPGRADE_INCREMENT);
  }
}
