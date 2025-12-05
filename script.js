const suits = ['♠', '♥', '♦', '♣'];
const values = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

let deck = [];
let hand = [];
let heldCards = [false, false, false, false, false];
let credits = 1000;
let bet = 1;
let gameState = 'DEAL'; // DEAL, DRAW_1, DRAW_2, DRAW_3
let drawCount = 0;

const cardsContainer = document.getElementById('cards-container');
const dealBtn = document.getElementById('deal-btn');
const betBtn = document.getElementById('bet-btn');
const creditsEl = document.getElementById('credits');
const betEl = document.getElementById('bet');
const winEl = document.getElementById('win');
const messageEl = document.getElementById('message');

function createDeck() {
    deck = [];
    for (let suit of suits) {
        for (let value of values) {
            deck.push({ suit, value });
        }
    }
}

function shuffleDeck() {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
}

function getCardColor(suit) {
    return (suit === '♥' || suit === '♦') ? 'red' : 'black';
}

function renderCard(card, index) {
    const cardEl = document.createElement('div');
    cardEl.className = `card ${getCardColor(card.suit)}`;
    if (heldCards[index]) cardEl.classList.add('held');

    cardEl.innerHTML = `
        <div class="card-top">
            <span class="card-value">${card.value}</span>
            <span class="card-suit">${card.suit}</span>
        </div>
        <div class="card-center">${card.suit}</div>
        <div class="card-bottom">
            <span class="card-value">${card.value}</span>
            <span class="card-suit">${card.suit}</span>
        </div>
    `;

    cardEl.addEventListener('click', () => handleCardClick(index));
    return cardEl;
}

function renderHand() {
    cardsContainer.innerHTML = '';
    hand.forEach((card, index) => {
        cardsContainer.appendChild(renderCard(card, index));
    });
}

function handleCardClick(index) {
    if (gameState === 'DRAW') {
        heldCards[index] = !heldCards[index];
        renderHand();
        // Add sound effect here if available
    }
}

function deal() {
    if (credits < bet && gameState === 'DEAL') {
        messageEl.textContent = "NO CREDITS!";
        return;
    }

    if (gameState === 'DEAL') {
        // Initial Deal
        credits -= bet;
        creditsEl.textContent = credits;
        winEl.textContent = 0;

        createDeck();
        shuffleDeck();
        hand = [];
        heldCards = [false, false, false, false, false];

        for (let i = 0; i < 5; i++) {
            hand.push(deck.pop());
        }

        renderHand();
        gameState = 'DRAW';
        updateGameStateUI();
        betBtn.disabled = true;

        // Clear highlights
        document.querySelectorAll('.pay-row').forEach(row => row.classList.remove('highlight'));

    } else if (gameState === 'DRAW') {
        // Draw Phase - Replace unheld cards
        for (let i = 0; i < 5; i++) {
            if (!heldCards[i]) {
                hand[i] = deck.pop();
            }
        }

        renderHand();
        evaluateHand();
        gameState = 'DEAL';
        updateGameStateUI();
        betBtn.disabled = false;
    }
}

function updateGameStateUI() {
    if (gameState === 'DRAW') {
        messageEl.textContent = "HOLD CARDS & DRAW";
        dealBtn.textContent = "DRAW";
        dealBtn.disabled = false;
    } else if (gameState === 'DEAL') {
        // Message is set by evaluateHand or default
        if (messageEl.textContent === "HOLD CARDS & DRAW") {
            messageEl.textContent = "BET & DEAL";
        }
        dealBtn.textContent = "DEAL";
        dealBtn.disabled = false;
    }
}
function evaluateHand() {
    // Sort hand by value for easier checking
    const valueMap = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
    const sortedHand = [...hand].sort((a, b) => valueMap[a.value] - valueMap[b.value]);

    const suitsCounts = {};
    const valuesCounts = {};

    hand.forEach(card => {
        suitsCounts[card.suit] = (suitsCounts[card.suit] || 0) + 1;
        valuesCounts[card.value] = (valuesCounts[card.value] || 0) + 1;
    });

    const isFlush = Object.keys(suitsCounts).length === 1;

    let isStraight = true;
    for (let i = 0; i < 4; i++) {
        if (valueMap[sortedHand[i + 1].value] !== valueMap[sortedHand[i].value] + 1) {
            isStraight = false;
            break;
        }
    }
    // Special case: A-5 Straight (Wheel)
    if (!isStraight && sortedHand[4].value === 'A' && sortedHand[0].value === '2' && sortedHand[1].value === '3' && sortedHand[2].value === '4' && sortedHand[3].value === '5') {
        isStraight = true;
    }

    const counts = Object.values(valuesCounts);
    const isFourOfAKind = counts.includes(4);
    const isThreeOfAKind = counts.includes(3);
    const isPair = counts.includes(2);
    const pairCount = counts.filter(c => c === 2).length;
    const isFullHouse = isThreeOfAKind && isPair;

    let winAmount = 0;
    let handName = "";
    let payRowIndex = -1;

    // Check Royal Flush
    if (isFlush && isStraight && sortedHand[0].value === '10') {
        winAmount = 800 * bet;
        handName = "ROYAL FLUSH";
        payRowIndex = 0;
    } else if (isFlush && isStraight) {
        winAmount = 50 * bet;
        handName = "STRAIGHT FLUSH";
        payRowIndex = 1;
    } else if (isFourOfAKind) {
        winAmount = 25 * bet;
        handName = "FOUR OF A KIND";
        payRowIndex = 2;
    } else if (isFullHouse) {
        winAmount = 9 * bet;
        handName = "FULL HOUSE";
        payRowIndex = 3;
    } else if (isFlush) {
        winAmount = 6 * bet;
        handName = "FLUSH";
        payRowIndex = 4;
    } else if (isStraight) {
        winAmount = 4 * bet;
        handName = "STRAIGHT";
        payRowIndex = 5;
    } else if (isThreeOfAKind) {
        winAmount = 3 * bet;
        handName = "THREE OF A KIND";
        payRowIndex = 6;
    } else if (pairCount === 2) {
        winAmount = 2 * bet;
        handName = "TWO PAIR";
        payRowIndex = 7;
    } else if (isPair) {
        // Jacks or Better check
        const jacksOrBetter = hand.some(card => valuesCounts[card.value] === 2 && valueMap[card.value] >= 11);
        if (jacksOrBetter) {
            winAmount = 1 * bet;
            handName = "JACKS OR BETTER";
            payRowIndex = 8;
        }
    }

    if (winAmount > 0) {
        credits += winAmount;
        creditsEl.textContent = credits;
        winEl.textContent = winAmount;
        messageEl.textContent = `${handName}! WIN ${winAmount}`;
        if (payRowIndex >= 0) {
            document.querySelectorAll('.pay-row')[payRowIndex].classList.add('highlight');
        }
    } else {
        messageEl.textContent = "GAME OVER";
    }
}

dealBtn.addEventListener('click', deal);

betBtn.addEventListener('click', () => {
    if (gameState !== 'DEAL') return;
    bet++;
    if (bet > 5) bet = 1;
    betEl.textContent = bet;
});

// Initial render
createDeck();
