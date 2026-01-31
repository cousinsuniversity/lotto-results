// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyDVSfJb5iT6pIqaAUWC51AVRmuA4QPu6JA",
    authDomain: "test-lotto-b316b.firebaseapp.com",
    projectId: "test-lotto-b316b",
    storageBucket: "test-lotto-b316b.firebasestorage.app",
    messagingSenderId: "757538212550",
    appId: "1:757538212550:web:6b71c6c49c1fee5610e5c7"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

let latestDraw = null;
let drawsHistory = [];

// Load latest draw results
async function loadLatestDraw() {
    try {
        const drawsRef = db.collection('draws');
        const querySnapshot = await drawsRef.orderBy('drawDate', 'desc').limit(1).get();
        
        if (!querySnapshot.empty) {
            querySnapshot.forEach(doc => {
                latestDraw = {
                    id: doc.id,
                    ...doc.data()
                };
                displayLatestDraw(latestDraw);
            });
        } else {
            // Create a sample draw if none exists
            createSampleDraw();
        }
        
        loadWinners();
        loadDrawHistory();
    } catch (error) {
        console.error('Error loading draw:', error);
    }
}

// Create sample draw for testing
async function createSampleDraw() {
    const drawData = {
        drawNumber: 'DRAW-' + new Date().getTime(),
        drawDate: new Date().toISOString(),
        winningNumbers: generateRandomNumbers(),
        bonusNumber: Math.floor(Math.random() * 20) + 1,
        jackpot: 12450000,
        winners: []
    };
    
    try {
        await db.collection('draws').add(drawData);
        loadLatestDraw();
    } catch (error) {
        console.error('Error creating sample draw:', error);
    }
}

// Generate random winning numbers
function generateRandomNumbers() {
    const numbers = [];
    while (numbers.length < 6) {
        const num = Math.floor(Math.random() * 50) + 1;
        if (!numbers.includes(num)) {
            numbers.push(num);
        }
    }
    return numbers.sort((a, b) => a - b);
}

// Display latest draw
function displayLatestDraw(draw) {
    document.getElementById('latestDrawDate').textContent = 
        new Date(draw.drawDate).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    
    document.getElementById('drawNumber').textContent = draw.drawNumber;
    document.getElementById('jackpotAmount').textContent = 
        '$' + draw.jackpot.toLocaleString();
    
    // Display winning numbers
    const winningNumbersDiv = document.getElementById('winningNumbers');
    winningNumbersDiv.innerHTML = '';
    
    draw.winningNumbers.forEach(num => {
        const div = document.createElement('div');
        div.className = 'winning-number';
        div.textContent = num;
        winningNumbersDiv.appendChild(div);
    });
    
    // Add bonus number
    const bonusDiv = document.createElement('div');
    bonusDiv.className = 'winning-number bonus-number';
    bonusDiv.textContent = draw.bonusNumber;
    bonusDiv.title = 'Bonus Number';
    winningNumbersDiv.appendChild(bonusDiv);
}

