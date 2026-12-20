"use strict";

// Pitch-preserving time stretch used by Reverse Studio.
//
// Reversed speech is much harder to follow than forward speech, so it is
// played slightly slower without lowering the pitch. This is WSOLA
// (waveform-similarity overlap-add): output frames are written at a fixed
// synthesis hop while the read head advances at a slower analysis pace. Each
// new frame is nudged a few milliseconds to line up with the natural
// continuation of the previous frame, so the overlap never cancels or leaves a
// hole (the old version let the read position drift, which is what made the
// reversed clip sound like it was cutting out).
//
// Hann windows with 50% overlap sum back to one, and a shared offset is used
// for every channel so stereo stays phase-aligned.
async function stretchSpeech(context,input,rate,isCurrent=()=>true){
  if(rate===1||input.length<input.sampleRate*.3)return input;
  const sr=input.sampleRate,channels=input.numberOfChannels,srcLength=input.length;
  const length=Math.max(1,Math.round(srcLength/rate));
  const output=context.createBuffer(channels,length,sr);
  const src=Array.from({length:channels},(_,c)=>input.getChannelData(c));
  const dst=Array.from({length:channels},(_,c)=>output.getChannelData(c));

  const frame=Math.max(32,Math.min(Math.round(sr*.04),srcLength>>1));
  const hop=frame>>1, overlap=frame-hop;
  const step=hop*rate;
  const search=Math.max(2,Math.min(Math.round(sr*.01),hop>>1));
  const window=new Float32Array(frame);
  for(let i=0;i<frame;i++)window[i]=.5-.5*Math.cos(2*Math.PI*i/frame);
  const norm=new Float32Array(length+frame);
  const prev=Array.from({length:channels},()=>new Float32Array(frame));
  const last=Math.max(0,srcLength-frame);

  // Similarity between a candidate frame's head and the tail of the previous
  // frame. Correlating the channel sum keeps anti-phase stereo from cancelling.
  function correlate(cand){
    const lo=Math.max(0,-cand), hi=Math.min(overlap,srcLength-cand);
    let cross=0,a=0,b=0;
    for(let i=lo;i<hi;i+=2){
      const t=hop+i, w=window[i]*window[t];
      let dot=0,ax=0,by=0;
      for(let c=0;c<channels;c++){
        const x=prev[c][t], y=src[c][cand+i];
        dot+=x*y;ax+=x*x;by+=y*y;
      }
      cross+=dot*w;a+=ax*w;b+=by*w;
    }
    if(a<=1e-12||b<=1e-12)return 0;
    return cross/Math.sqrt(a*b);
  }

  let outPos=0;
  for(let m=0;outPos<length;m++){
    if(!isCurrent())return null;
    const ideal=Math.round(m*step);
    let best=Math.max(0,Math.min(last,ideal));
    if(m>0){
      let bestScore=-Infinity;
      const lo=Math.max(0,ideal-search), hi=Math.min(last,ideal+search);
      for(let cand=lo;cand<=hi;cand++){
        // A tiny pull toward the ideal keeps the tempo honest when several
        // offsets correlate equally well.
        const score=correlate(cand)-Math.abs(cand-ideal)/Math.max(1,search)*.035;
        if(score>bestScore){bestScore=score;best=cand;}
      }
    }
    for(let c=0;c<channels;c++){
      const p=prev[c],s=src[c];
      for(let i=0;i<frame;i++)p[i]=s[best+i]||0;
    }
    for(let i=0;i<frame;i++){
      const oi=outPos+i;
      if(oi>=length)continue;
      const w=window[i];norm[oi]+=w;
      for(let c=0;c<channels;c++)dst[c][oi]+=prev[c][i]*w;
    }
    outPos+=hop;
    if(m%48===47)await new Promise(resolve=>setTimeout(resolve,0));
  }
  // Normalize the window sum and taper the boundaries to avoid clicks.
  const fade=Math.min(hop,length);
  for(let c=0;c<channels;c++){
    const d=dst[c];
    for(let i=0;i<length;i++){const w=norm[i];if(w>1e-4)d[i]/=w;}
    for(let i=0;i<fade;i++)d[length-1-i]*=i/fade;
    const head=Math.min(16,length);
    for(let i=0;i<head;i++)d[i]*=i/head;
  }
  return output;
}
