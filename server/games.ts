import crypto from 'node:crypto';
import type {
  BaccaratDealResult,
  BlackjackSession,
  DiceRollResult,
  PlayingCard,
  RouletteSpinResult,
} from '../src/types/casino.ts';
import { casinoStore } from './store.ts';

const SUITS: PlayingCard['suit'][] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function drawCard(): PlayingCard {
  const suit = SUITS[crypto.randomInt(0, SUITS.length)];
  const rank = RANKS[crypto.randomInt(0, RANKS.length)];
  let value = Number(rank);
  if (rank === 'A') value = 11;
  else if (['10', 'J', 'Q', 'K'].includes(rank)) value = 10;
  return { suit, rank, value };
}

function scoreBlackjackHand(hand: PlayingCard[]): number {
  let total = 0;
  let aces = 0;
  for (const card of hand) {
    if (card.rank === 'A') {
      aces += 1;
      total += 11;
    } else {
      total += card.value;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

interface InternalBlackjackGame {
  id: string;
  playerId: string;
  tableId: string;
  tableName: string;
  bet: number;
  playerHand: PlayingCard[];
  dealerHand: PlayingCard[];
  finished: boolean;
}

const activeBlackjackGames = new Map<string, InternalBlackjackGame>();

export function startBlackjack(playerId: string, tableId: string, bet: number): BlackjackSession {
  const table = casinoStore.getTableById(tableId);
  const tableName = table ? table.name : 'Obsidian Blackjack Salon';
  if (table && (bet < table.minBet || bet > table.maxBet)) {
    throw new Error(`Bet must be between ${table.minBet} and ${table.maxBet} chips.`);
  }

  const afterDeduct = casinoStore.deductWager(playerId, bet);
  const playerHand = [drawCard(), drawCard()];
  const dealerHand = [drawCard(), drawCard()];

  const playerTotal = scoreBlackjackHand(playerHand);
  const dealerTotal = scoreBlackjackHand(dealerHand);
  const sessionId = `bj_${crypto.randomUUID().slice(0, 10)}`;

  if (playerTotal === 21 || dealerTotal === 21) {
    let status: BlackjackSession['status'] = 'lost';
    let payout = 0;
    let outcome: 'win' | 'loss' | 'push' = 'loss';
    let message = 'Dealer holds natural 21.';

    if (playerTotal === 21 && dealerTotal === 21) {
      status = 'push';
      payout = bet;
      outcome = 'push';
      message = 'Dual natural 21 — Wager returned.';
    } else if (playerTotal === 21) {
      status = 'blackjack';
      payout = Math.floor(bet * 2.5);
      outcome = 'win';
      message = 'Natural Blackjack — 3:2 payout awarded.';
    }

    const updated = casinoStore.settleGamePayout(playerId, 'blackjack', tableName, bet, payout, outcome, message);
    return {
      sessionId,
      tableId,
      bet,
      playerHand,
      dealerHand,
      playerTotal,
      dealerTotal,
      status,
      payout,
      message,
      chips: updated.chips,
    };
  }

  activeBlackjackGames.set(sessionId, {
    id: sessionId,
    playerId,
    tableId,
    tableName,
    bet,
    playerHand,
    dealerHand,
    finished: false,
  });

  return {
    sessionId,
    tableId,
    bet,
    playerHand,
    dealerHand: [dealerHand[0], { ...dealerHand[1], hidden: true }],
    playerTotal,
    dealerTotal: scoreBlackjackHand([dealerHand[0]]),
    status: 'playing',
    payout: 0,
    message: 'Your move — Hit, Stand, or Double Down.',
    chips: afterDeduct.chips,
  };
}

export function actBlackjack(
  playerId: string,
  sessionId: string,
  action: 'hit' | 'stand' | 'double',
): BlackjackSession {
  const game = activeBlackjackGames.get(sessionId);
  if (!game || game.playerId !== playerId || game.finished) {
    throw new Error('Blackjack hand is no longer active.');
  }

  if (action === 'double') {
    if (game.playerHand.length !== 2) {
      throw new Error('Double Down is only available on your opening two cards.');
    }
    casinoStore.deductWager(playerId, game.bet);
    game.bet *= 2;
    game.playerHand.push(drawCard());
  } else if (action === 'hit') {
    game.playerHand.push(drawCard());
  }

  const playerTotal = scoreBlackjackHand(game.playerHand);

  if (playerTotal > 21) {
    game.finished = true;
    activeBlackjackGames.delete(sessionId);
    const dealerTotal = scoreBlackjackHand(game.dealerHand);
    const message = `Player busted at ${playerTotal}.`;
    const updated = casinoStore.settleGamePayout(
      playerId,
      'blackjack',
      game.tableName,
      game.bet,
      0,
      'loss',
      message,
    );
    return {
      sessionId,
      tableId: game.tableId,
      bet: game.bet,
      playerHand: game.playerHand,
      dealerHand: game.dealerHand,
      playerTotal,
      dealerTotal,
      status: 'lost',
      payout: 0,
      message,
      chips: updated.chips,
    };
  }

  if (action === 'hit' && playerTotal < 21) {
    const player = casinoStore.findPlayerById(playerId);
    return {
      sessionId,
      tableId: game.tableId,
      bet: game.bet,
      playerHand: game.playerHand,
      dealerHand: [game.dealerHand[0], { ...game.dealerHand[1], hidden: true }],
      playerTotal,
      dealerTotal: scoreBlackjackHand([game.dealerHand[0]]),
      status: 'playing',
      payout: 0,
      message: `Standing at ${playerTotal} — Hit or Stand.`,
      chips: player ? player.chips : 0,
    };
  }

  // Stand, Double, or reached 21 -> dealer draws to 17
  while (scoreBlackjackHand(game.dealerHand) < 17) {
    game.dealerHand.push(drawCard());
  }

  const dealerTotal = scoreBlackjackHand(game.dealerHand);
  game.finished = true;
  activeBlackjackGames.delete(sessionId);

  let status: BlackjackSession['status'] = 'lost';
  let payout = 0;
  let outcome: 'win' | 'loss' | 'push' = 'loss';
  let message = `Dealer ${dealerTotal} beats Player ${playerTotal}.`;

  if (dealerTotal > 21) {
    status = 'won';
    payout = game.bet * 2;
    outcome = 'win';
    message = `Dealer busted at ${dealerTotal} — You win ${game.bet} net chips.`;
  } else if (playerTotal > dealerTotal) {
    status = 'won';
    payout = game.bet * 2;
    outcome = 'win';
    message = `Player ${playerTotal} beats Dealer ${dealerTotal}.`;
  } else if (playerTotal === dealerTotal) {
    status = 'push';
    payout = game.bet;
    outcome = 'push';
    message = `Push at ${playerTotal} — Wager returned.`;
  }

  const updated = casinoStore.settleGamePayout(
    playerId,
    'blackjack',
    game.tableName,
    game.bet,
    payout,
    outcome,
    message,
  );

  return {
    sessionId,
    tableId: game.tableId,
    bet: game.bet,
    playerHand: game.playerHand,
    dealerHand: game.dealerHand,
    playerTotal,
    dealerTotal,
    status,
    payout,
    message,
    chips: updated.chips,
  };
}

const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export function spinRoulette(
  playerId: string,
  betType: string,
  betAmount: number,
  betTarget?: number,
): RouletteSpinResult {
  casinoStore.deductWager(playerId, betAmount);

  const landed = crypto.randomInt(0, 37);
  const color: 'red' | 'black' | 'green' = landed === 0 ? 'green' : RED_NUMBERS.has(landed) ? 'red' : 'black';

  let won = false;
  let multiplier = 0;

  switch (betType) {
    case 'red':
      won = color === 'red';
      multiplier = 2;
      break;
    case 'black':
      won = color === 'black';
      multiplier = 2;
      break;
    case 'even':
      won = landed !== 0 && landed % 2 === 0;
      multiplier = 2;
      break;
    case 'odd':
      won = landed !== 0 && landed % 2 === 1;
      multiplier = 2;
      break;
    case 'low':
      won = landed >= 1 && landed <= 18;
      multiplier = 2;
      break;
    case 'high':
      won = landed >= 19 && landed <= 36;
      multiplier = 2;
      break;
    case 'dozen1':
      won = landed >= 1 && landed <= 12;
      multiplier = 3;
      break;
    case 'dozen2':
      won = landed >= 13 && landed <= 24;
      multiplier = 3;
      break;
    case 'dozen3':
      won = landed >= 25 && landed <= 36;
      multiplier = 3;
      break;
    case 'straight':
      if (typeof betTarget !== 'number' || betTarget < 0 || betTarget > 36) {
        throw new Error('Select a pocket number between 0 and 36.');
      }
      won = landed === betTarget;
      multiplier = 36;
      break;
    default:
      throw new Error('Unsupported roulette wager type.');
  }

  const payout = won ? betAmount * multiplier : 0;
  const netDelta = payout - betAmount;
  const label = betType === 'straight' ? `Straight #${betTarget}` : betType.toUpperCase();
  const message = won
    ? `Ball settled on ${color.toUpperCase()} ${landed} — ${label} paid ${payout.toLocaleString()} chips.`
    : `Ball settled on ${color.toUpperCase()} ${landed} — ${label} missed.`;

  const updated = casinoStore.settleGamePayout(
    playerId,
    'roulette',
    'Liquid Chrome Roulette',
    betAmount,
    payout,
    won ? 'win' : 'loss',
    message,
  );

  return {
    number: landed,
    color,
    betType,
    betTarget,
    betAmount,
    won,
    payout,
    netDelta,
    chips: updated.chips,
    message,
  };
}

function baccaratCardValue(card: PlayingCard): number {
  if (card.rank === 'A') return 1;
  if (['10', 'J', 'Q', 'K'].includes(card.rank)) return 0;
  return Number(card.rank);
}

function baccaratHandScore(hand: PlayingCard[]): number {
  return hand.reduce((sum, c) => sum + baccaratCardValue(c), 0) % 10;
}

export function dealBaccarat(
  playerId: string,
  betSide: 'player' | 'banker' | 'tie',
  betAmount: number,
): BaccaratDealResult {
  casinoStore.deductWager(playerId, betAmount);

  const playerHand = [drawCard(), drawCard()];
  const bankerHand = [drawCard(), drawCard()];

  let playerScore = baccaratHandScore(playerHand);
  let bankerScore = baccaratHandScore(bankerHand);

  const natural = playerScore >= 8 || bankerScore >= 8;

  if (!natural) {
    let playerThirdVal: number | null = null;
    if (playerScore <= 5) {
      const third = drawCard();
      playerHand.push(third);
      playerThirdVal = baccaratCardValue(third);
      playerScore = baccaratHandScore(playerHand);
    }

    if (playerThirdVal === null) {
      if (bankerScore <= 5) {
        bankerHand.push(drawCard());
        bankerScore = baccaratHandScore(bankerHand);
      }
    } else {
      const bankerDraws =
        bankerScore <= 2 ||
        (bankerScore === 3 && playerThirdVal !== 8) ||
        (bankerScore === 4 && playerThirdVal >= 2 && playerThirdVal <= 7) ||
        (bankerScore === 5 && playerThirdVal >= 4 && playerThirdVal <= 7) ||
        (bankerScore === 6 && (playerThirdVal === 6 || playerThirdVal === 7));
      if (bankerDraws) {
        bankerHand.push(drawCard());
        bankerScore = baccaratHandScore(bankerHand);
      }
    }
  }

  let winner: 'player' | 'banker' | 'tie' = 'tie';
  if (playerScore > bankerScore) winner = 'player';
  else if (bankerScore > playerScore) winner = 'banker';

  let payout = 0;
  let outcome: 'win' | 'loss' | 'push' = 'loss';
  let won = false;

  if (betSide === winner) {
    won = true;
    outcome = 'win';
    if (winner === 'player') payout = betAmount * 2;
    else if (winner === 'banker') payout = Math.floor(betAmount * 1.95);
    else payout = betAmount * 9; // 8:1 tie payout + stake
  } else if (winner === 'tie' && betSide !== 'tie') {
    // Standard Baccarat push on tie
    payout = betAmount;
    outcome = 'push';
  }

  const netDelta = payout - betAmount;
  const message =
    outcome === 'push'
      ? `Tie at ${playerScore} — ${betSide.toUpperCase()} stake returned.`
      : won
        ? `${winner.toUpperCase()} won ${playerScore}–${bankerScore} — Paid ${payout.toLocaleString()} chips.`
        : `${winner.toUpperCase()} won (${playerScore} vs ${bankerScore}) against your ${betSide.toUpperCase()} call.`;

  const updated = casinoStore.settleGamePayout(
    playerId,
    'baccarat',
    'Champagne Punto Banco',
    betAmount,
    payout,
    outcome,
    message,
  );

  return {
    betSide,
    betAmount,
    playerHand,
    bankerHand,
    playerScore,
    bankerScore,
    winner,
    won,
    payout,
    netDelta,
    chips: updated.chips,
    message,
  };
}

export function rollDiceVault(
  playerId: string,
  prediction: 'under7' | 'over7' | 'lucky7' | 'doubles',
  betAmount: number,
): DiceRollResult {
  casinoStore.deductWager(playerId, betAmount);

  const dieOne = crypto.randomInt(1, 7);
  const dieTwo = crypto.randomInt(1, 7);
  const total = dieOne + dieTwo;

  let won = false;
  let multiplier = 0;

  switch (prediction) {
    case 'under7':
      won = total < 7;
      multiplier = 2;
      break;
    case 'over7':
      won = total > 7;
      multiplier = 2;
      break;
    case 'lucky7':
      won = total === 7;
      multiplier = 5;
      break;
    case 'doubles':
      won = dieOne === dieTwo;
      multiplier = 5.5;
      break;
  }

  const payout = won ? Math.floor(betAmount * multiplier) : 0;
  const netDelta = payout - betAmount;
  const message = won
    ? `Rolled ${dieOne} + ${dieTwo} = ${total} — ${prediction.toUpperCase()} cleared ${payout.toLocaleString()} chips.`
    : `Rolled ${dieOne} + ${dieTwo} = ${total} — Missed ${prediction.toUpperCase()}.`;

  const updated = casinoStore.settleGamePayout(
    playerId,
    'dice',
    'Smoked Glass Dice Vault',
    betAmount,
    payout,
    won ? 'win' : 'loss',
    message,
  );

  return {
    dieOne,
    dieTwo,
    total,
    prediction,
    betAmount,
    won,
    multiplier,
    payout,
    netDelta,
    chips: updated.chips,
    message,
  };
}
