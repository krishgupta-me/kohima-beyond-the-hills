import { asset, ease } from './story';

export class Sound {
  private loops = ['land', 'people', 'spirit'].map(name => {
    const sound = new Audio(asset(`${name}.wav`));
    sound.loop = true;
    sound.volume = 0;
    sound.preload = 'none';
    return sound;
  });
  private sonic = new Audio(asset('sonic.m4a'));
  private enabled = false;
  private echoed = false;
  private hasPlayed = false;

  async toggle(playing: boolean) {
    this.enabled = playing;
    if (!playing) {
      this.loops.forEach(track => track.pause());
      this.sonic.pause();
      return false;
    }
    try {
      await Promise.all(this.loops.map(track => track.play()));
      return this.enabled;
    } catch {
      this.enabled = false;
      this.loops.forEach(track => track.pause());
      return false;
    }
  }

  update(t: number) {
    if (!this.enabled) return;
    const second = ease(19.9, 23.3, t);
    const third = ease(31.5, 34.8, t);
    const again = ease(54, 59.8, t);
    const levels = [Math.max(1 - second, again) * 0.54, second * (1 - third) * 0.40, third * (1 - again) * 0.52];
    this.loops.forEach((track, index) => { track.volume = levels[index] ?? 0; });
    if (t < 44) {
      this.echoed = false;
      this.hasPlayed = true;
    }
    if (t > 49.2 && t < 53 && !this.echoed && this.hasPlayed) {
      this.echoed = true;
      this.sonic.currentTime = 0;
      void this.sonic.play().catch(() => {});
    }
  }
}
