// Game Engine and State Management for Balatro Web
import { evaluateHand, BASE_STATS, RANK_VALUES, CARD_CHIPS, HAND_TYPES } from './poker.js';
import { JOKERS_LIST, createJokerInstance } from './jokers.js';
import { sfx } from './audio.js';

export const TAROT_CARDS = [
    { id: "t_fool", name: "The Fool", cost: 3, type: "tarot", description: "Create a random Tarot card." },
    { id: "t_empress", name: "The Empress", cost: 3, type: "tarot", description: "Enhance 2 selected cards to Mult Cards (+4 Mult)." },
    { id: "t_hierophant", name: "The Hierophant", cost: 3, type: "tarot", description: "Enhance 2 selected cards to Bonus Cards (+30 Chips)." },
    { id: "t_lovers", name: "The Lovers", cost: 3, type: "tarot", description: "Enhance 1 selected card to a Wild Card (can be any suit)." },
    { id: "t_devil", name: "The Devil", cost: 3, type: "tarot", description: "Enhance 1 selected card to a Gold Card (gives $3 if in hand at end of round)." },
    { id: "t_tower", name: "The Tower", cost: 3, type: "tarot", description: "Enhance 1 selected card to a Stone Card (+50 Chips, no rank or suit)." },
    { id: "t_temperance", name: "The Temperance", cost: 3, type: "tarot", description: "Gives total sell value of all current Jokers (max $25)." },
    { id: "t_death", name: "Death", cost: 3, type: "tarot", description: "Select 2 cards. Convert the left card into a copy of the right card." },
    { id: "t_sun", name: "The Sun", cost: 3, type: "tarot", description: "Convert up to 3 selected cards to Hearts." },
    { id: "t_moon", name: "The Moon", cost: 3, type: "tarot", description: "Convert up to 3 selected cards to Spades." },
    { id: "t_star", name: "The Star", cost: 3, type: "tarot", description: "Convert up to 3 selected cards to Diamonds." },
    { id: "t_world", name: "The World", cost: 3, type: "tarot", description: "Convert up to 3 selected cards to Clubs." }
];

export const PLANET_CARDS = [
    { id: "p_pluto", name: "Pluto", cost: 3, type: "planet", hand: HAND_TYPES.HIGH_CARD, description: "Level up High Card (+10 Chips, +1 Mult)." },
    { id: "p_mercury", name: "Mercury", cost: 3, type: "planet", hand: HAND_TYPES.PAIR, description: "Level up Pair (+15 Chips, +1 Mult)." },
    { id: "p_uranus", name: "Uranus", cost: 3, type: "planet", hand: HAND_TYPES.TWO_PAIR, description: "Level up Two Pair (+20 Chips, +1 Mult)." },
    { id: "p_venus", name: "Venus", cost: 3, type: "planet", hand: HAND_TYPES.THREE_OF_KIND, description: "Level up Three of a Kind (+20 Chips, +2 Mult)." },
    { id: "p_saturn", name: "Saturn", cost: 3, type: "planet", hand: HAND_TYPES.STRAIGHT, description: "Level up Straight (+30 Chips, +4 Mult)." },
    { id: "p_jupiter", name: "Jupiter", cost: 3, type: "planet", hand: HAND_TYPES.FLUSH, description: "Level up Flush (+15 Chips, +2 Mult)." },
    { id: "p_earth", name: "Earth", cost: 3, type: "planet", hand: HAND_TYPES.FULL_HOUSE, description: "Level up Full House (+25 Chips, +2 Mult)." },
    { id: "p_mars", name: "Mars", cost: 3, type: "planet", hand: HAND_TYPES.FOUR_OF_KIND, description: "Level up Four of a Kind (+30 Chips, +3 Mult)." },
    { id: "p_planet_x", name: "Planet X", cost: 3, type: "planet", hand: HAND_TYPES.FIVE_OF_KIND, description: "Level up Five of a Kind (+45 Chips, +4 Mult)." },
    { id: "p_neptune", name: "Neptune", cost: 3, type: "planet", hand: HAND_TYPES.STRAIGHT_FLUSH, description: "Level up Straight Flush (+40 Chips, +4 Mult)." }
];

