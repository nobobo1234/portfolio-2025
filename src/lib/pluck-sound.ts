/** Minor pentatonic, in semitones: any order of letters sounds like a melody. */
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];
const LOWEST = 147;

export function letterFrequency(letter: string): number {
	const step = SCALE[(letter.toLowerCase().codePointAt(0) ?? 0) % SCALE.length];
	return LOWEST * 2 ** (step / 12);
}

/** A plucked string (Karplus-Strong): noise that is averaged each time it comes around. */
export function pluckSamples(frequency: number, sampleRate: number, seconds: number) {
	const samples = new Float32Array(Math.round(sampleRate * seconds));
	const period = Math.round(sampleRate / frequency);
	for (let i = 0; i < samples.length; i++) {
		samples[i] =
			i < period
				? Math.random() * 2 - 1
				: 0.498 * (samples[i - period] + samples[Math.max(0, i - period - 1)]);
	}
	return samples;
}

export function playLetter(audio: AudioContext, letter: string): void {
	const samples = pluckSamples(letterFrequency(letter), audio.sampleRate, 1.6);
	const buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
	buffer.copyToChannel(samples, 0);

	const source = new AudioBufferSourceNode(audio, { buffer });
	const soften = new BiquadFilterNode(audio, { frequency: 1800 });
	const volume = new GainNode(audio, { gain: 0.22 });
	source.connect(soften).connect(volume).connect(audio.destination);
	source.start();
}
