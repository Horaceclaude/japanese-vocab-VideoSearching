// Audio worklet: turns what is playing into 16 kHz mono samples for the speech model,
// sent to the page in quarter-second blocks.
class PcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / 16000;
    this.size = 4000;
    this.buf = new Float32Array(this.size);
    this.n = 0;
    this.pos = 0;
    this.acc = 0;
    this.cnt = 0;
  }
  process(inputs) {
    const input = inputs[0];
    if (input && input.length && input[0]) {
      const a = input[0], b = input[1];
      for (let i = 0; i < a.length; i++) {
        this.acc += b ? (a[i] + b[i]) * 0.5 : a[i];
        this.cnt++;
        this.pos += 1;
        if (this.pos >= this.ratio) {          // average the samples that make up one 16 kHz sample
          this.pos -= this.ratio;
          this.buf[this.n++] = this.acc / this.cnt;
          this.acc = 0;
          this.cnt = 0;
          if (this.n === this.size) {
            this.port.postMessage(this.buf, [this.buf.buffer]);
            this.buf = new Float32Array(this.size);
            this.n = 0;
          }
        }
      }
    }
    return true;
  }
}
registerProcessor('pcm-capture', PcmCapture);
