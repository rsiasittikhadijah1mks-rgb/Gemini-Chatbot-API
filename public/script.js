document.addEventListener('DOMContentLoaded', () => {
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatBox = document.getElementById('chat-box');

    // Display initial bot message
    appendMessage({ role: 'bot', text: 'Hello! How can I help you today?' });

    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const userMessage = userInput.value.trim();
        if (!userMessage) {
            return;
        }

        // Add user message to chat box
        appendMessage({ role: 'user', text: userMessage });
        userInput.value = '';
        chatBox.scrollTop = chatBox.scrollHeight;

        // Show a temporary "Thinking..." bot message
        const thinkingMessageElement = appendMessage({ role: 'bot', text: 'Thinking...', thinking: true });
        chatBox.scrollTop = chatBox.scrollHeight;

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    conversation: [{ role: 'user', text: userMessage }],
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Failed to get response from server. Status: ${response.status}, Message: ${errorText}`);
            }

            const data = await response.json();
            
            const messageContent = thinkingMessageElement.querySelector('.message-content');

            if (data && data.result) {
                const parsedHtml = window.marked ? marked.parse(data.result) : data.result;
                messageContent.innerHTML = parsedHtml;
                thinkingMessageElement.classList.remove('thinking');
                addCopyButtons(thinkingMessageElement);
            } else {
                messageContent.textContent = 'Sorry, no response received.';
                thinkingMessageElement.classList.remove('thinking');
            }
        } catch (error) {
            console.error('Error fetching chat response:', error);
            const messageContent = thinkingMessageElement.querySelector('.message-content');
            messageContent.textContent = 'Failed to get response from the server. Please check the console for details.';
            thinkingMessageElement.classList.remove('thinking');
        } finally {
            chatBox.scrollTop = chatBox.scrollHeight;
        }
    });

    /**
     * Appends a message to the chat box.
     * @param {object} options - The message options.
     * @param {string} options.role - The role of the message sender ('user' or 'bot').
     * @param {string} options.text - The message content.
     * @param {boolean} [options.thinking=false] - Whether to show the thinking animation.
     * @returns {HTMLElement} The created message element.
     */
    function appendMessage({ role, text, thinking = false }) {
        const messageRow = document.createElement('div');
        messageRow.classList.add('message-row', `${role}-message-row`);

        const profilePic = document.createElement('div');
        profilePic.classList.add('profile-pic', `${role}-pic`);

        const messageElement = document.createElement('div');
        messageElement.classList.add('message', `${role}-message`);

        const messageContent = document.createElement('div');
        messageContent.classList.add('message-content');

        if (thinking) {
            messageElement.classList.add('thinking');
            messageContent.innerHTML = '<span>.</span><span>.</span><span>.</span>';
        } else {
            if (role === 'user') {
                messageContent.textContent = text;
            } else {
                messageContent.innerHTML = text; // Assumes trusted HTML
            }
        }

        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const timeElement = document.createElement('span');
        timeElement.classList.add('message-time');
        timeElement.textContent = timestamp;

        messageElement.appendChild(messageContent);
        messageElement.appendChild(timeElement);

        messageRow.appendChild(profilePic);
        messageRow.appendChild(messageElement);
        chatBox.appendChild(messageRow);

        if (role === 'bot' && !thinking) {
            addCopyButtons(messageElement);
        }

        return messageElement; // Still return the message bubble for the update logic
    }

    /**
     * Adds "Copy" buttons to all <pre> blocks within a given element.
     * @param {HTMLElement} parentElement - The element to search for <pre> blocks.
     */
    function addCopyButtons(parentElement) {
        const codeBlocks = parentElement.querySelectorAll('pre');
        codeBlocks.forEach(block => {
            if (block.querySelector('.copy-code-btn')) {
                return;
            }

            const button = document.createElement('button');
            button.classList.add('copy-code-btn');
            button.textContent = 'Copy';

            button.addEventListener('click', () => {
                const code = block.querySelector('code');
                const textToCopy = code ? code.innerText : block.innerText;
                navigator.clipboard.writeText(textToCopy).then(() => {
                    button.textContent = 'Copied!';
                    setTimeout(() => {
                        button.textContent = 'Copy';
                    }, 2000);
                }).catch(err => {
                    console.error('Failed to copy text: ', err);
                    button.textContent = 'Error';
                });
            });

            block.appendChild(button);
        });
    }
});