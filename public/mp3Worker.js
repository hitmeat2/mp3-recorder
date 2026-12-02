// Background Web Worker for Real-Time MP3 Encoding via lamejs
importScripts('lame.all.js');

let encoder = null;
let chunkBuffer = [];
let sampleRate = 44100;
let kbps = 128;
let sliceIntervalMs = 2000;
let samplesPerSlice = 0;
let samplesAccumulated = 0;

self.onmessage = function (e) {
  const msg = e.data;

  if (msg.type === 'START') {
    sampleRate = msg.sampleRate || 44100;
    kbps = msg.kbps || 128;
    sliceIntervalMs = msg.sliceIntervalMs || 2000;
    samplesPerSlice = Math.floor((sampleRate * sliceIntervalMs) / 1000);
    samplesAccumulated = 0;
    chunkBuffer = [];

    // Mono MP3 encoder (1 channel, sampleRate, bitrate)
    encoder = new lamejs.Mp3Encoder(1, sampleRate, kbps);
    self.postMessage({ type: 'STARTED' });
  } 
  else if (msg.type === 'ENCODE') {
    if (!encoder) return;
    const pcm = new Int16Array(msg.pcm);
    const mp3buf = encoder.encodeBuffer(pcm);

    if (mp3buf.length > 0) {
      // lamejs returns Int8Array, convert to Uint8Array for clean binary storage
      chunkBuffer.push(new Uint8Array(mp3buf.buffer, mp3buf.byteOffset, mp3buf.length));
    }

    samplesAccumulated += pcm.length;
    if (samplesAccumulated >= samplesPerSlice) {
      emitChunk(false);
      samplesAccumulated = 0;
    }
  } 
  else if (msg.type === 'STOP') {
    if (!encoder) return;
    const mp3buf = encoder.flush();
    if (mp3buf.length > 0) {
      chunkBuffer.push(new Uint8Array(mp3buf.buffer, mp3buf.byteOffset, mp3buf.length));
    }
    emitChunk(true);
    encoder = null;
  }
};

function emitChunk(isFinal) {
  if (chunkBuffer.length === 0) {
    if (isFinal) {
      self.postMessage({ type: 'FINALIZED' });
    }
    return;
  }

  // Merge accumulated Uint8Arrays into one slice buffer
  let totalLen = 0;
  for (let i = 0; i < chunkBuffer.length; i++) {
    totalLen += chunkBuffer[i].length;
  }

  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (let i = 0; i < chunkBuffer.length; i++) {
    merged.set(chunkBuffer[i], offset);
    offset += chunkBuffer[i].length;
  }
  chunkBuffer = [];

  // Transfer ArrayBuffer back to main thread without cloning overhead
  self.postMessage(
    {
      type: 'CHUNK',
      mp3Data: merged.buffer,
      isFinal: !!isFinal
    },
    [merged.buffer]
  );
}