export const BOOSTER_PACKS = [
    { id: "pack_tarot", name: "Tarot Pack", cost: 4, type: "pack", packType: "tarot", description: "Choose 1 of 3 Tarot cards." },
    { id: "pack_planet", name: "Planet Pack", cost: 4, type: "pack", packType: "planet", description: "Choose 1 of 3 Planet cards." },
    { id: "pack_joker", name: "Joker Pack", cost: 6, type: "pack", packType: "joker", description: "Choose 1 of 3 Jokers." }
];

export const BOSS_BLINDS = [
    { name: "The Club", description: "All Clubs are debuffed (give 0 chips/effects)." },
    { name: "The Window", description: "All Diamonds are debuffed (give 0 chips/effects)." },
    { name: "The Goad", description: "All Spades are debuffed (give 0 chips/effects)." },
    { name: "The Head", description: "All Hearts are debuffed (give 0 chips/effects)." },
    { name: "The Flint", description: "Base Chips and Mult are halved this round." },
    { name: "The Needle", description: "Only 1 hand allowed. 0 discards." }
];

export class GameState {
    constructor() {
        this.resetGame();
    }

    resetGame() {
        this.ante = 1;
        this.blind = "Small"; // "Small", "Big", "Boss"
        this.bossBlind = null;
        this.money = 4; // Start with $4
        this.score = 0;
        this.targetScore = 300;
        this.hands = 4;
        this.discards = 4;
        this.handSize = 8;
        
        this.jokers = [];
        this.consumables = []; // Tarot or Planet cards held (max 2)
        this.deck = [];
        this.hand = [];
        this.selectedCards = [];
        
        this.handsPlayedThisRound = [];
        this.roundLogs = [];

        this.handLevels = {};
        Object.keys(HAND_TYPES).forEach(key => {
            this.handLevels[HAND_TYPES[key]] = 1;
        });

        this.shopItems = [];
        this.shopRefreshCost = 2;

        this.activeScreen = "menu"; // "menu", "game", "shop", "booster", "gameover", "win"
        this.boosterChoice = [];
        this.currentBooster = null;

        this.generateFullDeck();
    }

    generateFullDeck() {
        const suits = ['Hearts', 'Diamonds', 'Clubs', 'Spades'];
        const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
        this.deck = [];
        
        let idCounter = 0;
        for (const suit of suits) {
            for (const rank of ranks) {
                this.deck.push({
                    id: `c_${idCounter++}`,
                    rank: rank,
                    suit: suit,
                    enhancement: 'none', // 'none', 'mult', 'bonus', 'wild', 'stone', 'gold'
                    edition: 'none', // 'none', 'foil' (+50 chips), 'holographic' (+10 mult), 'polychrome' (x1.5 mult)
                    debuffed: false
                });
            }
        }
        this.shuffleDeck();
    }

    shuffleDeck() {
        for (let i = this.deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
        }
    }

