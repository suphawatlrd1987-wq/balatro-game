// Jokers Database and Trigger System for Balatro Web

export const JOKERS_LIST = [
    {
        id: "j_joker",
        name: "Joker",
        cost: 4,
        description: "+4 Mult.",
        rarity: "Common",
        onEvaluateHand: (joker, handEval, state) => {
            return { mult: 4 };
        }
    },
    {
        id: "j_gros_michel",
        name: "Gros Michel",
        cost: 5,
        description: "+15 Mult. 1 in 6 chance to perish each round.",
        rarity: "Common",
        onEvaluateHand: (joker, handEval, state) => {
            return { mult: 15 };
        },
        onEndRound: (joker, state) => {
            if (Math.random() < 1/6) {
                state.jokers = state.jokers.filter(j => j.instanceId !== joker.instanceId);
                return { message: "Gros Michel Perished!", destroyed: true };
            }
            return null;
        }
    },
    {
        id: "j_ice_cream",
        name: "Ice Cream",
        cost: 6,
        description: "+80 Chips. Loses 5 Chips for each hand played.",
        rarity: "Common",
        customState: { chips: 80 },
        getDescription: (joker) => `+${joker.customState?.chips || 80} Chips. Loses 5 Chips for each hand played.`,
        onEvaluateHand: (joker, handEval, state) => {
            const currentChips = joker.customState?.chips ?? 80;
            return { chips: currentChips };
        },
        onHandPlayed: (joker, state) => {
            if (!joker.customState) joker.customState = { chips: 80 };
            joker.customState.chips = Math.max(0, joker.customState.chips - 5);
            if (joker.customState.chips === 0) {
                // optional: destroy or keep at 0
            }
        }
    },
    {
        id: "j_sly",
        name: "Sly Joker",
        cost: 5,
        description: "+50 Chips if played hand contains a Pair.",
        rarity: "Common",
        onEvaluateHand: (joker, handEval, state) => {
            if (handEval.handName === "Pair" || handEval.handName === "Two Pair" || handEval.handName === "Full House" || handEval.handName === "Three of a Kind" || handEval.handName === "Four of a Kind" || handEval.handName === "Five of a Kind") {
                return { chips: 50 };
            }
            return null;
        }
    },
    {
        id: "j_even_steven",
        name: "Even Steven",
        cost: 4,
        description: "Even rank cards (2, 4, 6, 8, 10) give +4 Mult when scored.",
        rarity: "Common",
        onPlayCard: (joker, card, handEval, state) => {
            const val = card.rank;
            if (['2', '4', '6', '8', '10'].includes(val) && !card.debuffed) {
                return { mult: 4 };
            }
            return null;
        }
    },
    {
        id: "j_odd_todd",
        name: "Odd Todd",
        cost: 4,
        description: "Odd rank cards (3, 5, 7, 9, A) give +30 Chips when scored.",
        rarity: "Common",
        onPlayCard: (joker, card, handEval, state) => {
            const val = card.rank;
            if (['3', '5', '7', '9', 'A'].includes(val) && !card.debuffed) {
                return { chips: 30 };
            }
            return null;
        }
    },
    {
        id: "j_fibonacci",
        name: "Fibonacci",
        cost: 7,
        description: "Aces, 2s, 3s, 5s, and 8s give +8 Mult when scored.",
        rarity: "Uncommon",
        onPlayCard: (joker, card, handEval, state) => {
            const val = card.rank;
            if (['A', '2', '3', '5', '8'].includes(val) && !card.debuffed) {
                return { mult: 8 };
            }
            return null;
        }
    },
    {
        id: "j_green",
        name: "Green Joker",
        cost: 5,
        description: "+1 Mult per hand played, -1 Mult per discard.",
        rarity: "Common",
        customState: { mult: 0 },
        getDescription: (joker) => `+1 Mult per hand played, -1 Mult per discard (Currently +${joker.customState?.mult || 0} Mult).`,
        onEvaluateHand: (joker, handEval, state) => {
            return { mult: joker.customState?.mult || 0 };
        },
        onHandPlayed: (joker, state) => {
            if (!joker.customState) joker.customState = { mult: 0 };
            joker.customState.mult += 1;
        },
        onDiscard: (joker, state) => {
            if (!joker.customState) joker.customState = { mult: 0 };
            joker.customState.mult = Math.max(0, joker.customState.mult - 1);
        }
    },
    {
        id: "j_blue",
        name: "Blue Joker",
        cost: 5,
        description: "+2 Chips for each card remaining in deck.",
        rarity: "Common",
        getDescription: (joker, state) => {
            const count = state ? state.deck.length : 0;
            return `+2 Chips for each card remaining in deck (Currently +${count * 2} Chips).`;
        },
        onEvaluateHand: (joker, handEval, state) => {
            const count = state.deck.length;
            return { chips: count * 2 };
        }
    },
    {
        id: "j_abstract",
        name: "Abstract Joker",
        cost: 6,
        description: "+3 Mult for each Joker owned.",
        rarity: "Common",
        getDescription: (joker, state) => {
            const count = state ? state.jokers.length : 0;
            return `+3 Mult for each Joker owned (Currently +${count * 3} Mult).`;
        },
        onEvaluateHand: (joker, handEval, state) => {
            const count = state.jokers.length;
            return { mult: count * 3 };
        }
    },
    {
        id: "j_lusty",
        name: "Lusty Joker",
        cost: 5,
        description: "Hearts give +4 Mult when scored.",
        rarity: "Common",
        onPlayCard: (joker, card, handEval, state) => {
            if (card.suit === "Hearts" && !card.debuffed) {
                return { mult: 4 };
            }
            return null;
        }
    },
    {
        id: "j_wrathful",
        name: "Wrathful Joker",
        cost: 5,
        description: "Spades give +4 Mult when scored.",
        rarity: "Common",
        onPlayCard: (joker, card, handEval, state) => {
            if (card.suit === "Spades" && !card.debuffed) {
                return { mult: 4 };
            }
            return null;
        }
    },
    {
        id: "j_jolly",
        name: "Jolly Joker",
        cost: 4,
        description: "+8 Mult if played hand contains a Pair.",
        rarity: "Common",
        onEvaluateHand: (joker, handEval, state) => {
            if (handEval.handName === "Pair" || handEval.handName === "Two Pair" || handEval.handName === "Full House" || handEval.handName === "Three of a Kind" || handEval.handName === "Four of a Kind" || handEval.handName === "Five of a Kind") {
                return { mult: 8 };
            }
            return null;
        }
    },
    {
        id: "j_clever",
        name: "Clever Joker",
        cost: 5,
        description: "+80 Chips if played hand contains a Two Pair.",
        rarity: "Common",
        onEvaluateHand: (joker, handEval, state) => {
            if (handEval.handName === "Two Pair" || handEval.handName === "Full House" || handEval.handName === "Four of a Kind" || handEval.handName === "Five of a Kind") {
                return { chips: 80 };
            }
            return null;
        }
    },
    {
        id: "j_half",
        name: "Half Joker",
        cost: 5,
        description: "+20 Mult if played hand contains 3 or fewer cards.",
        rarity: "Common",
        onEvaluateHand: (joker, handEval, state) => {
            if (state.playedCards && state.playedCards.length <= 3) {
                return { mult: 20 };
            }
            return null;
        }
    },
    {
        id: "j_baron",
        name: "Baron",
        cost: 8,
        description: "Each King held in hand gives x1.5 Mult.",
        rarity: "Rare",
        onEvaluateHand: (joker, handEval, state) => {
            // Count Kings remaining in hand (not played)
            // state.hand contains all cards in hand. Cards that are played are in state.playedCards
            const playedIds = state.playedCards.map(c => c.id);
            const inHandKings = state.hand.filter(c => c.rank === 'K' && !playedIds.includes(c.id) && !c.debuffed);
            
            let xmult = 1.0;
            for (let i = 0; i < inHandKings.length; i++) {
                xmult *= 1.5;
            }
            if (xmult > 1.0) {
                return { xMult: xmult };
            }
            return null;
        }
    },
    {
        id: "j_golden",
        name: "Golden Joker",
        cost: 6,
        description: "Earn $3 at end of round.",
        rarity: "Common",
        onEndRound: (joker, state) => {
            state.money += 3;
            return { message: "+$3 from Golden Joker!" };
        }
    },
    {
        id: "j_spare_trousers",
        name: "Spare Trousers",
        cost: 6,
        description: "Gains +2 Mult if played hand contains a Two Pair.",
        rarity: "Uncommon",
        customState: { mult: 0 },
        getDescription: (joker) => `Gains +2 Mult if played hand contains a Two Pair (Currently +${joker.customState?.mult || 0} Mult).`,
        onEvaluateHand: (joker, handEval, state) => {
            return { mult: joker.customState?.mult || 0 };
        },
        onHandPlayed: (joker, state) => {
            const handEval = state.currentHandEval;
            if (handEval && (handEval.handName === "Two Pair" || handEval.handName === "Full House" || handEval.handName === "Four of a Kind" || handEval.handName === "Five of a Kind")) {
                if (!joker.customState) joker.customState = { mult: 0 };
                joker.customState.mult += 2;
            }
        }
    },
    {
        id: "j_card_sharp",
        name: "Card Sharp",
        cost: 7,
        description: "x3 Mult if played poker hand has already been played in this round.",
        rarity: "Uncommon",
        onEvaluateHand: (joker, handEval, state) => {
            // state.handsPlayedThisRound is a list of handNames played.
            // If the count of this hand name is > 1 (meaning it was played before, plus current one)
            const count = state.handsPlayedThisRound.filter(h => h === handEval.handName).length;
            if (count > 1) {
                return { xMult: 3 };
            }
            return null;
        }
    },
    {
        id: "j_the_duo",
        name: "The Duo",
        cost: 7,
        description: "x2 Mult if played hand contains a Pair.",
        rarity: "Rare",
        onEvaluateHand: (joker, handEval, state) => {
            if (handEval.handName === "Pair" || handEval.handName === "Two Pair" || handEval.handName === "Full House" || handEval.handName === "Three of a Kind" || handEval.handName === "Four of a Kind" || handEval.handName === "Five of a Kind") {
                return { xMult: 2.0 };
            }
            return null;
        }
    }
];

export function createJokerInstance(jokerData) {
    return {
        ...jokerData,
        instanceId: '_' + Math.random().toString(36).substr(2, 9),
        customState: jokerData.customState ? { ...jokerData.customState } : null
    };
}
