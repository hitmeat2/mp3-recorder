// AudioWorkletProcessor running on the dedicated Web Audio rendering thread
class PCMWorkletProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input && input.length > 0) {
      const channelData = input[0];
      if (channelData && channelData.length > 0) {
        // Transfer the Float32 audio samples over the message port
        this.port.postMessage(channelData);
      }
    }
    return true; // Keep processor alive
  }
}

registerProcessor('pcm-worklet-processor', PCMWorkletProcessor);