    startRound() {
        this.score = 0;
        this.handsPlayedThisRound = [];
        this.roundLogs = [];
        this.selectedCards = [];
        
        // Define target score based on ante and blind
        // Small = 300, Big = 450, Boss = 600 for Ante 1
        // Scales exponentially (Ante 1: 300, Ante 2: 800, Ante 3: 2000, Ante 4: 5000, Ante 5: 11000, Ante 6: 20000, Ante 7: 35000, Ante 8: 50000)
        const multiplierTable = [1, 2.5, 6, 15, 33, 60, 100, 150];
        const base = 300;
        const scale = multiplierTable[Math.min(this.ante - 1, multiplierTable.length - 1)];
        let factor = 1.0;
        if (this.blind === "Big") factor = 1.5;
        if (this.blind === "Boss") factor = 2.0;
        this.targetScore = Math.floor(base * scale * factor);

        // Discards & Hands resetting
        if (this.blind === "Boss" && this.bossBlind?.name === "The Needle") {
            this.hands = 1;
            this.discards = 0;
        } else {
            this.hands = 4;
            this.discards = 4;
        }

        // Draw opening hand
        this.generateFullDeck(); // Refresh deck with any enhancements they purchased
        // Apply card modifications back (actually deck retains state in real Balatro, but for simplicity, we will carry over card modifications)
        // Let's make sure we keep the enhanced cards in the deck instead of resetting it!
        // Wait, if we generate a new deck every round we lose enhancements. Let's fix that.
        // Instead of calling generateFullDeck, we just combine what is in hand + what is in deck, and reshuffle!
        this.deck = [...this.deck, ...this.hand];
        this.hand = [];
        
        // Remove debuffs
        this.deck.forEach(c => {
            c.debuffed = false;
        });

        // Apply Boss Blind debuffs
        if (this.blind === "Boss") {
            if (this.bossBlind?.name === "The Club") {
                this.deck.forEach(c => { if (c.suit === 'Clubs') c.debuffed = true; });
            } else if (this.bossBlind?.name === "The Window") {
                this.deck.forEach(c => { if (c.suit === 'Diamonds') c.debuffed = true; });
            } else if (this.bossBlind?.name === "The Goad") {
                this.deck.forEach(c => { if (c.suit === 'Spades') c.debuffed = true; });
            } else if (this.bossBlind?.name === "The Head") {
                this.deck.forEach(c => { if (c.suit === 'Hearts') c.debuffed = true; });
            }
        }

        this.shuffleDeck();
        this.drawCards(this.handSize);
        this.activeScreen = "game";
        sfx.playDeal();
    }

    drawCards(count) {
        const toDraw = Math.min(count, this.handSize - this.hand.length, this.deck.length);
        for (let i = 0; i < toDraw; i++) {
            const card = this.deck.pop();
            this.hand.push(card);
        }
    }

    selectCard(cardId) {
        const index = this.selectedCards.findIndex(c => c.id === cardId);
        if (index > -1) {
            this.selectedCards.splice(index, 1);
            sfx.playDeselect();
        } else {
            if (this.selectedCards.length < 5) {
                const card = this.hand.find(c => c.id === cardId);
                if (card) {
                    this.selectedCards.push(card);
                    sfx.playSelect();
                }
            }
        }
    }

    discardSelected() {
        if (this.discards <= 0 || this.selectedCards.length === 0) return;
        this.discards--;
        
        sfx.playDiscard();

        const selectedIds = this.selectedCards.map(c => c.id);
        
        // Remove from hand, put in discard pile (or just delete for simplicity)
        this.hand = this.hand.filter(c => !selectedIds.includes(c.id));
        
        // Trigger Joker discard hooks
        this.jokers.forEach(joker => {
            if (joker.onDiscard) {
                joker.onDiscard(joker, this);
            }
        });

        this.selectedCards = [];
        this.drawCards(this.handSize);
    }

