(function () {
  var STARTER_PROMPTS = [
    'What AI agents & workflows does Subham build?',
    'Can you build an AI chatbot or voice agent for my business?',
    'What dates are available for a discovery call?',
    'Book a 30-min call with Subham'
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatReply(text) {
    var safe = escapeHtml(text);
    safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    safe = safe.replace(
      /(https?:\/\/[^\s<]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer" class="ask-link">$1</a>'
    );
    safe = safe.replace(
      /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
      '<a href="mailto:$1" class="ask-link">$1</a>'
    );
    var lines = safe.split(/\r?\n/);
    var out = [];
    var inList = false;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (/^[-*•]\s+/.test(line)) {
        if (!inList) {
          out.push('<ul class="ask-msg-list">');
          inList = true;
        }
        out.push('<li>' + line.replace(/^[-*•]\s+/, '') + '</li>');
      } else {
        if (inList) {
          out.push('</ul>');
          inList = false;
        }
        if (line.length > 0) {
          out.push('<p>' + line + '</p>');
        }
      }
    }
    if (inList) out.push('</ul>');
    return out.join('');
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onloadend = function () {
        var res = String(reader.result || '');
        var idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function injectAssistantSection() {
    if (document.getElementById('ask-subham')) return true;
    var workflows = document.getElementById('workflows');
    if (!workflows || !workflows.parentNode) return false;

    var sec = document.createElement('section');
    sec.id = 'ask-subham';
    sec.className = 'ask-sec';
    sec.setAttribute('aria-label', 'Talk or Chat with Subham AI Assistant');

    var chipsHtml = STARTER_PROMPTS.map(function (q) {
      return '<button type="button" class="ask-chip" data-ask-q="' + escapeHtml(q) + '">' + escapeHtml(q) + '</button>';
    }).join('');

    sec.innerHTML =
      '<div class="ask-wrap">' +
        '<div class="ask-grid">' +
          '<div class="ask-info">' +
            '<span class="ask-kicker">Live AI Chat &amp; Voice Agent Demo</span>' +
            '<h2 class="ask-h2">Talk or Chat to <span>Book a Discovery Call</span></h2>' +
            '<div class="ask-chips-label">Try asking</div>' +
            '<div class="ask-chips">' + chipsHtml + '</div>' +
            '<p class="ask-stack-line">Powered by Groq LLMs, Whisper v3 Turbo, and live Cal.com scheduling.</p>' +
          '</div>' +

          '<div class="ask-bezel">' +
            '<div class="ask-card">' +
              '<div class="ask-card__head">' +
                '<div class="ask-head-left">' +
                  '<span class="ask-dot-badge" aria-hidden="true">sd.</span>' +
                  '<span class="ask-head-title">Chat with Ava</span>' +
                '</div>' +
                '<button type="button" class="ask-reset-btn" id="askClearBtn" title="Clear chat" aria-label="Clear chat">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>' +
                '</button>' +
              '</div>' +

              '<div class="ask-talk-row">' +
                '<button type="button" class="ask-talk-pill" id="askTalkPill" aria-pressed="false">' +
                  '<span class="ask-orb" id="askOrb" aria-hidden="true"></span>' +
                  '<svg class="ask-pill-mic" id="askPillMic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>' +
                  '<span class="ask-pill-label" id="askPillLabel">Tap to Talk</span>' +
                '</button>' +
              '</div>' +

              '<div class="ask-feed" id="askFeed" aria-live="polite"></div>' +

              '<form class="ask-composer-wrap" id="askForm">' +
                '<div class="ask-composer">' +
                  '<input type="text" class="ask-input" id="askInput" placeholder="Type a message..." autocomplete="off" maxlength="600" />' +
                  '<button type="button" class="ask-inline-mic" id="askMicBtn" title="Start or stop voice" aria-label="Start or stop voice">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>' +
                  '</button>' +
                  '<button type="submit" class="ask-send-btn" id="askSendBtn" aria-label="Send message">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>' +
                  '</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    // Move the running tool-logos marquee cleanly above Section 2 (directly after the Hero)
    var marquee = workflows.querySelector('.tools-marquee');
    if (marquee) {
      var marqueeBand = document.createElement('div');
      marqueeBand.className = 'ask-marquee-band';
      marqueeBand.appendChild(marquee);
      workflows.parentNode.insertBefore(marqueeBand, workflows);
    }

    workflows.parentNode.insertBefore(sec, workflows);
    wireAssistant();
    return true;
  }

  function wireAssistant() {
    var feed = document.getElementById('askFeed');
    var form = document.getElementById('askForm');
    var input = document.getElementById('askInput');
    var sendBtn = document.getElementById('askSendBtn');
    var micBtn = document.getElementById('askMicBtn');
    var talkPill = document.getElementById('askTalkPill');
    var pillLabel = document.getElementById('askPillLabel');
    var clearBtn = document.getElementById('askClearBtn');

    var history = [];
    var busy = false;
    var talkActive = false;
    var isSpeaking = false;
    var currentSpokenPlain = '';
    var lastSpokenPlain = '';
    var speakStartedAt = 0;
    var speakEndedAt = 0;
    var typingCancel = null;

    // Live SpeechRecognition state (stays open until user clicks Stop)
    var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    var recognition = null;
    var recRunning = false;
    var liveBuffer = '';
    var liveInterim = '';
    var silenceTimer = null;
    var liveBubbleEl = null;

    // Fallback MediaRecorder for browsers without SpeechRecognition
    var mediaRecorder = null;
    var audioChunks = [];
    var activeStream = null;

    var WELCOME = 'Hi! I\'m Ava, an AI assistant and live demo of the chatbots Subham builds. What can I help you with today?';

    function setPillState(mode) {
      talkPill.classList.remove('is-listening', 'is-thinking', 'is-speaking');
      micBtn.classList.remove('is-active');

      if (!talkActive) {
        talkPill.setAttribute('aria-pressed', 'false');
        pillLabel.textContent = 'Tap to Talk';
        return;
      }

      talkPill.setAttribute('aria-pressed', 'true');
      micBtn.classList.add('is-active');

      if (mode === 'thinking') {
        talkPill.classList.add('is-thinking');
        pillLabel.textContent = 'Thinking... Stop Mic';
      } else if (mode === 'speaking') {
        talkPill.classList.add('is-speaking');
        pillLabel.textContent = 'Speaking... Stop Mic';
      } else {
        talkPill.classList.add('is-listening');
        pillLabel.textContent = 'Listening... Stop Mic';
      }
    }

    function scrollToBottom() {
      feed.scrollTop = feed.scrollHeight;
    }

    function appendMessage(role, content, extraClass) {
      var row = document.createElement('div');
      row.className = 'ask-msg ask-msg--' + role + (extraClass ? ' ' + extraClass : '');

      if (role === 'assistant') {
        var av = document.createElement('span');
        av.className = 'ask-msg-avatar';
        av.setAttribute('aria-hidden', 'true');
        av.textContent = 'sd.';
        row.appendChild(av);
      }

      var bubble = document.createElement('div');
      bubble.className = 'ask-bubble';
      bubble.innerHTML = formatReply(content);
      row.appendChild(bubble);
      feed.appendChild(row);
      scrollToBottom();
      return row;
    }

    function updateLiveSpeechBubble(text) {
      var clean = String(text || '').trim();
      if (!clean) {
        removeLiveSpeechBubble();
        return;
      }
      if (!liveBubbleEl) {
        liveBubbleEl = appendMessage('user', clean, 'is-live-transcript');
      } else {
        var b = liveBubbleEl.querySelector('.ask-bubble');
        if (b) b.innerHTML = formatReply(clean);
        scrollToBottom();
      }
    }

    function removeLiveSpeechBubble() {
      if (liveBubbleEl && liveBubbleEl.parentNode) {
        liveBubbleEl.parentNode.removeChild(liveBubbleEl);
      }
      liveBubbleEl = null;
    }

    function cancelTyping() {
      if (typingCancel) {
        typingCancel();
        typingCancel = null;
      }
    }

    function streamAssistantMessage(fullText) {
      return new Promise(function (resolve) {
        cancelTyping();
        var row = appendMessage('assistant', '', 'is-streaming');
        var bubble = row.querySelector('.ask-bubble');
        var total = fullText.length;
        var pos = 0;
        var timer = null;
        var done = false;

        function finish(snapFull) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          typingCancel = null;
          row.classList.remove('is-streaming');
          if (snapFull && bubble) {
            bubble.innerHTML = formatReply(fullText);
          }
          scrollToBottom();
          resolve(row);
        }

        typingCancel = function () {
          finish(true);
        };

        function step() {
          if (done) return;
          // Type 2-4 characters per tick for natural, readable ChatGPT-like cadence (~3-4s per reply)
          var chunk = total > 420 ? 4 : total > 240 ? 3 : 2;
          pos = Math.min(total, pos + chunk);
          var slice = fullText.slice(0, pos);
          if (bubble) {
            bubble.innerHTML = formatReply(slice) + (pos < total ? '<span class="ask-caret" aria-hidden="true"></span>' : '');
          }
          scrollToBottom();

          if (pos >= total) {
            finish(true);
            return;
          }

          var lastChar = slice.charAt(slice.length - 1);
          var delay = lastChar === '\n' ? 70 : /[.!?]/.test(lastChar) ? 55 : lastChar === ',' ? 30 : 18;
          timer = setTimeout(step, delay);
        }

        step();
      });
    }

    function renderWelcome() {
      cancelTyping();
      feed.innerHTML = '';
      history = [];
      removeLiveSpeechBubble();
      // Spacer pushes initial greeting cleanly toward bottom like minimalist chat UI
      var spacer = document.createElement('div');
      spacer.className = 'ask-feed-spacer';
      feed.appendChild(spacer);
      appendMessage('assistant', WELCOME);
    }

    function stripForSpeech(text) {
      return String(text || '')
        // Strip all Unicode emojis & pictographs so voice never reads emoji names aloud
        .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, ' ')
        .replace(/\p{Extended_Pictographic}/gu, ' ')
        .replace(/\*\*/g, '')
        .replace(/https?:\/\/[^\s]+/g, 'the link shown on screen')
        .replace(/^[\s]*[-*•]\s*/gm, '')
        .replace(/[#*_`]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    var STOP_WORDS = {
      the: 1, of: 1, on: 1, in: 1, at: 1, to: 1, is: 1, are: 1, a: 1, an: 1,
      for: 1, and: 1, or: 1, it: 1, its: 1, be: 1, that: 1, this: 1, with: 1,
      you: 1, your: 1, we: 1, here: 1, there: 1, one: 1, these: 1, those: 1
    };

    var BARGE_IN_COMMANDS = /^(stop|wait|hold on|hold|pause|hey|ava|excuse me|actually|cancel|never mind|skip)$/i;

    function normalizeWords(str) {
      return String(str || '')
        .toLowerCase()
        .replace(/(\d+)(st|nd|rd|th)\b/g, '$1')
        .replace(/\bp\.?\s*m\.?\b/g, 'pm')
        .replace(/\ba\.?\s*m\.?\b/g, 'am')
        .replace(/\b(isd|emis|isdt)\b/g, 'ist')
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(function (w) { return w.length > 1 && !STOP_WORDS[w]; });
    }

    function looksLikeOwnEcho(heardText) {
      var refText = currentSpokenPlain || (Date.now() - speakEndedAt < 2000 ? lastSpokenPlain : '');
      if (!refText) return false;
      var heardWords = normalizeWords(heardText);
      if (heardWords.length === 0) return true;
      var refWords = normalizeWords(refText);
      if (refWords.length === 0) return false;

      var matches = 0;
      for (var i = 0; i < heardWords.length; i++) {
        var hw = heardWords[i];
        var hStem = hw.length >= 4 ? hw.slice(0, 4) : hw;
        for (var j = 0; j < refWords.length; j++) {
          var rw = refWords[j];
          if (rw === hw || (hStem.length >= 4 && rw.indexOf(hStem) === 0)) {
            matches++;
            break;
          }
        }
      }
      // If >= 40% of heard words match what Ava is speaking (or just spoke), treat as speaker echo
      return matches / heardWords.length >= 0.4;
    }

    function stopSpeechPlayback() {
      if (currentSpokenPlain) {
        lastSpokenPlain = currentSpokenPlain;
        speakEndedAt = Date.now();
      }
      isSpeaking = false;
      currentSpokenPlain = '';
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }

    function pauseRecognition() {
      clearTimeout(silenceTimer);
      if (recognition && recRunning) {
        try { recognition.abort(); } catch (e) {}
      }
      recRunning = false;
    }

    function resumeRecognitionIfTalkActive() {
      if (!talkActive || busy) return;
      if (SpeechRec) {
        startContinuousRecognition();
      } else if (!isSpeaking) {
        setPillState('listening');
      }
    }

    function speakReply(text, onDone) {
      if (!('speechSynthesis' in window)) {
        if (onDone) onDone();
        return;
      }
      stopSpeechPlayback();

      var plain = stripForSpeech(text);
      if (!plain) {
        if (onDone) onDone();
        return;
      }

      currentSpokenPlain = plain;
      speakStartedAt = Date.now();

      var utter = new SpeechSynthesisUtterance(plain);
      var voices = window.speechSynthesis.getVoices() || [];
      var preferred =
        voices.find(function (v) { return /en-IN/i.test(v.lang) && /Google|Natural|Microsoft/i.test(v.name); }) ||
        voices.find(function (v) { return /en-(US|GB)/i.test(v.lang) && /Google|Natural|Aria|Jenny|Samantha/i.test(v.name); }) ||
        voices.find(function (v) { return /^en/i.test(v.lang); });
      if (preferred) utter.voice = preferred;
      utter.rate = 1.04;

      isSpeaking = true;
      setPillState('speaking');

      // Keep mic listening during speech for true hands-free mid-sentence barge-in (exact original behavior)
      if (talkActive && SpeechRec) {
        setTimeout(function () {
          if (talkActive && isSpeaking && !recRunning) {
            startContinuousRecognition();
          }
        }, 320);
      }

      var finished = false;
      function finish() {
        if (finished) return;
        finished = true;
        if (currentSpokenPlain) {
          lastSpokenPlain = currentSpokenPlain;
          speakEndedAt = Date.now();
        }
        isSpeaking = false;
        currentSpokenPlain = '';
        if (talkActive && !busy) {
          setPillState('listening');
          if (SpeechRec && !recRunning) {
            setTimeout(startContinuousRecognition, 180);
          }
        } else if (!talkActive) {
          setPillState('idle');
        }
        if (onDone) onDone();
      }

      utter.onend = finish;
      utter.onerror = finish;
      window.speechSynthesis.speak(utter);
    }

    async function sendQuestion(text, shouldSpeak) {
      var trimmed = String(text || '').trim();
      if (!trimmed || busy) return;

      busy = true;
      clearTimeout(silenceTimer);
      pauseRecognition();
      stopSpeechPlayback();
      removeLiveSpeechBubble();
      liveBuffer = '';
      liveInterim = '';
      input.value = '';
      sendBtn.disabled = true;

      appendMessage('user', trimmed);
      history.push({ role: 'user', content: trimmed });

      var thinkingRow = appendMessage('assistant', 'Thinking...', 'is-thinking');
      if (talkActive) setPillState('thinking');

      try {
        var res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: history })
        });
        var data = await res.json();
        if (thinkingRow.parentNode) thinkingRow.parentNode.removeChild(thinkingRow);

        if (!res.ok) {
          var errMsg = (data && data.error) || 'Could not reach the assistant right now. Please try again.';
          appendMessage('assistant', errMsg, 'is-error');
          history.pop();
          busy = false;
          sendBtn.disabled = false;
          if (talkActive) {
            setPillState('listening');
            setTimeout(resumeRecognitionIfTalkActive, 400);
          }
          return;
        }

        var reply = data.reply || 'Sorry, I could not answer that.';
        history.push({ role: 'assistant', content: reply });
        busy = false;
        sendBtn.disabled = false;

        if (shouldSpeak || talkActive) {
          // Speak while streaming text live on screen; busy=false allows immediate mid-speech barge-in
          speakReply(reply);
          await streamAssistantMessage(reply);
        } else {
          await streamAssistantMessage(reply);
          input.focus();
        }
      } catch (err) {
        if (thinkingRow.parentNode) thinkingRow.parentNode.removeChild(thinkingRow);
        appendMessage('assistant', 'Connection issue. Please try again.', 'is-error');
        history.pop();
        busy = false;
        sendBtn.disabled = false;
        if (talkActive) {
          setPillState('listening');
          setTimeout(resumeRecognitionIfTalkActive, 500);
        }
      }
    }

    function flushLiveSpeech() {
      clearTimeout(silenceTimer);
      var combined = (liveBuffer + ' ' + liveInterim).trim();
      if (combined && !busy) {
        sendQuestion(combined, true);
      }
    }

    function startContinuousRecognition() {
      if (!SpeechRec || !talkActive || busy) return;

      if (!recognition) {
        recognition = new SpeechRec();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-IN';

        recognition.onstart = function () {
          recRunning = true;
          if (talkActive && !busy && !isSpeaking) setPillState('listening');
        };

        recognition.onresult = function (event) {
          if (!talkActive || busy) return;
          var finalPart = '';
          var interimPart = '';

          for (var i = event.resultIndex; i < event.results.length; i++) {
            var res = event.results[i];
            if (res.isFinal) {
              finalPart += res[0].transcript + ' ';
            } else {
              interimPart += res[0].transcript;
            }
          }

          var rawCandidate = (finalPart + ' ' + interimPart).trim();
          if (!rawCandidate) return;

          // True hands-free mid-sentence barge-in: if Ava is speaking and user speaks mid-way, stop Ava immediately
          if (isSpeaking) {
            if (Date.now() - speakStartedAt < 450) return;
            if (looksLikeOwnEcho(rawCandidate)) return;
            stopSpeechPlayback();
            cancelTyping();
            liveBuffer = '';
            liveInterim = '';
            setPillState('listening');
          } else if (Date.now() - speakEndedAt < 2000 && looksLikeOwnEcho(rawCandidate)) {
            // Drop delayed Chrome transcription of Ava's closing words right after utter.onend
            return;
          }

          if (finalPart) {
            liveBuffer = (liveBuffer + ' ' + finalPart).trim();
          }
          liveInterim = interimPart.trim();

          var display = (liveBuffer + ' ' + liveInterim).trim();
          if (display) {
            updateLiveSpeechBubble(display);
            input.value = display;
            clearTimeout(silenceTimer);
            // Auto-send ~1.15s after user pauses speaking
            silenceTimer = setTimeout(flushLiveSpeech, 1150);
          }
        };

        recognition.onerror = function (event) {
          recRunning = false;
          if (!talkActive) return;
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            stopTalkMode();
            appendMessage('assistant', 'Microphone permission was blocked. Allow mic access in your browser to talk, or type below.', 'is-error');
            return;
          }
          if (talkActive && !busy) {
            setTimeout(startContinuousRecognition, 300);
          }
        };

        recognition.onend = function () {
          recRunning = false;
          var pending = (liveBuffer + ' ' + liveInterim).trim();
          if (talkActive && !busy && !isSpeaking && pending) {
            flushLiveSpeech();
            return;
          }
          if (talkActive && !busy) {
            setTimeout(startContinuousRecognition, 220);
          }
        };
      }

      if (!recRunning) {
        try {
          recognition.start();
        } catch (e) {}
      }
    }

    // Fallback for browsers without SpeechRecognition (uses Groq Whisper /api/transcribe)
    async function startWhisperFallback() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
        stopTalkMode();
        appendMessage('assistant', 'Voice input is not supported in this browser. Please type your question below.', 'is-error');
        return;
      }
      try {
        activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        var mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
        mediaRecorder = mime ? new MediaRecorder(activeStream, { mimeType: mime }) : new MediaRecorder(activeStream);
        audioChunks = [];
        setPillState('listening');

        mediaRecorder.ondataavailable = function (e) {
          if (e.data && e.data.size > 0) audioChunks.push(e.data);
        };

        mediaRecorder.onstop = async function () {
          var finalMime = (mediaRecorder && mediaRecorder.mimeType) || 'audio/webm';
          if (activeStream) {
            activeStream.getTracks().forEach(function (t) { t.stop(); });
            activeStream = null;
          }
          if (!audioChunks.length) return;
          var blob = new Blob(audioChunks, { type: finalMime });
          if (blob.size < 800) return;

          setPillState('thinking');
          try {
            var base64 = await blobToBase64(blob);
            var res = await fetch('/api/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64, mimeType: finalMime.split(';')[0] })
            });
            var data = await res.json();
            if (res.ok && data.text) {
              await sendQuestion(data.text, true);
            }
          } catch (e) {}
        };
        mediaRecorder.start();
      } catch (e) {
        stopTalkMode();
        appendMessage('assistant', 'Microphone permission was blocked. Please allow mic access or type below.', 'is-error');
      }
    }

    function startTalkMode() {
      talkActive = true;
      liveBuffer = '';
      liveInterim = '';
      setPillState('listening');
      if (SpeechRec) {
        startContinuousRecognition();
      } else {
        startWhisperFallback();
      }
    }

    function stopTalkMode() {
      talkActive = false;
      clearTimeout(silenceTimer);
      pauseRecognition();
      stopSpeechPlayback();
      removeLiveSpeechBubble();
      liveBuffer = '';
      liveInterim = '';
      input.value = '';
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        try { mediaRecorder.stop(); } catch (e) {}
      }
      if (activeStream) {
        activeStream.getTracks().forEach(function (t) { t.stop(); });
        activeStream = null;
      }
      setPillState('idle');
    }

    function toggleTalkMode() {
      if (talkActive) {
        stopTalkMode();
      } else {
        startTalkMode();
      }
    }

    talkPill.addEventListener('click', toggleTalkMode);
    micBtn.addEventListener('click', toggleTalkMode);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      sendQuestion(input.value, talkActive);
    });

    clearBtn.addEventListener('click', function () {
      stopTalkMode();
      renderWelcome();
    });

    var chips = document.querySelectorAll('[data-ask-q]');
    chips.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = btn.getAttribute('data-ask-q');
        sendQuestion(q, talkActive);
      });
    });

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }

    renderWelcome();
  }

  if (!injectAssistantSection()) {
    var obs = new MutationObserver(function () {
      if (injectAssistantSection()) obs.disconnect();
    });
    obs.observe(document.getElementById('root'), { childList: true, subtree: true });
  }
})();
