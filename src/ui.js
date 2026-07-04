// UI Rendering and Interactive Effects for Balatro Web
import { sfx } from './audio.js';
import { HAND_TYPES } from './poker.js';

export class GameUI {
    constructor(game) {
        this.game = game;
        this.tooltipEl = null;
        this.draggedJokerIndex = null;
        this.setupBackground();
        this.setupEventListeners();
        this.createTooltip();
    }

    setupBackground() {
        const canvas = document.getElementById('canvas-bg');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let width = canvas.width = window.innerWidth;
        let height = canvas.height = window.innerHeight;

        window.addEventListener('resize', () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        });

        // Wavy shader-like drawing
        let time = 0;
        const draw = () => {
            time += 0.005;
            ctx.fillStyle = 'rgba(15, 10, 28, 0.08)';
            ctx.fillRect(0, 0, width, height);

            // Draw glowing wavy layers
            const layers = 3;
            for (let l = 0; l < layers; l++) {
                ctx.beginPath();
                ctx.strokeStyle = l === 0 ? 'rgba(168, 85, 247, 0.05)' : l === 1 ? 'rgba(236, 72, 153, 0.03)' : 'rgba(59, 130, 246, 0.04)';
                ctx.lineWidth = 40 + l * 20;

                const amplitude = 60 + l * 20;
                const frequency = 0.002 + l * 0.001;
                const speed = time * (1 + l * 0.5);

                for (let x = 0; x < width; x += 10) {
                    const y = height * 0.5 + Math.sin(x * frequency + speed) * amplitude + Math.cos(x * 0.005 - speed) * (amplitude * 0.5);
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }

            requestAnimationFrame(draw);
        };
        draw();
    }

    createTooltip() {
        this.tooltipEl = document.createElement('div');
        this.tooltipEl.className = 'card-tooltip';
        document.body.appendChild(this.tooltipEl);
    }

    showTooltip(x, y, title, content) {
        this.tooltipEl.classList.add('show');
        this.tooltipEl.style.display = 'block';
        this.tooltipEl.style.left = `${x + 15}px`;
        this.tooltipEl.style.top = `${y + 15}px`;
        this.tooltipEl.innerHTML = `<h5>${title}</h5><p>${content}</p>`;
        this.tooltipEl.style.display = 'block';
        this.tooltipEl.style.left = `${x + 15}px`;
        this.tooltipEl.style.top = `${y + 15}px`;
        this.tooltipEl.innerHTML = `<h5>${title}</h5><p>${content}</p>`;
    }

    hideTooltip() {
        this.tooltipEl.classList.remove('show');
        this.tooltipEl.style.display = 'none';
        this.tooltipEl.style.display = 'none';
    }