    playSelectedHand(onStepCallback, onDoneCallback) {
        if (this.hands <= 0 || this.selectedCards.length === 0) return;
        this.hands--;

        this.playedCards = [...this.selectedCards];
        const evalResult = evaluateHand(this.playedCards);
        this.currentHandEval = evalResult;

        // Record hand played
        this.handsPlayedThisRound.push(evalResult.handName);

        // Fetch level and base stats
        const lvl = this.handLevels[evalResult.handName] || 1;
        const base = BASE_STATS[evalResult.handName];
        let baseChips = base.chips + (lvl - 1) * base.upgrade.chips;
        let baseMult = base.mult + (lvl - 1) * base.upgrade.mult;

        // If Flint is active, halve base values
        if (this.blind === "Boss" && this.bossBlind?.name === "The Flint") {
            baseChips = Math.max(1, Math.floor(baseChips / 2));
            baseMult = Math.max(1, Math.floor(baseMult / 2));
        }

        // We will build a pipeline of scoring steps to animate nicely
        const scoringSteps = [];

        // 1. Initial Hand Base
        scoringSteps.push({
            type: 'base',
            message: `${evalResult.handName} (Lvl ${lvl})`,
            chips: baseChips,
            mult: baseMult,
            xMult: 1.0
        });

        // 2. Score Cards (from left to right)
        // Add card chips, card enhancements, editions, and joker onPlayCard triggers
        evalResult.scoringCards.forEach(card => {
            if (card.debuffed) return; // Debuffed cards give no chips or additions

            let cardChips = CARD_CHIPS[card.rank] || 0;
            let cardMult = 0;
            let cardXMult = 1.0;

            if (card.enhancement === 'bonus') cardChips += 30;
            if (card.enhancement === 'mult') cardMult += 4;
            if (card.enhancement === 'stone') cardChips += 50;

            if (card.edition === 'foil') cardChips += 50;
            if (card.edition === 'holographic') cardMult += 10;
            if (card.edition === 'polychrome') cardXMult *= 1.5;

            // Trigger Jokers on individual card
            const jokerChips = [];
            const jokerMults = [];
            const jokerXMults = [];

            this.jokers.forEach(joker => {
                if (joker.onPlayCard) {
                    const bonus = joker.onPlayCard(joker, card, evalResult, this);
                    if (bonus) {
                        if (bonus.chips) jokerChips.push({ name: joker.name, val: bonus.chips });
                        if (bonus.mult) jokerMults.push({ name: joker.name, val: bonus.mult });
                        if (bonus.xMult) jokerXMults.push({ name: joker.name, val: bonus.xMult });
                    }
                }
            });

            scoringSteps.push({
                type: 'card',
                cardId: card.id,
                chips: cardChips,
                mult: cardMult,
                xMult: cardXMult,
                jokerChips,
                jokerMults,
                jokerXMults
            });
        });

        // 3. Trigger Jokers (onEvaluateHand) from left to right
        this.jokers.forEach(joker => {
            if (joker.onEvaluateHand) {
                const bonus = joker.onEvaluateHand(joker, evalResult, this);
                if (bonus) {
                    scoringSteps.push({
                        type: 'joker',
                        jokerId: joker.instanceId,
                        name: joker.name,
                        chips: bonus.chips || 0,
                        mult: bonus.mult || 0,
                        xMult: bonus.xMult || 1.0
                    });
                }
            }
        });

        // 4. Trigger Joker onHandPlayed triggers (e.g. Ice Cream decreases chips, Green Joker increases mult)
        this.jokers.forEach(joker => {
            if (joker.onHandPlayed) {
                joker.onHandPlayed(joker, this);
            }
        });

        // Execute step-by-step scoring animation and update total score
        let currentChips = baseChips;
        let currentMult = baseMult;
        let stepIndex = 0;

        const runNextStep = () => {
            if (stepIndex >= scoringSteps.length) {
                const finalScore = Math.floor(currentChips * Math.max(1, currentMult));
                this.score += finalScore;

                // Clear selection
                const playedIds = this.playedCards.map(c => c.id);
                this.hand = this.hand.filter(c => !playedIds.includes(c.id));
                this.selectedCards = [];

                this.drawCards(this.handSize);

                // Check end of round
                let roundEnded = false;
                if (this.score >= this.targetScore) {
                    // Win round!
                    roundEnded = true;
                    this.endRound(true, onDoneCallback);
                } else if (this.hands <= 0) {
                    // Lose round!
                    roundEnded = true;
                    this.endRound(false, onDoneCallback);
                }

                if (!roundEnded && onDoneCallback) {
                    onDoneCallback({ score: this.score, win: null });
                }
                return;
            }

            const step = scoringSteps[stepIndex++];
            
            // Apply additions
            if (step.type === 'base') {
                // Already initialized
            } else if (step.type === 'card') {
                currentChips += step.chips;
                currentMult += step.mult;
                currentMult *= step.xMult;

                step.jokerChips.forEach(jc => currentChips += jc.val);
                step.jokerMults.forEach(jm => currentMult += jm.val);
                step.jokerXMults.forEach(jx => currentMult *= jx.val);
            } else if (step.type === 'joker') {
                if (step.chips) currentChips += step.chips;
                if (step.mult) currentMult += step.mult;
                if (step.xMult) currentMult *= step.xMult;
            }

            if (onStepCallback) {
                onStepCallback({
                    step,
                    currentChips: Math.floor(currentChips),
                    currentMult: Math.max(1, Math.floor(currentMult))
                });
            }

            setTimeout(runNextStep, 600); // Step duration
        };

        runNextStep();
    }

