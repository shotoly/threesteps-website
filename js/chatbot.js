/**
 * ThreeSteps Customer Care™ — Streaming Chat Client
 * Connects exclusively to the relative `/api/chat` endpoint.
 */
(function () {
  'use strict';

  window.addEventListener('DOMContentLoaded', () => {
    const chatDialog = document.getElementById('chat-dialog');
    const chatMessages = document.getElementById('chat-messages');
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatSendBtn = document.getElementById('chat-send-btn');

    if (!chatDialog || !chatMessages || !chatForm || !chatInput || !chatSendBtn) {
      return;
    }

    const conversationHistory = [];
    let activeAbortController = null;

    function scrollToBottom() {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function escapeHtml(str) {
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function formatSafeMarkdown(text) {
      let safe = escapeHtml(text);
      safe = safe.replace(/`([^`\n]+)`/g, '<code>$1</code>');
      safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      safe = safe.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
      return safe;
    }

    function appendBubble(role, text) {
      const bubble = document.createElement('div');
      bubble.className = `chat-bubble chat-bubble--${role}`;
      if (role === 'assistant') {
        bubble.innerHTML = formatSafeMarkdown(text);
      } else {
        bubble.textContent = text;
      }
      chatMessages.appendChild(bubble);
      scrollToBottom();
      return bubble;
    }

    chatDialog.addEventListener('toggle', (event) => {
      if (event.newState === 'open') {
        requestAnimationFrame(() => chatInput.focus());
      }
    });

    async function sendUserMessage(rawText) {
      const text = rawText.trim();
      if (!text || activeAbortController) return;

      appendBubble('user', text);
      conversationHistory.push({ role: 'user', content: text });
      chatInput.value = '';

      const assistantBubble = document.createElement('div');
      assistantBubble.className = 'chat-bubble chat-bubble--assistant';
      const typingEl = document.createElement('span');
      typingEl.className = 'chat-typing';
      typingEl.textContent = 'Drafting response…';
      assistantBubble.appendChild(typingEl);
      chatMessages.appendChild(assistantBubble);
      scrollToBottom();

      activeAbortController = new AbortController();
      chatSendBtn.disabled = true;
      chatSendBtn.textContent = 'Sending…';

      let accumulated = '';

      try {
        const resp = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: conversationHistory }),
          signal: activeAbortController.signal
        });

        if (!resp.ok || !resp.body) {
          let errMsg = 'Support is temporarily unavailable. Please try again.';
          try {
            const errJson = await resp.json();
            if (errJson && errJson.error) errMsg = errJson.error;
          } catch {
            // Keep default message
          }
          throw new Error(errMsg);
        }

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            let packet;
            try {
              packet = JSON.parse(trimmed);
            } catch {
              continue;
            }

            if (packet.type === 'delta' && packet.content) {
              accumulated += packet.content;
              assistantBubble.innerHTML = formatSafeMarkdown(accumulated);
              scrollToBottom();
            } else if (packet.type === 'error') {
              throw new Error(packet.error || 'Connection interrupted. Please try again.');
            }
          }
        }

        const finalReply = accumulated.trim();
        if (!finalReply) {
          throw new Error('No reply received. Please try again.');
        }

        assistantBubble.innerHTML = formatSafeMarkdown(finalReply);
        conversationHistory.push({ role: 'assistant', content: finalReply });
      } catch (err) {
        assistantBubble.remove();
        conversationHistory.pop();
        appendBubble(
          'error',
          err.message || 'Support is temporarily unavailable. Please try again.'
        );
      } finally {
        activeAbortController = null;
        chatSendBtn.disabled = false;
        chatSendBtn.textContent = 'Send';
        scrollToBottom();
      }
    }

    chatForm.addEventListener('submit', (event) => {
      event.preventDefault();
      sendUserMessage(chatInput.value);
    });

    document.querySelectorAll('.chat-prompt-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const prompt = chip.getAttribute('data-prompt') || chip.textContent || '';
        sendUserMessage(prompt);
      });
    });
  });
})();
