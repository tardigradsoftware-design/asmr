// Records a game to MP4 inside the browser: each frame is drawn, encoded with WebCodecs
// and packed by mp4-muxer. Frame by frame, so the file is smooth even on a slow phone.

const MUXER_URL = 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.mjs';

async function pickVideo(W, H, fps) {
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']) {
    const c = { codec, width: W, height: H, bitrate: 10_000_000, framerate: fps };
    try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch {}
  }
  return null;
}

async function pickAudio(sr) {
  if (!('AudioEncoder' in window)) return null;
  for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
    const c = { codec, sampleRate: sr, numberOfChannels: 2, bitrate: 160_000 };
    try { if ((await AudioEncoder.isConfigSupported(c)).supported) return { cfg: c, mux }; } catch {}
  }
  return null;
}

// game: { duration, draw(ctx, t), audio(sr) }. canvas sets the output size.
// onProgress(0..1). isCancelled() stops the run between frames.
// muxerLib: optional mp4-muxer module, for builds that carry it inside the page.
export async function encodeMp4({ game, canvas, fps = 30, onProgress = () => {}, isCancelled = () => false, muxerLib = null }) {
  if (!('VideoEncoder' in window)) throw new Error('Bu tarayıcı video kaydedemiyor. Telefonda Chrome ile aç.');
  const W = canvas.width, H = canvas.height;
  const ctx = canvas.getContext('2d');
  const vcfg = await pickVideo(W, H, fps);
  if (!vcfg) throw new Error('Bu cihaz H.264 video kodlayamıyor.');
  const sr = 48000;
  const audio = await pickAudio(sr);
  const { Muxer, ArrayBufferTarget } = muxerLib || await import(MUXER_URL);
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: 'avc', width: W, height: H, frameRate: fps },
    audio: audio ? { codec: audio.mux, numberOfChannels: 2, sampleRate: sr } : undefined,
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });
  let failure = null;
  const venc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { failure = e; } });
  venc.configure(vcfg);

  // Modes that simulate ahead finish here, so the length is exact.
  if (game.prepare) await game.prepare((k) => onProgress(k * 0.1));
  const frames = Math.ceil(game.duration * fps);
  let aenc = null;
  if (audio) {
    aenc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (e) => { failure = e; } });
    aenc.configure(audio.cfg);
    const track = game.audio(sr);
    const n = Math.min(track.L.length, Math.ceil((frames / fps) * sr));
    const block = 4800;
    for (let o = 0; o < n; o += block) {
      const len = Math.min(block, n - o);
      const data = new Float32Array(len * 2);
      data.set(track.L.subarray(o, o + len), 0);
      data.set(track.R.subarray(o, o + len), len);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: len, numberOfChannels: 2, timestamp: Math.round((o / sr) * 1e6), data });
      aenc.encode(ad);
      ad.close();
    }
  }

  for (let i = 0; i < frames; i++) {
    if (failure) throw failure;
    if (isCancelled()) { venc.close(); if (aenc) aenc.close(); throw new Error('İptal edildi'); }
    game.draw(ctx, i / fps);
    const vf = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
    venc.encode(vf, { keyFrame: i % (fps * 2) === 0 });
    vf.close();
    while (venc.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 2));
    if (i % 3 === 0) { onProgress(i / frames); await new Promise((r) => setTimeout(r, 0)); }
  }
  await venc.flush();
  if (aenc) await aenc.flush();
  if (failure) throw failure;
  muxer.finalize();
  onProgress(1);
  return { blob: new Blob([target.buffer], { type: 'video/mp4' }), hasAudio: !!audio };
}
