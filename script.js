const chatContainer = document.getElementById('chat-container');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const loadingIndicator = document.getElementById('loading-indicator');

// --- Gemini API Configuration ---
const apiKey = "AIzaSyC7PvCcL81xT2P-9IdKUo_QmcjOrNqAlvs"; // Canvas will provide this
const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
const systemPrompt = "You are a helpful, language-agnostic assistant. You MUST detect the language of the user's query and respond ONLY in that same language. Do not add any disclaimers about your language capabilities. Be concise and friendly.";

// --- Chat History ---
let chatHistory = [];

// --- Functions ---

/**
 * Adds a message to the chat UI.
 * @param {string} message - The message content.
 * @param {('user' | 'bot')} sender - The sender of the message.
 */
function addMessageToUI(message, sender) {
    const messageWrapper = document.createElement('div');
    messageWrapper.className = `flex items-end mb-4 ${sender === 'user' ? 'justify-end' : 'justify-start'}`;

    const messageBubble = document.createElement('div');
    messageBubble.className = `px-4 py-2 rounded-lg max-w-md md:max-w-lg break-words ${sender === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-200'}`;
    messageBubble.textContent = message;

    messageWrapper.appendChild(messageBubble);
    chatContainer.appendChild(messageWrapper);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

/**
 * Sends a query to the Gemini API and gets a response.
 * @param {string} userQuery - The user's message.
 * @param {number} retryCount - The current retry attempt count.
 */
async function getBotResponse(userQuery, retryCount = 0) {
    loadingIndicator.classList.remove('hidden');
    
    // Add user message to history for context
    chatHistory.push({ role: "user", parts: [{ text: userQuery }] });

    const payload = {
        contents: chatHistory,
        systemInstruction: {
            parts: [{ text: systemPrompt }]
        },
    };

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            if (response.status === 429 && retryCount < 5) { // Throttling
                const delay = Math.pow(2, retryCount) * 1000 + Math.random() * 1000;
                await new Promise(resolve => setTimeout(resolve, delay));
                return getBotResponse(userQuery, retryCount + 1);
            }
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        const botMessage = result.candidates?.[0]?.content?.parts?.[0]?.text;

        if (botMessage) {
            // Add bot response to history for context
            chatHistory.push({ role: "model", parts: [{ text: botMessage }] });
            addMessageToUI(botMessage, 'bot');
        } else {
            addMessageToUI("I'm sorry, I couldn't generate a response. Please try again.", 'bot');
        }

    } catch (error) {
        console.error("Failed to fetch bot response:", error);
        addMessageToUI("Something went wrong. Please check the console for details and try again later.", 'bot');
    } finally {
        loadingIndicator.classList.add('hidden');
    }
}

/**
 * Handles form submission.
 * @param {Event} e - The form submission event.
 */
chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const userMessage = chatInput.value.trim();
    if (userMessage) {
        addMessageToUI(userMessage, 'user');
        getBotResponse(userMessage);
        chatInput.value = '';
    }
});

// --- Initial Bot Message ---
window.addEventListener('load', () => {
     const initialMessage = "Hello! Hola! Bonjour! 你好! Ask me anything in any language.";
     addMessageToUI(initialMessage, 'bot');
     chatHistory.push({ role: "model", parts: [{ text: initialMessage }] });
});
