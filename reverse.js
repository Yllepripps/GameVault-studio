"use strict";

window.GAMES.unshift({
  id: "reverse", name: "Reverse Studio",
  mount(root) {
    let ctx, stream, recorder, original, reversed, player, timer, started, disposed = false, reverseRate=.85;
    let generation=0,playRequest=0;
    const preparedAudio=new Map();
    let busy = false, chunks = [], recordError = "";
    // Warm microphone: the stream is requested as soon as the studio opens and
    // is kept briefly between clips, so tapping "Start Recording" captures on
    // the same tap instead of waiting for the mic to spin up every time.
    let warmStream=null, warmPromise=null, pendingStart=false, paused=false, warmTimer=0;
    const warmLinger=3500;
    function leaseStream(s){
      clearTimeout(warmTimer);warmTimer=0;
      if(!liveStream(s)||disposed||paused){releaseStream(s);return;}
      warmStream=s;
      warmTimer=setTimeout(()=>{
        warmTimer=0;
        if(warmStream===s&&!recorder){releaseStream(s);warmStream=null;}
      },warmLinger);
    }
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
    const speed=h("input",{type:"range",min:"75",max:"110",step:"5",value:"85","aria-label":"Reverse playback speed"});
    const speedLabel=h("span",{},"Reverse speed · 85%");
    const speedControl=h("label",{class:"reverse-speed"},speedLabel,speed);
    speed.oninput=()=>{reverseRate=Number(speed.value)/100;speedLabel.textContent="Reverse speed · "+speed.value+"%";};
    root.append(h("div", { class: "studio-controls" }, record, play, reverse), status);
    status.classList.add("sr-only");

    function audio() {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      return ctx;
    }
    function liveStream(s){
      return !!s&&s.getTracks&&s.getTracks().some(t=>t.readyState!=="ended");
    }
    function releaseStream(s){
      if(!s)return;
      try{s.getTracks().forEach(t=>{try{t.stop();}catch(_){}});}catch(_){}
    }
    function ensureStream(){
      if(liveStream(warmStream))return Promise.resolve(warmStream);
      warmStream=null;
      if(warmPromise)return warmPromise;
      if(typeof navigator==="undefined"||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)
        return Promise.reject(new Error("Microphone recording requires a supported browser and HTTPS or localhost."));
      const request=navigator.mediaDevices.getUserMedia({audio:{
        echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1
      }}).then(s=>{
        if(warmPromise===request)warmPromise=null;
        if(disposed||paused){releaseStream(s);return null;}
        warmStream=s;
        // Tracks can end when a call arrives or the OS revokes the mic.
        s.getTracks().forEach(t=>{t.addEventListener&&t.addEventListener("ended",()=>{if(warmStream===s)warmStream=null;});});
        if(pendingStart){pendingStart=false;if(!beginRecording(s)&&!disposed)recordFailure(new Error("Could not start the microphone."));}
        return s;
      },err=>{
        if(warmPromise===request)warmPromise=null;
        pendingStart=false;
        throw err;
      });
      warmPromise=request;
      return request;
    }
    function prewarm(){
      if(disposed||paused||recorder||warmStream)return;
      ensureStream().catch(()=>{});
    }
    function beginRecording(s){
      if(disposed||recorder||!liveStream(s))return false;
      clearTimeout(warmTimer);warmTimer=0;
      warmStream=null;
      stream=s;
      chunks=[];
      recordError="";
      busy=false;
      try{ recorder=new MediaRecorder(s); }
      catch(_){ stream=null; releaseStream(s); recorder=null; prewarm(); return false; }
      recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
      recorder.onstop=()=>{
        sound.capture(false);
        clearInterval(timer);
        const used=stream;stream=null;
        // Reuse the open mic for the next take; it is released after a short
        // idle spell (or immediately when the game pauses).
        leaseStream(used);
        if(disposed)return;
        busy=true;refresh();
        Promise.resolve().then(async()=>{
          try{ await adopt(new Blob(chunks,{type:recorder.mimeType})); }
          catch(_){ status.textContent="Could not decode the recording. Please try again."; }
          finally{ recorder=null; chunks=[]; busy=false; if(!disposed){refresh();prewarm();} }
        });
      };
      try{
        // Timeslice keeps memory bounded on phones and flushes chunks steadily.
        try{ recorder.start(250); }catch(_){ recorder.start(); }
      }catch(_){ recorder=null; releaseStream(s); stream=null; prewarm(); return false; }
      sound.capture(true);
      started=Date.now();
      timer=setInterval(()=>{
        const seconds=Math.floor((Date.now()-started)/1000);
        status.textContent="Recording · "+seconds+"s / 60s";
        if(seconds>=60&&recorder&&recorder.state==="recording")recorder.stop();
      },250);
      status.textContent="Recording · 0s / 60s";
      refresh();
      return true;
    }
    // Kept for compatibility with the audio test harness and older handlers.
    async function startWarm(){
      const s=await ensureStream();
      if(s&&!recorder)beginRecording(s);
    }
    function stopPlayback() {
      playRequest++;
      if (player) { const p = player; player = null; p.onended = null; try { p.stop(); } catch (_) {} p.disconnect(); }
    }
    function prepare(rate){
      if(preparedAudio.has(rate))return preparedAudio.get(rate);
      const version=generation,buffer=reversed;
      if(preparedAudio.size>=2)preparedAudio.delete(preparedAudio.keys().next().value);
      const job=stretchSpeech(audio(),buffer,rate,()=>!disposed&&version===generation)
        .catch(()=>buffer);
      preparedAudio.set(rate,job);return job;
    }
    function refresh() {
      const recording = !!(recorder && recorder.state === "recording");
      record.disabled = busy;
      play.disabled = reverse.disabled = save.disabled = !original || busy || recording;
      load.disabled = busy || recording;
      root.classList.toggle("is-recording", !!recording);
      root.classList.toggle("is-starting", !!pendingStart && !recording);
      const label = recording ? "Stop Recording" : pendingStart ? "Starting microphone…" : (recordError || "Start Recording");
      record.replaceChildren(icon(recording ? "stop" : "mic"), h("span", {}, label));
    }
    async function adopt(blob) {
      const context = audio();
      const decoded = await context.decodeAudioData(await blob.arrayBuffer());
      if (disposed) return;
      if(decoded.duration>60)throw new Error("Audio must be 60 seconds or shorter.");
      // Silent guards keep the first and last phonemes away from playback boundaries.
      const pad=Math.round(decoded.sampleRate*.12);
      const rev = context.createBuffer(decoded.numberOfChannels, decoded.length+2*pad, decoded.sampleRate);
      for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
        const out=rev.getChannelData(ch),src=decoded.getChannelData(ch);
        const fade=src.length>decoded.sampleRate*.02?Math.round(decoded.sampleRate*.002):0;
        for(let i=0;i<src.length;i++){
          const gain=fade?Math.min(1,(i+1)/fade,(src.length-i)/fade):1;
          out[pad+i]=src[src.length-1-i]*gain;
        }
      }
      original = decoded; reversed = rev;generation++;preparedAudio.clear();
      prepare(reverseRate);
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
    function recordFailure(err){
      pendingStart=false;
      sound.capture(false);
      recordError="Microphone unavailable · Retry";
      status.textContent=err&&err.name==="NotAllowedError"?"Microphone access was denied. Allow it in your browser to record.":(err&&err.message)||"Microphone unavailable.";
      if(!disposed)refresh();
    }
    function toggleRecord(){
      if(recorder&&recorder.state==="recording"){
        // Stop on the same tap; keep the button responsive until onstop runs.
        try{recorder.stop();}catch(_){}
        return;
      }
      if(busy||pendingStart||disposed)return;
      recordError="";
      stopPlayback();
      // Immediate feedback, even while the microphone is still waking up.
      sound.play("click",{level:.28,ui:true});
      // Fast path: the pre-warmed stream is ready, so capture starts right here.
      if(liveStream(warmStream)){
        if(beginRecording(warmStream))return;
      }
      pendingStart=true;
      refresh();
      ensureStream().then(s=>{
        if(!s)return;
        if(pendingStart&&!recorder&&!disposed){
          pendingStart=false;
          if(!beginRecording(s))recordFailure(new Error("Could not start the microphone."));
        }
      }).catch(recordFailure);
    }
    // Pointer-down gives immediate feedback on touch. Keyboard activation uses click.
    record.addEventListener("pointerdown",e=>{if(e.button===0)toggleRecord();});
    record.addEventListener("click",e=>{if(!e.detail)toggleRecord();});
    // Ask for the mic early; failures stay silent until the user taps Record.
    prewarm();
    async function listen(buffer, label) {
      if (!buffer) return;
      try {
        stopPlayback();
        const request=playRequest,rate=reverseRate;
        const context = audio(); await context.resume();
        if (disposed||request!==playRequest) return;
        let output=buffer;
        if(label==="reversed audio"){
          status.textContent="Preparing reversed audio…";
          output=await prepare(rate);
          if(!output||disposed||request!==playRequest)return;
        }
        const p = context.createBufferSource(); player = p; p.buffer = output;
        if(label==="reversed audio"&&output===buffer)p.playbackRate.value=rate;
        p.connect(audioOutput(context));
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
      try {
        if(selected.size>30*1024*1024)throw new Error("Choose an audio file smaller than 30 MB.");
        await adopt(selected);
      } catch (err) { status.textContent = err.message||"This audio file could not be decoded."; }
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
      paused=true;pendingStart=false;
      clearTimeout(warmTimer);warmTimer=0;
      stopPlayback();
      if (recorder && recorder.state === "recording") recorder.stop();
      // Release the warm mic while paused, then re-arm when the studio returns.
      if(warmStream){releaseStream(warmStream);warmStream=null;}
      warmPromise=null;
      refresh();
      setTimeout(()=>{if(!disposed){paused=false;prewarm();}},0);
    }, settings: [load, save, file, speedControl], destroy() {
      disposed = true;paused=true;pendingStart=false;generation++;preparedAudio.clear();sound.capture(false);clearInterval(timer);stopPlayback();
      clearTimeout(warmTimer);warmTimer=0;
      if (recorder && recorder.state === "recording") recorder.stop();
      if (stream) { releaseStream(stream); stream = null; }
      if (warmStream) { releaseStream(warmStream); warmStream = null; }
      warmPromise=null;
      if (ctx) ctx.close().catch(() => {});
    } };
  }
});