    endRound(won, onDoneCallback) {
        if (won) {
            sfx.playWin();

            // Calculate payout
            // Base reward for completing: $3 (Small), $4 (Big), $5 (Boss)
            let basePay = 3;
            if (this.blind === "Big") basePay = 4;
            if (this.blind === "Boss") basePay = 5;

            // Leftover hands: $1 per hand
            const handPay = this.hands;

            // Interest: $1 per $5 held, max $5
            const interestPay = Math.min(5, Math.floor(this.money / 5));

            const totalEarned = basePay + handPay + interestPay;
            this.money += totalEarned;

            // Log detail
            this.roundLogs.push(`Round Won! Earned $${totalEarned}:`);
            this.roundLogs.push(`- Blind Payout: $${basePay}`);
            if (handPay > 0) this.roundLogs.push(`- Hands Left ($1 each): $${handPay}`);
            if (interestPay > 0) this.roundLogs.push(`- Interest ($1 per $5, max $5): $${interestPay}`);

            // Trigger Jokers onEndRound triggers
            this.jokers.forEach(joker => {
                if (joker.onEndRound) {
                    const res = joker.onEndRound(joker, this);
                    if (res?.message) {
                        this.roundLogs.push(res.message);
                    }
                }
            });

            // If we beat the Boss Blind, advance Ante!
            if (this.blind === "Boss") {
                this.ante++;
                this.blind = "Small";
                this.bossBlind = BOSS_BLINDS[Math.floor(Math.random() * BOSS_BLINDS.length)];
            } else if (this.blind === "Small") {
                this.blind = "Big";
            } else if (this.blind === "Big") {
                this.blind = "Boss";
            }

            // Go to Shop
            this.generateShopItems();
            this.activeScreen = "shop";
        } else {
            sfx.playLose();
            this.activeScreen = "gameover";
        }

        if (onDoneCallback) {
            onDoneCallback({ score: this.score, win: won });
        }
    }

