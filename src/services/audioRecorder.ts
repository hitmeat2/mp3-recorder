import { EncoderChoice } from '../types';

export interface RecorderCallbacks {
  onChunk: (chunk: ArrayBuffer, chunkIndex: number, isFinal: boolean) => void;
  onError: (err: Error) => void;
}

export class AudioRecordingService {
  private mediaStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private worker: Worker | null = null;
  private mediaRecorder: MediaRecorder | null = null;

  private isPaused: boolean = false;
  private isRecording: boolean = false;
  private mode: EncoderChoice = 'mp3_worker';
  private chunkIndex: number = 0;
  private callbacks: RecorderCallbacks | null = null;

  public async start(
    mode: EncoderChoice = 'mp3_worker',
    callbacks: RecorderCallbacks
  ): Promise<void> {
    this.mode = mode;
    this.callbacks = callbacks;
    this.chunkIndex = 0;
    this.isPaused = false;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone access is not supported in this browser or context.');
    }

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1, // mono
          sampleRate: 44100,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err: any) {
      throw new Error(`Microphone permission denied or unavailable: ${err.message}`);
    }

    // Initialize AudioContext & Analyser for visualizer
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    try {
      this.audioContext = new AudioContextClass({ sampleRate: 44100 });
    } catch {
      this.audioContext = new AudioContextClass();
    }
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream);
    this.analyserNode = this.audioContext.createAnalyser();
    this.analyserNode.fftSize = 256;
    this.sourceNode.connect(this.analyserNode);

    if (this.mode === 'mp3_worker') {
      await this.startWorkerMP3();
    } else {
      this.startNativeMediaRecorder();
    }

    this.isRecording = true;
  }

  private async startWorkerMP3(): Promise<void> {
    if (!this.audioContext || !this.sourceNode) return;
    const ctx = this.audioContext;
    const src = this.sourceNode;
    const actualSampleRate = ctx.sampleRate || 44100;

    return new Promise((resolve, reject) => {
      try {
        // Load worker: support inlined Blob worker (for single-file Slate mode) or external script
        const basePath = import.meta.env.BASE_URL || './';
        if (typeof window !== 'undefined' && (window as any).__MP3_WORKER_CODE__) {
          const blob = new Blob([(window as any).__MP3_WORKER_CODE__], { type: 'application/javascript' });
          this.worker = new Worker(URL.createObjectURL(blob));
        } else {
          this.worker = new Worker(`${basePath}mp3Worker.js`);
        }

        this.worker.onmessage = (e) => {
          const msg = e.data;
          if (msg.type === 'STARTED') {
            resolve();
          } else if (msg.type === 'CHUNK') {
            if (this.callbacks && msg.mp3Data) {
              const idx = this.chunkIndex++;
              this.callbacks.onChunk(msg.mp3Data, idx, msg.isFinal);
            }
          } else if (msg.type === 'ERROR') {
            this.callbacks?.onError(new Error(msg.message || 'Worker encoding error'));
          }
        };

        this.worker.onerror = (e) => {
          reject(new Error(`Web Worker initialization failed: ${e.message}`));
        };

        // 2000ms slice cadence, actual AudioContext sampleRate, 128kbps mono
        this.worker.postMessage({
          type: 'START',
          sampleRate: actualSampleRate,
          kbps: 128,
          sliceIntervalMs: 2000,
        });

        // Use modern AudioWorkletNode running on dedicated audio rendering thread
        if (ctx.audioWorklet && window.AudioWorkletNode) {
          const loadWorkletModule = (typeof window !== 'undefined' && (window as any).__PCM_WORKLET_CODE__)
            ? ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([(window as any).__PCM_WORKLET_CODE__], { type: 'application/javascript' })))
            : ctx.audioWorklet.addModule(`${basePath}pcmWorkletProcessor.js`);

          loadWorkletModule
            .then(() => {
              this.workletNode = new AudioWorkletNode(ctx, 'pcm-worklet-processor');
              this.workletNode.port.onmessage = (event) => {
                if (this.isPaused || !this.isRecording) return;
                const inputFloat = event.data as Float32Array;
                const pcm16 = new Int16Array(inputFloat.length);
                for (let i = 0; i < inputFloat.length; i++) {
                  const s = Math.max(-1, Math.min(1, inputFloat[i]));
                  pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
                }
                this.worker?.postMessage({ type: 'ENCODE', pcm: pcm16.buffer }, [pcm16.buffer]);
              };
              src.connect(this.workletNode);
            })
            .catch((err) => {
              console.warn('[AudioRecorder] AudioWorklet load failed, using ScriptProcessor fallback:', err);
              this.setupScriptProcessorFallback(ctx, src);
            });
        } else {
          this.setupScriptProcessorFallback(ctx, src);
        }
      } catch (err: any) {
        reject(err);
      }
    });
  }

  private setupScriptProcessorFallback(ctx: AudioContext, src: MediaStreamAudioSourceNode): void {
    this.processorNode = ctx.createScriptProcessor(4096, 1, 1);
    this.processorNode.onaudioprocess = (e) => {
      if (this.isPaused || !this.isRecording) return;
      const inputFloat = e.inputBuffer.getChannelData(0);
      const pcm16 = new Int16Array(inputFloat.length);
      for (let i = 0; i < inputFloat.length; i++) {
        const s = Math.max(-1, Math.min(1, inputFloat[i]));
        pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      this.worker?.postMessage({ type: 'ENCODE', pcm: pcm16.buffer }, [pcm16.buffer]);
    };

    src.connect(this.processorNode);
    const gainNode = ctx.createGain();
    gainNode.gain.value = 0;
    this.processorNode.connect(gainNode);
    gainNode.connect(ctx.destination);
  }

  private startNativeMediaRecorder(): void {
    if (!this.mediaStream) return;

    let mimeType = 'audio/webm;codecs=opus';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '';
    }

    this.mediaRecorder = new MediaRecorder(this.mediaStream, mimeType ? { mimeType } : undefined);

    this.mediaRecorder.ondataavailable = async (e) => {
      if (e.data && e.data.size > 0 && this.callbacks) {
        const buffer = await e.data.arrayBuffer();
        const idx = this.chunkIndex++;
        this.callbacks.onChunk(buffer, idx, false);
      }
    };

    // 2-second slicing
    this.mediaRecorder.start(2000);
  }

  public pause(): void {
    this.isPaused = true;
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.pause();
    }
  }

  public resume(): void {
    this.isPaused = false;
    if (this.mediaRecorder && this.mediaRecorder.state === 'paused') {
      this.mediaRecorder.resume();
    }
  }

  public async stop(): Promise<void> {
    this.isRecording = false;

    return new Promise((resolve) => {
      const finalizeCleanup = () => {
        this.mediaStream?.getTracks().forEach((t) => t.stop());
        this.sourceNode?.disconnect();
        this.workletNode?.disconnect();
        this.processorNode?.disconnect();
        this.audioContext?.close();
        this.worker?.terminate();

        this.mediaStream = null;
        this.sourceNode = null;
        this.workletNode = null;
        this.processorNode = null;
        this.audioContext = null;
        this.worker = null;
        this.mediaRecorder = null;
        resolve();
      };

      if (this.mode === 'mp3_worker' && this.worker) {
        // Request flush & finalize from worker
        this.worker.postMessage({ type: 'STOP' });
        // Allow brief time for last chunk flush
        setTimeout(finalizeCleanup, 350);
      } else if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.onstop = () => finalizeCleanup();
        this.mediaRecorder.stop();
      } else {
        finalizeCleanup();
      }
    });
  }

  public getAudioData(targetArray: Uint8Array<ArrayBuffer>): void {
    if (this.analyserNode) {
      this.analyserNode.getByteTimeDomainData(targetArray);
    }
  }

  public getVolumeLevel(): number {
    if (!this.analyserNode) return 0;
    const data = new Uint8Array(this.analyserNode.frequencyBinCount);
    this.analyserNode.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i];
    }
    const avg = sum / data.length;
    return Math.min(100, Math.round((avg / 255) * 100));
  }
}

export const audioRecorder = new AudioRecordingService();