// Load winners
async function loadWinners() {
    try {
        const ticketsRef = db.collection('tickets');
        const querySnapshot = await ticketsRef.where('status', '==', 'won').limit(10).get();
        
        const winnersTable = document.getElementById('winnersTable');
        winnersTable.innerHTML = '';
        
        let totalWinners = 0;
        
        querySnapshot.forEach(doc => {
            const ticket = doc.data();
            totalWinners++;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${ticket.ticketId}</td>
                <td style="color: #4CAF50; font-weight: 600;">$${(ticket.prize || 0).toLocaleString()}</td>
                <td>${new Date(ticket.purchaseDate).toLocaleDateString()}</td>
                <td><span style="color: #4CAF50; font-weight: 600;">WON</span></td>
            `;
            winnersTable.appendChild(row);
        });
        
        document.getElementById('totalWinners').textContent = totalWinners;
        
    } catch (error) {
        console.error('Error loading winners:', error);
    }
}

// Load draw history
async function loadDrawHistory() {
    try {
        const drawsRef = db.collection('draws');
        const querySnapshot = await drawsRef.orderBy('drawDate', 'desc').limit(6).get();
        
        drawsHistory = [];
        const historyCards = document.getElementById('historyCards');
        historyCards.innerHTML = '';
        
        querySnapshot.forEach(doc => {
            const draw = {
                id: doc.id,
                ...doc.data()
            };
            drawsHistory.push(draw);
            
            if (draw.id !== latestDraw?.id) {
                const card = createHistoryCard(draw);
                historyCards.appendChild(card);
            }
        });
        
    } catch (error) {
        console.error('Error loading draw history:', error);
    }
}

// Create history card
function createHistoryCard(draw) {
    const card = document.createElement('div');
    card.className = 'history-card';
    
    const formattedDate = new Date(draw.drawDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    
    const numbersHtml = draw.winningNumbers.map(num => 
        `<div class="history-number">${num}</div>`
    ).join('');
    
    card.innerHTML = `
        <h4 style="color: #ffd700; margin-bottom: 10px;">${draw.drawNumber}</h4>
        <p style="color: #aaa; margin-bottom: 15px;">${formattedDate}</p>
        <div class="history-numbers">
            ${numbersHtml}
            <div class="history-number" style="background: linear-gradient(45deg, #2196F3, #0d47a1);">${draw.bonusNumber}</div>
        </div>
        <p style="color: #4CAF50; font-weight: 600; margin-top: 15px;">Jackpot: $${draw.jackpot.toLocaleString()}</p>
    `;
    
    return card;
}

// Check ticket
async function checkTicket() {
    const ticketId = document.getElementById('ticketIdInput').value.trim();
    
    if (!ticketId) {
        alert('Please enter a ticket ID');
        return;
    }
    
    try {
        // Get ticket
        const ticketDoc = await db.collection('tickets').doc(ticketId).get();
        
        if (!ticketDoc.exists) {
            showResultModal('Ticket not found. Please check your ticket ID and try again.', false);
            return;
        }
        
        const ticket = ticketDoc.data();
        
        // Get latest draw
        const drawsRef = db.collection('draws');
        const querySnapshot = await drawsRef.orderBy('drawDate', 'desc').limit(1).get();
        
        if (querySnapshot.empty) {
            showResultModal('No draw results available yet.', false);
            return;
        }
        
        let latestDraw = null;
        querySnapshot.forEach(doc => {
            latestDraw = doc.data();
        });
        
        // Check if ticket matches draw
        const result = checkTicketAgainstDraw(ticket, latestDraw);
        displayTicketResult(ticket, latestDraw, result);
        
    } catch (error) {
        console.error('Error checking ticket:', error);
        showResultModal('An error occurred. Please try again.', false);
    }
}

// Check ticket against draw
function checkTicketAgainstDraw(ticket, draw) {
    const ticketNumbers = new Set(ticket.numbers);
    const winningNumbers = new Set(draw.winningNumbers);
    
    // Find matching numbers
    const matches = ticket.numbers.filter(num => winningNumbers.has(num));
    
    // Check bonus number
    const hasBonus = ticket.numbers.includes(draw.bonusNumber);
    
    return {
        matches: matches.length,
        numbers: matches,
        hasBonus: hasBonus,
        prize: calculatePrize(matches.length, hasBonus)
    };
}

// Calculate prize based on matches
function calculatePrize(matches, hasBonus) {
    const prizeTable = {
        6: 10000000, // 10 million for 6 matches
        5: 1000000,  // 1 million for 5 matches + bonus
        4: 5000,     // $5,000 for 4 matches
        3: 100,      // $100 for 3 matches
        2: 10,       // $10 for 2 matches + bonus
        1: 2,        // Free ticket for 1 match + bonus
        0: 0
    };
    
    if (matches === 5 && hasBonus) {
        return prizeTable[5];
    } else if (matches === 2 && hasBonus) {
        return prizeTable[2];
    } else if (matches === 1 && hasBonus) {
        return prizeTable[1];
    } else {
        return prizeTable[matches] || 0;
    }
}

// Display ticket result
async function displayTicketResult(ticket, draw, result) {
    const modalContent = document.getElementById('resultContent');
    
    if (result.prize > 0) {
        // Update ticket status if won
        if (ticket.status !== 'won') {
            await db.collection('tickets').doc(ticket.ticketId).update({
                status: 'won',
                prize: result.prize,
                winDate: new Date().toISOString()
            });
        }
        
        modalContent.innerHTML = `
            <div class="result-badge won">
                <i class="fas fa-trophy"></i> WINNER!
            </div>
            <p style="margin: 20px 0; color: #b0b0ff;">
                Congratulations! You've won a prize!
            </p>
            <h3 style="color: #ffd700; font-size: 2.5rem; margin: 20px 0;">
                $${result.prize.toLocaleString()}
            </h3>
            <div style="margin: 20px 0;">
                <p>Your Numbers: <strong>${ticket.numbers.join(', ')}</strong></p>
                <p>Winning Numbers: <strong>${draw.winningNumbers.join(', ')}</strong></p>
                <p>Bonus Number: <strong>${draw.bonusNumber}</strong></p>
                <p>Matches: <strong>${result.matches} numbers</strong></p>
                ${result.hasBonus ? '<p><strong>Bonus Match: YES</strong></p>' : ''}
            </div>
            <p style="color: #4CAF50; font-weight: 600;">
                Please contact customer service to claim your prize.
            </p>
        `;
    } else {
        modalContent.innerHTML = `
            <div class="result-badge lost">
                No Win This Time
            </div>
            <p style="margin: 20px 0; color: #b0b0ff;">
                Unfortunately, this ticket didn't win a prize.
            </p>
            <div style="margin: 20px 0;">
                <p>Your Numbers: <strong>${ticket.numbers.join(', ')}</strong></p>
                <p>Winning Numbers: <strong>${draw.winningNumbers.join(', ')}</strong></p>
                <p>Bonus Number: <strong>${draw.bonusNumber}</strong></p>
                <p>Matches: <strong>${result.matches} numbers</strong></p>
            </div>
            <p style="color: #ffd700; font-weight: 600;">
                Try again in the next draw!
            </p>
        `;
    }
    
    document.getElementById('resultModal').style.display = 'flex';
}

// Show result modal
function showResultModal(message, isSuccess) {
    const modalContent = document.getElementById('resultContent');
    modalContent.innerHTML = `
        <div class="result-badge ${isSuccess ? 'won' : 'lost'}">
            ${isSuccess ? 'Success' : 'Error'}
        </div>
        <p style="margin: 20px 0; color: #b0b0ff;">${message}</p>
    `;
    document.getElementById('resultModal').style.display = 'flex';
}

// Close result modal
function closeResultModal() {
    document.getElementById('resultModal').style.display = 'none';
    document.getElementById('ticketIdInput').value = '';
}

// Load more previous draws
async function loadPreviousDraws() {
    try {
        const drawsRef = db.collection('draws');
        const lastDrawDate = drawsHistory.length > 0 ? drawsHistory[drawsHistory.length - 1].drawDate : new Date();
        
        const querySnapshot = await drawsRef
            .where('drawDate', '<', lastDrawDate)
            .orderBy('drawDate', 'desc')
            .limit(3)
            .get();
        
        const historyCards = document.getElementById('historyCards');
        
        querySnapshot.forEach(doc => {
            const draw = {
                id: doc.id,
                ...doc.data()
            };
            drawsHistory.push(draw);
            
            const card = createHistoryCard(draw);
            historyCards.appendChild(card);
        });
        
        if (querySnapshot.empty) {
            alert('No more previous draws available.');
        }
        
    } catch (error) {
        console.error('Error loading more draws:', error);
    }
}

// Set next draw date
function setNextDrawDate() {
    const today = new Date();
    const nextSaturday = new Date();
    nextSaturday.setDate(today.getDate() + (6 - today.getDay() + 7) % 7);
    
    const options = {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
    };
    
    document.getElementById('nextDrawDate').textContent = 
        nextSaturday.toLocaleDateString('en-US', options);
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadLatestDraw();
    setNextDrawDate();
    
    // Real-time updates for draws
    db.collection('draws')
        .orderBy('drawDate', 'desc')
        .limit(1)
        .onSnapshot((snapshot) => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added' || change.type === 'modified') {
                    loadLatestDraw();
                }
            });
        });
    
    // Close modal when clicking outside
    window.onclick = function(event) {
        const modal = document.getElementById('resultModal');
        if (event.target === modal) {
            closeResultModal();
        }
    };
    
    // Allow Enter key to check ticket
    document.getElementById('ticketIdInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            checkTicket();
        }
    });
});
