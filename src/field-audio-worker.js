// One finite batch per match. Transfer the rendered PCM, never an
// AudioContext, voice or playback decision, across the thread boundary.
import { synthFieldSound } from './field-audio.js';

self.onmessage=({data:jobs})=>{
  for (const [index,job] of jobs.entries()) {
    const pcm=synthFieldSound(...job);
    self.postMessage({index,pcm},[pcm.buffer]);
  }
  self.close();
};
