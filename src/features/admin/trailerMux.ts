import {
  BufferSource, BufferTarget, EncodedAudioPacketSource, EncodedPacketSink, EncodedVideoPacketSource,
  Input, MP4, Mp4OutputFormat, Output,
} from "mediabunny";

// Le tracce sono già compresse. Il montaggio non richiede encoder sul dispositivo.
export async function assembleTrailer(video: ArrayBuffer, music: ArrayBuffer, signal: AbortSignal) {
  const open = (data: ArrayBuffer) => new Input({ formats: [MP4], source: new BufferSource(data) });
  const pictures = open(video);
  const soundtrack = video === music ? pictures : open(music);
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  try {
    const picture = await pictures.getPrimaryVideoTrack();
    const sound = await soundtrack.getPrimaryAudioTrack();
    const videoConfig = await picture?.getDecoderConfig();
    const audioConfig = await sound?.getDecoderConfig();
    if (!picture || !sound || !videoConfig || !audioConfig) throw Error("Tracce incomplete");
    const frames = new EncodedVideoPacketSource("avc");
    const samples = new EncodedAudioPacketSource("aac");
    output.addVideoTrack(frames, { frameRate: 25 });
    output.addAudioTrack(samples);
    output.setMetadataTags({ title: "LudoClicker | Trailer verticale", artist: "Ordine delle Onde" });
    await output.start();
    let count = 0;
    await Promise.all([
      (async () => {
        for await (const packet of new EncodedPacketSink(picture).packets()) {
          signal.throwIfAborted();
          await frames.add(packet, { decoderConfig: videoConfig });
          count++;
        }
        frames.close();
      })(),
      (async () => {
        for await (const packet of new EncodedPacketSink(sound).packets()) {
          signal.throwIfAborted();
          await samples.add(packet, { decoderConfig: audioConfig });
        }
        samples.close();
      })(),
    ]);
    if (count !== 45 * 25) throw Error("Trailer incompleto");
    await output.finalize();
    if (!target.buffer) throw Error("File vuoto");
    return new Blob([target.buffer], { type: "video/mp4" });
  } finally {
    pictures.dispose();
    if (soundtrack !== pictures) soundtrack.dispose();
  }
}
