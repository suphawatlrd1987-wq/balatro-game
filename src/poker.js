// Poker hand evaluator and scoring system for Balatro Web

export const HAND_TYPES = {
    HIGH_CARD: "High Card",
    PAIR: "Pair",
    TWO_PAIR: "Two Pair",
    THREE_OF_KIND: "Three of a Kind",
    STRAIGHT: "Straight",
    FLUSH: "Flush",
    FULL_HOUSE: "Full House",
    FOUR_OF_KIND: "Four of a Kind",
    FIVE_OF_KIND: "Five of a Kind",
    STRAIGHT_FLUSH: "Straight Flush"
};

export const BASE_STATS = {
    [HAND_TYPES.HIGH_CARD]: { chips: 5, mult: 1, upgrade: { chips: 10, mult: 1 } },
    [HAND_TYPES.PAIR]: { chips: 10, mult: 2, upgrade: { chips: 15, mult: 1 } },
    [HAND_TYPES.TWO_PAIR]: { chips: 20, mult: 2, upgrade: { chips: 20, mult: 1 } },
    [HAND_TYPES.THREE_OF_KIND]: { chips: 30, mult: 3, upgrade: { chips: 20, mult: 2 } },
    [HAND_TYPES.STRAIGHT]: { chips: 30, mult: 4, upgrade: { chips: 30, mult: 4 } },
    [HAND_TYPES.FLUSH]: { chips: 35, mult: 4, upgrade: { chips: 15, mult: 2 } },
    [HAND_TYPES.FULL_HOUSE]: { chips: 40, mult: 4, upgrade: { chips: 25, mult: 2 } },
    [HAND_TYPES.FOUR_OF_KIND]: { chips: 60, mult: 7, upgrade: { chips: 30, mult: 3 } },
    [HAND_TYPES.FIVE_OF_KIND]: { chips: 120, mult: 12, upgrade: { chips: 45, mult: 4 } },
    [HAND_TYPES.STRAIGHT_FLUSH]: { chips: 100, mult: 8, upgrade: { chips: 40, mult: 4 } }
};

