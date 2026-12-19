"use strict";

window.GAMES.unshift({
  id: "reverse", name: "Reverse Studio",
  mount(root) {
    let ctx, stream, recorder, original, reversed, player, timer, started, disposed = false;
    let busy = false, chunks = [], recordError = "";
    root.classList.add("reverse-studio");
    const status = h("p", { class: "studio-status", role: "status" }, "Record a phrase, then hear it backwards.");
    const wave = h("div", { class: "waveform", "aria-hidden": "true" });
    const bars = Array.from({ length: 40 }, (_, i) => {
      const bar = h("i");
      bar.style.height = (8 + 22 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .37))) + "px";
      wave.append(bar);
      return bar;
    });
    const icons = {
      mic: '<path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4Z"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3"/>',
      play: '<path fill="currentColor" stroke="none" d="M8 4.8a1.5 1.5 0 0 1 2.3-1.3l10 7a1.8 1.8 0 0 1 0 3l-10 7A1.5 1.5 0 0 1 8 19.2Z"/>',
      reverse: '<path fill="currentColor" stroke="none" d="M16 4.8a1.5 1.5 0 0 0-2.3-1.3l-10 7a1.8 1.8 0 0 0 0 3l10 7a1.5 1.5 0 0 0 2.3-1.3Z"/>',
      stop: '<rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor" stroke="none"/>'
    };
    function icon(name) {
      const span = h("span", { class: "control-icon", "aria-hidden": "true" });
      span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
      return span;
    }
    function control(kind, symbol, label) {
      return h("button", { class: "studio-control " + kind }, icon(symbol), h("span", {}, label));
    }
    const record = control("record", "mic", "Start Recording");
    const play = control("original", "play", "Play Recorded");
    const reverse = control("reversed", "reverse", "Play Reverse");
    const save = h("button", { class: "btn", disabled: true }, "Save reversed audio");
    const file = h("input", { type: "file", accept: "audio/*", hidden: true });
    const load = h("button", { class: "btn", onclick: () => file.click() }, "Import audio");
    root.append(h("div", { class: "studio-controls" }, record, play, reverse), status);
    status.classList.add("sr-only");

    function audio() {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      return ctx;
    }
    function stopPlayback() {
      if (player) { const p = player; player = null; p.onended = null; try { p.stop(); } catch (_) {} p.disconnect(); }
    }
    function refresh() {
      const recording = recorder && recorder.state === "recording";
      record.disabled = busy;
      play.disabled = reverse.disabled = save.disabled = !original || busy || recording;
      load.disabled = busy || recording;
      root.classList.toggle("is-recording", !!recording);
      record.replaceChildren(icon(recording ? "stop" : "mic"), h("span", {}, recording ? "Stop Recording" : recordError || "Start Recording"));
    }
    async function adopt(blob) {
      const context = audio();
      const decoded = await context.decodeAudioData(await blob.arrayBuffer());
      if (disposed) return;
      const rev = context.createBuffer(decoded.numberOfChannels, decoded.length, decoded.sampleRate);
      for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
        rev.getChannelData(ch).set(decoded.getChannelData(ch).slice().reverse());
      }
      original = decoded; reversed = rev;
      bars.forEach((bar, i) => {
        const samples = decoded.getChannelData(0);
        const start = Math.floor(i * samples.length / bars.length);
        const end = Math.floor((i + 1) * samples.length / bars.length);
        let peak = 0;
        for (let j = start; j < end; j++) peak = Math.max(peak, Math.abs(samples[j]));
        bar.style.height = (5 + Math.min(1, peak * 2.5) * 32) + "px";
      });
      status.textContent = "Audio ready · " + decoded.duration.toFixed(1) + " seconds";
    }
    record.addEventListener("click", async () => {
      if (recorder && recorder.state === "recording") { recorder.stop(); return; }
      recordError = "";
      stopPlayback();
      busy = true; refresh();
      try {
        if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error("Microphone recording requires a supported browser and HTTPS or localhost.");
        audio();
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (disposed) { stream.getTracks().forEach(t => t.stop()); return; }
        recorder = new MediaRecorder(stream);
        chunks = [];
        recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        recorder.onstop = async () => {
          sound.capture(false);
          clearInterval(timer);
          stream.getTracks().forEach(t => t.stop());
          if (disposed) return;
          busy = true; refresh();
          try { await adopt(new Blob(chunks, { type: recorder.mimeType })); }
          catch (_) { status.textContent = "Could not decode the recording. Please try again."; }
          finally { busy = false; if (!disposed) refresh(); }
        };
        sound.capture(true);
        recorder.start(); started = Date.now();
        timer = setInterval(() => {
          const seconds = Math.floor((Date.now() - started) / 1000);
          status.textContent = "Recording · " + seconds + "s / 60s";
          if (seconds >= 60 && recorder.state === "recording") recorder.stop();
        }, 250);
        status.textContent = "Recording · 0s / 60s";
      } catch (err) {
        sound.capture(false);
        if (stream) stream.getTracks().forEach(t => t.stop());
        recordError = "Microphone unavailable · Retry";
        status.textContent = err.name === "NotAllowedError" ? "Microphone access was denied. Allow it in your browser to record." : err.message;
      } finally { busy = false; if (!disposed) refresh(); }
    });
    async function listen(buffer, label) {
      if (!buffer) return;
      try {
        stopPlayback();
        const context = audio(); await context.resume();
        if (disposed) return;
        const p = context.createBufferSource(); player = p; p.buffer = buffer; p.connect(audioOutput(context));
        status.textContent = "Playing " + label;
        p.onended = () => { p.disconnect(); if (player === p) { player = null; status.textContent = "Audio ready · " + original.duration.toFixed(1) + " seconds"; } };
        p.start();
      } catch (_) { status.textContent = "Playback could not start."; }
    }
    play.onclick = () => listen(original, "recording");
    reverse.onclick = () => listen(reversed, "reversed audio");
    file.onchange = async () => {
      const selected = file.files[0]; if (!selected) return;
      stopPlayback(); busy = true; refresh();
      try { await adopt(selected); } catch (_) { status.textContent = "This audio file could not be decoded."; }
      finally { file.value = ""; busy = false; if (!disposed) refresh(); }
    };
    save.onclick = () => {
      if (!reversed) return;
      const channels = reversed.numberOfChannels, length = reversed.length;
      const bytes = new ArrayBuffer(44 + length * channels * 2), v = new DataView(bytes);
      const str = (offset, value) => { for (let i = 0; i < value.length; i++) v.setUint8(offset + i, value.charCodeAt(i)); };
      str(0, "RIFF"); v.setUint32(4, bytes.byteLength - 8, true); str(8, "WAVE"); str(12, "fmt ");
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, channels, true);
      v.setUint32(24, reversed.sampleRate, true); v.setUint32(28, reversed.sampleRate * channels * 2, true);
      v.setUint16(32, channels * 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, length * channels * 2, true);
      const data = Array.from({ length: channels }, (_, ch) => reversed.getChannelData(ch));
      let offset = 44;
      for (let i = 0; i < length; i++) for (let ch = 0; ch < channels; ch++) {
        const sample = Math.max(-1, Math.min(1, data[ch][i]));
        v.setInt16(offset, sample < 0 ? sample * 32768 : sample * 32767, true); offset += 2;
      }
      const url = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
      h("a", { href: url, download: "reverse-studio.wav" }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    };
    refresh();
    return { pause() {
      stopPlayback();
      if (recorder && recorder.state === "recording") recorder.stop();
    }, settings: [load, save, file], destroy() {
      disposed = true; sound.capture(false); clearInterval(timer); stopPlayback();
      if (recorder && recorder.state === "recording") recorder.stop();
      if (stream) stream.getTracks().forEach(t => t.stop());
      if (ctx) ctx.close().catch(() => {});
    } };
  }
});