    setupEventListeners() {
        // App-wide click initializer for AudioContext
        document.addEventListener('click', () => {
            sfx.init();
        }, { once: true });

        // Mute button
        const muteBtn = document.getElementById('btn-mute');
        if (muteBtn) {
            muteBtn.addEventListener('click', () => {
                const muted = sfx.toggleMute();
                muteBtn.innerHTML = muted ? '<i class="fas fa-volume-mute"></i>' : '<i class="fas fa-volume-up"></i>';
                muteBtn.style.opacity = muted ? 0.4 : 1.0;
            });
        }

        // Main Menu Start
        const startBtn = document.getElementById('btn-start-run');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                console.log('Start Run button clicked');
                sfx.playClick();
                try {
                    this.game.resetGame();
                    this.game.startRound();
                } catch (e) {
                    console.error('Error starting round:', e);
                }
                this.render();
            });
        } else {
            console.warn('Start Run button not found');
        }

        // Play Selected Hand
        const playBtn = document.getElementById('btn-play-hand');
        if (playBtn) {
            playBtn.addEventListener('click', () => {
                if (this.game.selectedCards.length === 0) return;
                
                playBtn.disabled = true;
                const discardBtn = document.getElementById('btn-discard-hand');
                if (discardBtn) discardBtn.disabled = true;

                sfx.playClick();
                
                this.game.playSelectedHand(
                    // On each score animation step
                    (stepData) => {
                        this.animateScoringStep(stepData);
                    },
                    // On completion of hand play
                    (result) => {
                        playBtn.disabled = false;
                        if (discardBtn) discardBtn.disabled = false;
                        this.render();
                    }
                );
            });
        }

        // Discard Selected Cards
        const discardBtn = document.getElementById('btn-discard-hand');
        if (discardBtn) {
            discardBtn.addEventListener('click', () => {
                this.game.discardSelected();
                this.render();
            });
        }

        // Shop next round
        const shopNextBtn = document.getElementById('btn-shop-next');
        if (shopNextBtn) {
            shopNextBtn.addEventListener('click', () => {
                sfx.playClick();
                this.game.startRound();
                console.log('activeScreen after startRound', this.game.activeScreen);
                this.render();
            });
        }

        // Shop reroll
        const shopRerollBtn = document.getElementById('btn-shop-reroll');
        if (shopRerollBtn) {
            shopRerollBtn.addEventListener('click', () => {
                this.game.refreshShop();
                this.render();
            });
        }

        // Game Over menu
        const goMenuBtn = document.getElementById('btn-gameover-menu');
        if (goMenuBtn) {
            goMenuBtn.addEventListener('click', () => {
                sfx.playClick();
                this.game.activeScreen = 'menu';
                this.render();
            });
        }

        // Win menu
        const winMenuBtn = document.getElementById('btn-win-menu');
        if (winMenuBtn) {
            winMenuBtn.addEventListener('click', () => {
                sfx.playClick();
                this.game.activeScreen = 'menu';
                this.render();
            });
        }
    }

    applyCardTilt(cardEl) {
        let rafId = null;
        const update = (e) => {
            const rect = cardEl.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -12;
            const rotateY = ((x - centerX) / centerX) * 12;
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => {
                cardEl.style.transform = `perspective(300px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`;
                cardEl.style.transition = 'none';
            });
        };
        const reset = () => {
            if (rafId) cancelAnimationFrame(rafId);
            cardEl.style.transform = 'none';
            cardEl.style.transition = 'transform 0.2s ease-out';
        };
        cardEl.addEventListener('mousemove', update);
        cardEl.addEventListener('mouseleave', reset);
    }

    animateScoringStep(stepData) {
        const { step, currentChips, currentMult } = stepData;
        const chipsEl = document.getElementById('calc-chips-val');
        const multEl = document.getElementById('calc-mult-val');
        const finalEl = document.getElementById('total-score-val');

        sfx.playScoreTick(currentChips / 100 + 0.8);

        if (chipsEl) chipsEl.textContent = currentChips;
        if (multEl) multEl.textContent = currentMult;
        if (finalEl) finalEl.textContent = Math.floor(currentChips * currentMult);

        if (step.type === 'base') {
            // Trigger Hand Type display splash
            const splash = document.getElementById('score-splash');
            if (splash) {
                splash.textContent = step.message;
                splash.classList.add('active');
                setTimeout(() => splash.classList.remove('active'), 1500);
            }
        } else if (step.type === 'card') {
            // Highlight card
            const cardEl = document.getElementById(step.cardId);
            if (cardEl) {
                cardEl.style.transform = 'translateY(-30px) scale(1.15)';
                cardEl.style.boxShadow = '0 0 20px #eab308';
                setTimeout(() => {
                    cardEl.style.transform = 'none';
                    cardEl.style.boxShadow = '';
                }, 500);

                // Spawn floating score numbers above card
                let valText = "";
                if (step.chips > 0) valText += `+${step.chips} Chp `;
                if (step.mult > 0) valText += `+${step.mult} Mult `;
                if (step.xMult > 1) valText += `x${step.xMult} Mult`;

                if (valText) {
                    const rect = cardEl.getBoundingClientRect();
                    this.createFloatingText(rect.left + rect.width / 2, rect.top, valText, '#3b82f6');
                }
            }
        } else if (step.type === 'joker') {
            const jokerEl = document.getElementById(step.jokerId);
            if (jokerEl) {
                sfx.playJokerTrigger();
                jokerEl.style.transform = 'scale(1.18) rotate(5deg)';
                jokerEl.style.borderColor = '#eab308';
                jokerEl.style.boxShadow = '0 0 25px rgba(234, 179, 8, 0.8)';
                setTimeout(() => {
                    jokerEl.style.transform = 'none';
                    jokerEl.style.borderColor = '';
                    jokerEl.style.boxShadow = '';
                }, 500);

                let valText = "";
                if (step.chips > 0) valText += `+${step.chips} Chp `;
                if (step.mult > 0) valText += `+${step.mult} Mult `;
                if (step.xMult > 1) valText += `x${step.xMult} Mult`;

                if (valText) {
                    const rect = jokerEl.getBoundingClientRect();
                    this.createFloatingText(rect.left + rect.width / 2, rect.top, valText, '#ec4899');
                }
            }
        }
    }

    createFloatingText(x, y, text, color) {
        const floatEl = document.createElement('div');
        floatEl.className = 'floating-text';
        floatEl.style.left = `${x}px`;
        floatEl.style.top = `${y}px`;
        floatEl.style.color = color;
        floatEl.textContent = text;
        document.body.appendChild(floatEl);
        setTimeout(() => floatEl.remove(), 800);
    }

    render() {
        const screens = ['menu', 'game', 'shop', 'booster', 'gameover', 'win'];
        screens.forEach(s => {
            const el = document.getElementById(`${s}-screen`);
            if (el) {
                if (s === this.game.activeScreen) {
                    el.classList.remove('hidden');
                } else {
                    el.classList.add('hidden');
                }
            }
        });

        // Top Money/Ante displays
        const mEl = document.getElementById('header-money');
        if (mEl) mEl.textContent = `$${this.game.money}`;
        const aEl = document.getElementById('header-ante');
        if (aEl) aEl.textContent = `Ante ${this.game.ante}`;
        const bEl = document.getElementById('header-blind');
        if (bEl) bEl.textContent = `${this.game.blind} Blind`;

        // Render UI based on the current game state
        const activeScreen = this.game.activeScreen;
        if (activeScreen === 'game') {
            this.renderGameplay();
        } else if (activeScreen === 'shop') {
            this.renderShop();
        } else if (activeScreen === 'booster') {
            this.renderBooster();
        } else if (activeScreen === 'gameover') {
            const detailsEl = document.getElementById('gameover-details');
            if (detailsEl) detailsEl.textContent = `You reached Ante ${this.game.ante} with $${this.game.money}.`;
        }
    }

    renderGameplay() {
        // Render HUD stats
        const targetEl = document.getElementById('target-score-val');
        if (targetEl) targetEl.textContent = this.game.targetScore;
        const currentScoreEl = document.getElementById('current-score-val');
        if (currentScoreEl) currentScoreEl.textContent = this.game.score;

        const handsEl = document.getElementById('hands-left-val');
        if (handsEl) handsEl.textContent = this.game.hands;
        const discardsEl = document.getElementById('discards-left-val');
        if (discardsEl) discardsEl.textContent = this.game.discards;

        // Render Boss Blind card description
        const bossNameEl = document.getElementById('boss-blind-name');
        const bossDescEl = document.getElementById('boss-blind-desc');
        if (bossNameEl && bossDescEl) {
            if (this.game.blind === "Boss" && this.game.bossBlind) {
                bossNameEl.textContent = this.game.bossBlind.name;
                bossDescEl.textContent = this.game.bossBlind.description;
            } else {
                bossNameEl.textContent = "No active Boss";
                bossDescEl.textContent = "Will appear at the final stage of this Ante.";
            }
        }

        // Render Hand Levels HUD
        const levelsHud = document.getElementById('hands-levels-hud');
        if (levelsHud) {
            levelsHud.innerHTML = '';
            Object.keys(HAND_TYPES).forEach(key => {
                const name = HAND_TYPES[key];
                const lvl = this.game.handLevels[name];
                const row = document.createElement('div');
                row.className = 'hand-level-row';
                row.innerHTML = `<span>${name}</span><span class="lvl">Lvl ${lvl}</span>`;
                levelsHud.appendChild(row);
            });
        }

        // Render Jokers
        const jokersContainer = document.getElementById('jokers-container');
        if (jokersContainer) {
            jokersContainer.innerHTML = '';
            this.game.jokers.forEach((joker, idx) => {
                const jokerEl = document.createElement('div');
                jokerEl.className = 'joker-card';
                jokerEl.id = joker.instanceId;
                jokerEl.draggable = true;
                jokerEl.innerHTML = `
                    <div class="joker-rarity ${joker.rarity}">${joker.rarity}</div>
                    <div class="joker-icon">🤡</div>
                    <div class="joker-name">${joker.name}</div>
                `;

                // Hover descriptions via custom tooltips
                jokerEl.addEventListener('mouseenter', (e) => {
                    const desc = joker.getDescription ? joker.getDescription(joker, this.game) : joker.description;
                    this.showTooltip(e.clientX, e.clientY, joker.name, desc);
                });
                jokerEl.addEventListener('mouseleave', () => this.hideTooltip());
                jokerEl.addEventListener('mousemove', (e) => {
                    this.tooltipEl.style.left = `${e.clientX + 15}px`;
                    this.tooltipEl.style.top = `${e.clientY + 15}px`;
                });

                // Context menu for sell
                jokerEl.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    this.hideTooltip();
                    this.game.sellJoker(joker.instanceId);
                    this.render();
                });

                // Drag & Drop event handlers
                jokerEl.addEventListener('dragstart', (e) => {
                    this.draggedJokerIndex = idx;
                    e.dataTransfer.effectAllowed = 'move';
                });

                jokerEl.addEventListener('dragover', (e) => {
                    e.preventDefault();
                });

                jokerEl.addEventListener('drop', (e) => {
                    e.preventDefault();
                    if (this.draggedJokerIndex !== null && this.draggedJokerIndex !== idx) {
                        // Reorder in game state
                        const item = this.game.jokers.splice(this.draggedJokerIndex, 1)[0];
                        this.game.jokers.splice(idx, 0, item);
                        sfx.playClick();
                        this.render();
                    }
                    this.draggedJokerIndex = null;
                });

                this.applyCardTilt(jokerEl);
                jokersContainer.appendChild(jokerEl);
            });

            // Fill empty slots visually
            for (let i = this.game.jokers.length; i < 5; i++) {
                const emptySlot = document.createElement('div');
                emptySlot.className = 'joker-card';
                emptySlot.style.background = 'rgba(255,255,255,0.02)';
                emptySlot.style.border = '1px dashed rgba(255,255,255,0.1)';
                emptySlot.style.cursor = 'default';
                emptySlot.style.boxShadow = 'none';
                emptySlot.innerHTML = `<div style="margin: auto; font-size: 0.8rem; opacity: 0.3;">Empty Slot</div>`;
                jokersContainer.appendChild(emptySlot);
            }
        }

        // Render Consumables Slots (max 2)
        const consumablesContainer = document.getElementById('consumables-container');
        if (consumablesContainer) {
            consumablesContainer.innerHTML = '';
            for (let i = 0; i < 2; i++) {
                const slot = document.createElement('div');
                slot.className = 'consumable-slot';

                if (i < this.game.consumables.length) {
                    const c = this.game.consumables[i];
                    const itemCard = document.createElement('div');
                    itemCard.className = 'consumable-card';
                    itemCard.setAttribute('data-type', c.type);
                    itemCard.innerHTML = `
                        <div class="title">${c.name}</div>
                        <div class="icon">${c.type === 'tarot' ? '🔮' : '🪐'}</div>
                        <div style="font-size: 0.5rem; opacity: 0.6;">Use (Left Click)</div>
                    `;

                    // Hover description
                    itemCard.addEventListener('mouseenter', (e) => {
                        this.showTooltip(e.clientX, e.clientY, c.name, c.description);
                    });
                    itemCard.addEventListener('mouseleave', () => this.hideTooltip());
                    itemCard.addEventListener('mousemove', (e) => {
                        this.tooltipEl.style.left = `${e.clientX + 15}px`;
                        this.tooltipEl.style.top = `${e.clientY + 15}px`;
                    });

                    // Use on click
                    itemCard.addEventListener('click', (e) => {
                        e.stopPropagation();
                        this.hideTooltip();
                        this.game.useConsumable(i);
                        this.render();
                    });

                    // Sell on right click
                    itemCard.addEventListener('contextmenu', (e) => {
                        e.preventDefault();
                        this.hideTooltip();
                        this.game.sellConsumable(i);
                        this.render();
                    });

                    slot.appendChild(itemCard);
                } else {
                    slot.innerHTML = '<span style="font-size: 0.6rem; opacity: 0.2;">Slot</span>';
                }
                consumablesContainer.appendChild(slot);
            }
        }

        // Render Cards in Hand
        const handContainer = document.getElementById('hand-container');
        if (handContainer) {
            handContainer.innerHTML = '';
            this.game.hand.forEach((card, i) => {
                const cardEl = document.createElement('div');
                cardEl.className = 'game-card deal';
                cardEl.id = card.id;
                cardEl.style.animationDelay = `${i * 0.1}s`;
                
                // selection visual highlight removed per user request
// selection highlight removed per user request
                if (card.debuffed) cardEl.classList.add('debuffed');

                cardEl.setAttribute('data-suit', card.suit);
                cardEl.setAttribute('data-enhancement', card.enhancement);
                cardEl.setAttribute('data-edition', card.edition);

                // Set symbol
                const suitSymbols = { Hearts: '♥', Diamonds: '♦', Clubs: '♣', Spades: '♠' };
                const suitSym = suitSymbols[card.suit] || '';

                cardEl.innerHTML = `
                    <div class="top-left">
                        <span class="card-rank">${card.rank}</span>
                        <span class="card-suit-icon">${suitSym}</span>
                    </div>
                    <div class="bottom-right">
                        <span class="card-rank">${card.rank}</span>
                        <span class="card-suit-icon">${suitSym}</span>
                    </div>
                `;

                // Handle select toggle
                cardEl.addEventListener('click', () => {
                    this.game.selectCard(card.id);
                    // Add bounce animation class
                    cardEl.classList.add('selected');
                    // Remove class after animation (300ms) and re-render UI
                    setTimeout(() => {
                        cardEl.classList.remove('selected');
                        this.render();
                    }, 300);
                });

                // Add nice tooltips for card enhancements
                if (card.enhancement !== 'none' || card.edition !== 'none' || card.debuffed) {
                    cardEl.addEventListener('mouseenter', (e) => {
                        let title = "Playing Card";
                        let desc = `A standard ${card.rank} of ${card.suit}.`;
                        if (card.debuffed) {
                            title = "DEBUFFED";
                            desc = "This card gives no chips or triggers due to Boss Blind rule.";
                        } else if (card.enhancement !== 'none') {
                            title = `${card.enhancement.toUpperCase()} CARD`;
                            const enhancementsInfo = {
                                bonus: "+30 Chips on play.",
                                mult: "+4 Mult on play.",
                                wild: "Counts as any suit.",
                                stone: "+50 Chips. No rank or suit.",
                                gold: "+$3 if held in hand at end of round."
                            };
                            desc = enhancementsInfo[card.enhancement] || "";
                        }
                        this.showTooltip(e.clientX, e.clientY, title, desc);
                    });
                    cardEl.addEventListener('mouseleave', () => this.hideTooltip());
                    cardEl.addEventListener('mousemove', (e) => {
                        this.tooltipEl.style.left = `${e.clientX + 15}px`;
                        this.tooltipEl.style.top = `${e.clientY + 15}px`;
                    });
                }

                this.applyCardTilt(cardEl);
                handContainer.appendChild(cardEl);
            });
        }

        // Disable buttons if hand is empty
        const playBtn = document.getElementById('btn-play-hand');
        const discardBtn = document.getElementById('btn-discard-hand');
        if (playBtn) playBtn.disabled = this.game.selectedCards.length === 0;
        if (discardBtn) discardBtn.disabled = this.game.selectedCards.length === 0;
    }

    renderShop() {
        const shelf = document.getElementById('shop-shelf');
        if (!shelf) return;
        shelf.innerHTML = '';

        // Display logs of money earned at the top of shop screen if available
        const logContainer = document.getElementById('shop-logs');
        if (logContainer) {
            logContainer.innerHTML = '';
            this.game.roundLogs.forEach(log => {
                const logEl = document.createElement('div');
                logEl.style.fontSize = '0.9rem';
                logEl.style.opacity = '0.8';
                logEl.style.color = '#38bdf8';
                logEl.textContent = log;
                logContainer.appendChild(logEl);
            });
        }

        const rerollBtn = document.getElementById('btn-shop-reroll');
        if (rerollBtn) {
            rerollBtn.textContent = `Refresh ($${this.game.shopRefreshCost})`;
            rerollBtn.disabled = this.game.money < this.game.shopRefreshCost;
        }

        this.game.shopItems.forEach(item => {
            const card = document.createElement('div');
            card.className = 'shop-item-card';
            
            let visualMarkup = "";
            let name = "";
            let desc = "";

            if (item.type === 'joker') {
                name = item.data.name;
                desc = item.data.description;
                visualMarkup = `
                    <div class="joker-card" style="pointer-events:none; cursor:default;">
                        <div class="joker-rarity ${item.data.rarity}">${item.data.rarity}</div>
                        <div class="joker-icon">🤡</div>
                        <div class="joker-name">${item.data.name}</div>
                    </div>
                `;
            } else if (item.type === 'planet' || item.type === 'tarot') {
                name = item.data.name;
                desc = item.data.description;
                visualMarkup = `
                    <div class="consumable-card" data-type="${item.type}">
                        <div class="title">${item.data.name}</div>
                        <div class="icon">${item.type === 'tarot' ? '🔮' : '🪐'}</div>
                    </div>
                `;
            } else if (item.type === 'pack') {
                name = item.data.name;
                desc = item.data.description;
                visualMarkup = `
                    <div class="consumable-card" data-type="planet" style="border-color:#eab308; background: linear-gradient(135deg, #1c150b 0%, #3a2a0e 100%);">
                        <div class="title">${item.data.name}</div>
                        <div class="icon">📦</div>
                    </div>
                `;
            }

            card.innerHTML = `
                ${visualMarkup}
                <div style="font-weight:bold; font-size:1rem; margin-top:8px;">${name}</div>
                <div class="shop-item-desc">${desc}</div>
                <div class="shop-item-cost">$${item.cost}</div>
                <button class="btn-shop-action" id="buy_${item.id}">Buy</button>
            `;

            shelf.appendChild(card);

            const buyBtn = document.getElementById(`buy_${item.id}`);
            if (buyBtn) {
                buyBtn.disabled = this.game.money < item.cost;
                buyBtn.addEventListener('click', () => {
                    this.game.buyShopItem(item.id);
                    this.render();
                });
            }
        });
    }

    renderBooster() {
        const container = document.getElementById('booster-choices-container');
        if (!container) return;
        container.innerHTML = '';

        const packTitle = document.getElementById('booster-pack-title');
        if (packTitle) {
            packTitle.textContent = `${this.game.currentBooster.toUpperCase()} BOOSTER PACK`;
        }

        this.game.boosterChoice.forEach(choice => {
            const card = document.createElement('div');
            card.className = 'shop-item-card';

            let visualMarkup = "";
            let name = choice.name;
            let desc = choice.description;

            if (this.game.currentBooster === 'joker') {
                visualMarkup = `
                    <div class="joker-card" style="pointer-events:none; cursor:default;">
                        <div class="joker-rarity ${choice.rarity}">${choice.rarity}</div>
                        <div class="joker-icon">🤡</div>
                        <div class="joker-name">${choice.name}</div>
                    </div>
                `;
            } else {
                visualMarkup = `
                    <div class="consumable-card" data-type="${choice.type}">
                        <div class="title">${choice.name}</div>
                        <div class="icon">${choice.type === 'tarot' ? '🔮' : '🪐'}</div>
                    </div>
                `;
            }

            card.innerHTML = `
                ${visualMarkup}
                <div style="font-weight:bold; font-size:1rem; margin-top:8px;">${name}</div>
                <div class="shop-item-desc">${desc}</div>
                <button class="btn-shop-action" id="choose_${choice.choiceId}">Choose</button>
            `;

            container.appendChild(card);

            const chooseBtn = document.getElementById(`choose_${choice.choiceId}`);
            if (chooseBtn) {
                chooseBtn.addEventListener('click', () => {
                    this.game.chooseBoosterItem(choice.choiceId);
                    this.render();
                });
            }
        });
    }
}