    generateShopItems() {
        this.shopItems = [];
        this.shopRefreshCost = 2;

        // Shop slot 1 & 2: Jokers
        for (let i = 0; i < 2; i++) {
            const randJokerData = JOKERS_LIST[Math.floor(Math.random() * JOKERS_LIST.length)];
            // Apply slight random enhancements to jokers (e.g. holographic, foil)
            const joker = createJokerInstance(randJokerData);
            // 15% chance to get an edition
            const r = Math.random();
            if (r < 0.05) {
                joker.edition = 'polychrome';
                joker.description += " (Polychrome: x1.5 Mult)";
                joker.cost += 3;
            } else if (r < 0.10) {
                joker.edition = 'holographic';
                joker.description += " (Holographic: +10 Mult)";
                joker.cost += 2;
            } else if (r < 0.15) {
                joker.edition = 'foil';
                joker.description += " (Foil: +50 Chips)";
                joker.cost += 2;
            }
            this.shopItems.push({
                type: 'joker',
                data: joker,
                cost: joker.cost,
                id: `shop_${Math.random().toString(36).substr(2, 9)}`
            });
        }

        // Shop slot 3: Planet card
        const randPlanet = PLANET_CARDS[Math.floor(Math.random() * PLANET_CARDS.length)];
        this.shopItems.push({
            type: 'planet',
            data: randPlanet,
            cost: randPlanet.cost,
            id: `shop_${Math.random().toString(36).substr(2, 9)}`
        });

        // Shop slot 4: Tarot card
        const randTarot = TAROT_CARDS[Math.floor(Math.random() * TAROT_CARDS.length)];
        this.shopItems.push({
            type: 'tarot',
            data: randTarot,
            cost: randTarot.cost,
            id: `shop_${Math.random().toString(36).substr(2, 9)}`
        });

        // Shop slot 5: Booster Pack
        const randPack = BOOSTER_PACKS[Math.floor(Math.random() * BOOSTER_PACKS.length)];
        this.shopItems.push({
            type: 'pack',
            data: randPack,
            cost: randPack.cost,
            id: `shop_${Math.random().toString(36).substr(2, 9)}`
        });
    }

    refreshShop() {
        if (this.money < this.shopRefreshCost) return;
        this.money -= this.shopRefreshCost;
        this.shopRefreshCost++;
        this.generateShopItems();
        sfx.playClick();
    }

    buyShopItem(itemId) {
        const itemIndex = this.shopItems.findIndex(i => i.id === itemId);
        if (itemIndex === -1) return;
        
        const item = this.shopItems[itemIndex];
        if (this.money < item.cost) return;

        if (item.type === 'joker') {
            if (this.jokers.length >= 5) {
                // Joker slots full
                return;
            }
            this.money -= item.cost;
            this.jokers.push(item.data);
            sfx.playBuy();
            this.shopItems.splice(itemIndex, 1);
        } else if (item.type === 'planet' || item.type === 'tarot') {
            if (this.consumables.length >= 2) {
                // Consumable slots full
                return;
            }
            this.money -= item.cost;
            this.consumables.push(item.data);
            sfx.playBuy();
            this.shopItems.splice(itemIndex, 1);
        } else if (item.type === 'pack') {
            this.money -= item.cost;
            sfx.playBuy();
            this.openBoosterPack(item.data.packType);
            this.shopItems.splice(itemIndex, 1);
        }
    }

    useConsumable(index) {
        if (index < 0 || index >= this.consumables.length) return;
        const card = this.consumables[index];

        if (card.type === 'planet') {
            // Apply planet card upgrade instantly
            this.handLevels[card.hand] = (this.handLevels[card.hand] || 1) + 1;
            this.consumables.splice(index, 1);
            sfx.playTarotUse();
        } else if (card.type === 'tarot') {
            // Apply tarot card if conditions are met
            const success = this.applyTarotCard(card);
            if (success) {
                this.consumables.splice(index, 1);
                sfx.playTarotUse();
            }
        }
    }

    sellJoker(instanceId) {
        const index = this.jokers.findIndex(j => j.instanceId === instanceId);
        if (index > -1) {
            const joker = this.jokers[index];
            this.money += Math.floor(joker.cost / 2);
            this.jokers.splice(index, 1);
            sfx.playBuy();
        }
    }

    sellConsumable(index) {
        if (index >= 0 && index < this.consumables.length) {
            const card = this.consumables[index];
            this.money += Math.floor(card.cost / 2);
            this.consumables.splice(index, 1);
            sfx.playBuy();
        }
    }