export const RANK_VALUES = {
    '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
    'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

export const CARD_CHIPS = {
    '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
    'J': 10, 'Q': 10, 'K': 10, 'A': 11
};

// Evaluate the best poker hand from 1 to 5 cards.
// Returns { handName, scoringCards, baseChips, baseMult }
export function evaluateHand(cards) {
    if (!cards || cards.length === 0) {
        return { handName: HAND_TYPES.HIGH_CARD, scoringCards: [], baseChips: 0, baseMult: 0 };
    }

    // Sort by rank descending
    const sorted = [...cards].sort((a, b) => RANK_VALUES[b.rank] - RANK_VALUES[a.rank]);

    // Count rank and suit frequencies
    const rankCounts = {};
    const suitCounts = {};
    for (const card of cards) {
        // Debuffed cards don't count for suit in some cases, but for base evaluation they do.
        // If debuffed is true, they have no rank/suit enhancements, but still have rank and suit for scoring.
        rankCounts[card.rank] = (rankCounts[card.rank] || 0) + 1;
        suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
    }

    const rankList = Object.keys(rankCounts).sort((a, b) => RANK_VALUES[b] - RANK_VALUES[a]);
    const counts = Object.values(rankCounts).sort((a, b) => b - a);

    // Helpers to detect patterns
    const isFlush = Object.values(suitCounts).some(count => count >= 5) && cards.length >= 5;

    // Straight detection (requires 5 distinct ranks in consecutive order)
    let isStraight = false;
    let straightRanks = [];
    if (rankList.length >= 5) {
        // Check standard straights
        for (let i = 0; i <= rankList.length - 5; i++) {
            const slice = rankList.slice(i, i + 5);
            const vals = slice.map(r => RANK_VALUES[r]);
            if (vals[0] - vals[4] === 4) {
                isStraight = true;
                straightRanks = slice;
                break;
            }
        }
        // Check Ace-low straight: 5, 4, 3, 2, A
        if (!isStraight && rankCounts['A'] && rankCounts['2'] && rankCounts['3'] && rankCounts['4'] && rankCounts['5']) {
            isStraight = true;
            straightRanks = ['5', '4', '3', '2', 'A'];
        }
    }

    // 1. Five of a Kind
    if (counts[0] === 5) {
        const matchRank = Object.keys(rankCounts).find(r => rankCounts[r] === 5);
        return {
            handName: HAND_TYPES.FIVE_OF_KIND,
            scoringCards: cards.filter(c => c.rank === matchRank)
        };
    }

    // 2. Straight Flush
    if (isStraight && isFlush) {
        // Find the 5 cards that make the straight flush
        // If all 5 cards are same suit and are in the straight
        const flushSuit = Object.keys(suitCounts).find(s => suitCounts[s] >= 5);
        const flushCards = cards.filter(c => c.suit === flushSuit);
        const flushRankCounts = {};
        flushCards.forEach(c => flushRankCounts[c.rank] = true);
        const fRanks = Object.keys(flushRankCounts).sort((a, b) => RANK_VALUES[b] - RANK_VALUES[a]);

        let sfRanks = [];
        let isSF = false;
        if (fRanks.length >= 5) {
            for (let i = 0; i <= fRanks.length - 5; i++) {
                const slice = fRanks.slice(i, i + 5);
                if (RANK_VALUES[slice[0]] - RANK_VALUES[slice[4]] === 4) {
                    isSF = true;
                    sfRanks = slice;
                    break;
                }
            }
            if (!isSF && flushRankCounts['A'] && flushRankCounts['2'] && flushRankCounts['3'] && flushRankCounts['4'] && flushRankCounts['5']) {
                isSF = true;
                sfRanks = ['5', '4', '3', '2', 'A'];
            }
        }

        if (isSF) {
            return {
                handName: HAND_TYPES.STRAIGHT_FLUSH,
                scoringCards: cards.filter(c => c.suit === flushSuit && sfRanks.includes(c.rank))
            };
        }
    }

    // 3. Four of a Kind
    if (counts[0] === 4) {
        const matchRank = Object.keys(rankCounts).find(r => rankCounts[r] === 4);
        return {
            handName: HAND_TYPES.FOUR_OF_KIND,
            scoringCards: cards.filter(c => c.rank === matchRank)
        };
    }

    // 4. Full House
    if (counts[0] === 3 && counts[1] === 2) {
        const threeRank = Object.keys(rankCounts).find(r => rankCounts[r] === 3);
        const twoRank = Object.keys(rankCounts).find(r => rankCounts[r] === 2);
        return {
            handName: HAND_TYPES.FULL_HOUSE,
            scoringCards: cards.filter(c => c.rank === threeRank || c.rank === twoRank)
        };
    }

    // 5. Flush
    if (isFlush) {
        const flushSuit = Object.keys(suitCounts).find(s => suitCounts[s] >= 5);
        // Take the highest 5 cards of that suit
        const flushCards = cards.filter(c => c.suit === flushSuit)
                               .sort((a, b) => RANK_VALUES[b.rank] - RANK_VALUES[a.rank]);
        return {
            handName: HAND_TYPES.FLUSH,
            scoringCards: flushCards.slice(0, 5)
        };
    }

    // 6. Straight
    if (isStraight) {
        // Take one card for each rank in the straight
        const scoring = [];
        straightRanks.forEach(rank => {
            const match = cards.find(c => c.rank === rank);
            if (match) scoring.push(match);
        });
        return {
            handName: HAND_TYPES.STRAIGHT,
            scoringCards: scoring
        };
    }

    // 7. Three of a Kind
    if (counts[0] === 3) {
        const matchRank = Object.keys(rankCounts).find(r => rankCounts[r] === 3);
        return {
            handName: HAND_TYPES.THREE_OF_KIND,
            scoringCards: cards.filter(c => c.rank === matchRank)
        };
    }

    // 8. Two Pair
    if (counts[0] === 2 && counts[1] === 2) {
        const pairRanks = Object.keys(rankCounts).filter(r => rankCounts[r] === 2);
        return {
            handName: HAND_TYPES.TWO_PAIR,
            scoringCards: cards.filter(c => pairRanks.includes(c.rank))
        };
    }

    // 9. Pair
    if (counts[0] === 2) {
        const pairRank = Object.keys(rankCounts).find(r => rankCounts[r] === 2);
        return {
            handName: HAND_TYPES.PAIR,
            scoringCards: cards.filter(c => c.rank === pairRank)
        };
    }

    // 10. High Card
    // Just the highest value card
    return {
        handName: HAND_TYPES.HIGH_CARD,
        scoringCards: [sorted[0]]
    };
}
