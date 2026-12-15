import { store, saveState, saveStateNow } from './state.js?v=12.0.2';

export class StoryEngine {
  constructor(episodeData) {
    this.episode = episodeData;
    this.beatMap = new Map(episodeData.beats.map((b) => [b.id, b]));
    this.currentBeat = episodeData.beats[0];
  }

  goTo(beatId) {
    if (!beatId || !this.beatMap.has(beatId)) return null;
    this.currentBeat = this.beatMap.get(beatId);
    return this.currentBeat;
  }

  setFlag(flagObj) {
    if (!flagObj) return;
    Object.assign(store.data.progress.storyFlags, flagObj);
    saveState();
  }

  completeEpisode() {
    const ep = this.episode;
    const prog = store.data.progress;
    if (!prog.completedEpisodes.includes(ep.id)) prog.completedEpisodes.push(ep.id);
    if (ep.reward_stamp && !prog.stamps.some((s) => (typeof s === 'string' ? s === ep.reward_stamp.name : s.id === ep.reward_stamp.id))) {
      prog.stamps.push(ep.reward_stamp);
    }
    if (ep.reward_items) {
      if (!Array.isArray(prog.unlockedItems)) prog.unlockedItems = [];
      ep.reward_items.forEach((id) => {
        if (!store.data.inventory.ownedItems.includes(id)) store.data.inventory.ownedItems.push(id);
        if (!prog.unlockedItems.includes(id)) prog.unlockedItems.push(id);
      });
    }
    if (ep.phrasebook) {
      ep.phrasebook.forEach((ph) => {
        if (!prog.savedPhrases.some((p) => p.en === ph.en)) prog.savedPhrases.push(ph);
      });
    }
    saveStateNow().catch(() => {});
  }
}