    applyTarotCard(tarot) {
        const selected = this.selectedCards;

        if (tarot.id === "t_fool") {
            // Create random tarot in slot
            if (this.consumables.length >= 2) return false;
            const randTarot = TAROT_CARDS.filter(t => t.id !== "t_fool")[Math.floor(Math.random() * (TAROT_CARDS.length - 1))];
            this.consumables.push({ ...randTarot });
            return true;
        }

        if (tarot.id === "t_temperance") {
            const val = Math.min(25, this.jokers.reduce((acc, j) => acc + Math.floor(j.cost / 2), 0));
            this.money += val;
            return true;
        }

        // The following require card selection
        if (selected.length === 0) return false;

        if (tarot.id === "t_empress") {
            // Enhance 2 cards to Mult
            selected.slice(0, 2).forEach(c => {
                c.enhancement = 'mult';
            });
            this.selectedCards = [];
            return true;
        }

        if (tarot.id === "t_hierophant") {
            // Enhance 2 cards to Bonus
            selected.slice(0, 2).forEach(c => {
                c.enhancement = 'bonus';
            });
            this.selectedCards = [];
            return true;
        }

        if (tarot.id === "t_lovers") {
            // Enhance 1 to Wild
            selected[0].enhancement = 'wild';
            this.selectedCards = [];
            return true;
        }

        if (tarot.id === "t_devil") {
            // Enhance 1 to Gold
            selected[0].enhancement = 'gold';
            this.selectedCards = [];
            return true;
        }

        if (tarot.id === "t_tower") {
            // Enhance 1 to Stone
            selected[0].enhancement = 'stone';
            this.selectedCards = [];
            return true;
        }

        if (tarot.id === "t_death") {
            if (selected.length < 2) return false;
            // Left copy right
            const left = selected[0];
            const right = selected[1];
            left.rank = right.rank;
            left.suit = right.suit;
            left.enhancement = right.enhancement;
            left.edition = right.edition;
            this.selectedCards = [];
            return true;
        }

        if (tarot.id === "t_sun") {
            selected.slice(0, 3).forEach(c => c.suit = 'Hearts');
            this.selectedCards = [];
            return true;
        }

        if (tarot.id === "t_moon") {
            selected.slice(0, 3).forEach(c => c.suit = 'Spades');
            this.selectedCards = [];
            return true;
        }

        if (tarot.id === "t_star") {
            selected.slice(0, 3).forEach(c => c.suit = 'Diamonds');
            this.selectedCards = [];
            return true;
        }

        if (tarot.id === "t_world") {
            selected.slice(0, 3).forEach(c => c.suit = 'Clubs');
            this.selectedCards = [];
            return true;
        }

        return false;
    }

    openBoosterPack(packType) {
        this.boosterChoice = [];
        this.currentBooster = packType;
        this.activeScreen = "booster";

        if (packType === 'planet') {
            for (let i = 0; i < 3; i++) {
                const randPlanet = PLANET_CARDS[Math.floor(Math.random() * PLANET_CARDS.length)];
                this.boosterChoice.push({ ...randPlanet, choiceId: `bc_${i}` });
            }
        } else if (packType === 'tarot') {
            for (let i = 0; i < 3; i++) {
                const randTarot = TAROT_CARDS[Math.floor(Math.random() * TAROT_CARDS.length)];
                this.boosterChoice.push({ ...randTarot, choiceId: `bc_${i}` });
            }
        } else if (packType === 'joker') {
            for (let i = 0; i < 3; i++) {
                const randJokerData = JOKERS_LIST[Math.floor(Math.random() * JOKERS_LIST.length)];
                const joker = createJokerInstance(randJokerData);
                this.boosterChoice.push({ ...joker, choiceId: `bc_${i}` });
            }
        }
    }

    chooseBoosterItem(choiceId) {
        const choice = this.boosterChoice.find(c => c.choiceId === choiceId);
        if (!choice) return;

        if (this.currentBooster === 'joker') {
            if (this.jokers.length < 5) {
                this.jokers.push(choice);
                sfx.playBuy();
            }
        } else {
            if (this.consumables.length < 2) {
                this.consumables.push(choice);
                sfx.playBuy();
            }
        }

        this.boosterChoice = [];
        this.currentBooster = null;
        this.activeScreen = "shop";
    }
}
