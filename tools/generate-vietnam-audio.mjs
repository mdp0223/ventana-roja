import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const VIETNAM_AUDIO_CLIPS = {
  hanoi_hannah: [
    {
      id: 'hannah_01',
      file: './audio/vietnam/hannah_01.wav',
      voice: 'Microsoft Zira Desktop',
      rate: -2,
      who: '📻 HANOI HANNAH (RADIO HANOI)',
      en: 'How are you, GI? It seems to me that most of you are poorly informed about the going of the war.',
      es: '«¿Cómo estás, G.I.? Me parece que la mayoría de ustedes están muy mal informados sobre el rumbo de esta guerra.»'
    },
    {
      id: 'hannah_02',
      file: './audio/vietnam/hannah_02.wav',
      voice: 'Microsoft Zira Desktop',
      rate: -2,
      who: '📻 HANOI HANNAH (RADIO HANOI)',
      en: 'GI, your government has lied to you. You know you cannot win this war. Go home while you still can.',
      es: '«G.I., tu gobierno te mintió. Sabés que no podés ganar esta guerra. Volvé a casa mientras todavía puedas.»'
    },
    {
      id: 'hannah_03',
      file: './audio/vietnam/hannah_03.wav',
      voice: 'Microsoft Zira Desktop',
      rate: -2,
      who: '📻 HANOI HANNAH (RADIO HANOI)',
      en: 'Why die in the mud of a foreign jungle for a lost cause, GI? Your family is waiting for you.',
      es: '«¿Por qué morir en el barro de una selva extranjera por una causa perdida, G.I.? Tu familia te está esperando.»'
    },
    {
      id: 'hannah_04',
      file: './audio/vietnam/hannah_04.wav',
      voice: 'Microsoft Zira Desktop',
      rate: -2,
      who: '📻 HANOI HANNAH (RADIO HANOI)',
      en: 'Listen to the rain, GI. Our snipers can see you in that watchtower. Lay down your rifle.',
      es: '«Escuchá la lluvia, G.I. Nuestros francotiradores te ven en esa torre de vigilancia. Soltá tu rifle.»'
    },
    {
      id: 'hannah_05',
      file: './audio/vietnam/hannah_05.wav',
      voice: 'Microsoft Zira Desktop',
      rate: -2,
      who: '📻 HANOI HANNAH (RADIO HANOI)',
      en: 'Another American boy lost in the jungle. Who will remember you back home, GI?',
      es: '«Otro muchacho estadounidense perdido en la selva. ¿Quién te va a recordar en tu país, G.I.?»'
    },
    {
      id: 'hannah_06',
      file: './audio/vietnam/hannah_06.wav',
      voice: 'Microsoft Zira Desktop',
      rate: -2,
      who: '📻 HANOI HANNAH (RADIO HANOI)',
      en: 'You are all alone out there, GI. Your commanders do not care if you live or die.',
      es: '«Estás completamente solo ahí afuera, G.I. A tus comandantes no les importa si vivís o morís.»'
    }
  ],
  us_intercept: [
    {
      id: 'us_radio_01',
      file: './audio/vietnam/us_radio_01.wav',
      voice: 'Microsoft David Desktop',
      rate: 0,
      who: '📻 INTERCEPTADO USMC',
      en: 'Command, this is Watchtower Two. Taking sniper fire from the treeline across the river!',
      es: '«[INTERCEPTADO USMC] Comando, aquí Torre Dos. ¡Recibimos fuego de francotirador desde la arboleda del río!»'
    },
    {
      id: 'us_radio_02',
      file: './audio/vietnam/us_radio_02.wav',
      voice: 'Microsoft David Desktop',
      rate: 0,
      who: '📻 INTERCEPTADO USMC',
      en: 'Watch out, Charlie is in the bamboo bunkers! Requesting Huey gunship support, over!',
      es: '«[INTERCEPTADO USMC] ¡Cuidado, Charlie está en los búnkeres de bambú! ¡Solicito apoyo de Huey, cambio!»'
    },
    {
      id: 'us_radio_03',
      file: './audio/vietnam/us_radio_03.wav',
      voice: 'Microsoft David Desktop',
      rate: 0,
      who: '📻 INTERCEPTADO USMC',
      en: 'White Feather is on overwatch. Keep your heads down and scan the ridge!',
      es: '«[INTERCEPTADO USMC] Pluma Blanca está en vigilancia. ¡Agachen las cabezas y barran la ladera!»'
    },
    {
      id: 'us_radio_04',
      file: './audio/vietnam/us_radio_04.wav',
      voice: 'Microsoft David Desktop',
      rate: 0,
      who: '📻 INTERCEPTADO USMC',
      en: 'Tower One pinned down! Does anybody have eyes on that sniper across the water?',
      es: '«[INTERCEPTADO USMC] ¡Torre Uno fijada! ¿Alguien tiene visual sobre ese francotirador del otro lado del río?»'
    }
  ]
};

function trimAndNormalizeWav(wavBuf) {
  // Parse canonical 16-bit PCM RIFF WAV emitted by System.Speech, trim leading/trailing silence, normalize peak to ~0.88
  if (wavBuf.toString('ascii', 0, 4) !== 'RIFF') return wavBuf;
  let offset = 12;
  let sampleRate = 16000;
  let channels = 1;
  let bitsPerSample = 16;
  let dataStart = -1;
  let dataSize = 0;

  while (offset + 8 <= wavBuf.length) {
    const id = wavBuf.toString('ascii', offset, offset + 4);
    const sz = wavBuf.readUInt32LE(offset + 4);
    if (id === 'fmt ') {
      channels = wavBuf.readUInt16LE(offset + 10);
      sampleRate = wavBuf.readUInt32LE(offset + 12);
      bitsPerSample = wavBuf.readUInt16LE(offset + 22);
    } else if (id === 'data') {
      dataStart = offset + 8;
      dataSize = Math.min(sz, wavBuf.length - dataStart);
      break;
    }
    offset += 8 + sz + (sz % 2);
  }
  if (dataStart < 0 || bitsPerSample !== 16 || channels !== 1) return wavBuf;

  const totalSamples = Math.floor(dataSize / 2);
  const samples = new Int16Array(totalSamples);
  let maxAbs = 1;
  for (let i = 0; i < totalSamples; i++) {
    const s = wavBuf.readInt16LE(dataStart + i * 2);
    samples[i] = s;
    const a = Math.abs(s);
    if (a > maxAbs) maxAbs = a;
  }

  const thresh = Math.max(180, maxAbs * 0.02);
  let first = 0;
  let last = totalSamples - 1;
  while (first < totalSamples && Math.abs(samples[first]) < thresh) first++;
  while (last > first && Math.abs(samples[last]) < thresh) last--;
  const pad = Math.round(sampleRate * 0.08);
  first = Math.max(0, first - pad);
  last = Math.min(totalSamples - 1, last + pad);

  const outCount = Math.max(1, last - first + 1);
  const gain = (32767 * 0.88) / maxAbs;
  const outBuf = Buffer.alloc(44 + outCount * 2);
  outBuf.write('RIFF', 0);
  outBuf.writeUInt32LE(36 + outCount * 2, 4);
  outBuf.write('WAVEfmt ', 8);
  outBuf.writeUInt32LE(16, 16);
  outBuf.writeUInt16LE(1, 20);
  outBuf.writeUInt16LE(1, 22);
  outBuf.writeUInt32LE(sampleRate, 24);
  outBuf.writeUInt32LE(sampleRate * 2, 28);
  outBuf.writeUInt16LE(2, 32);
  outBuf.writeUInt16LE(16, 34);
  outBuf.write('data', 36);
  outBuf.writeUInt32LE(outCount * 2, 40);

  for (let i = 0; i < outCount; i++) {
    const v = Math.max(-32767, Math.min(32767, Math.round(samples[first + i] * gain)));
    outBuf.writeInt16LE(v, 44 + i * 2);
  }
  return outBuf;
}

function generateAllClips() {
  const outDir = path.resolve('public/audio/vietnam');
  fs.mkdirSync(outDir, { recursive: true });
  const all = [...VIETNAM_AUDIO_CLIPS.hanoi_hannah, ...VIETNAM_AUDIO_CLIPS.us_intercept];

  const psScript = [
    'Add-Type -AssemblyName System.Speech',
    '$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)',
    '$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer',
    'try {'
  ];

  for (const clip of all) {
    const absPath = path.join(outDir, `${clip.id}.wav`).replace(/'/g, "''");
    const voice = clip.voice.replace(/'/g, "''");
    const text = clip.en.replace(/'/g, "''");
    psScript.push(
      `  try { $synth.SelectVoice('${voice}') } catch {}`,
      `  $synth.Rate = ${clip.rate}`,
      `  $synth.SetOutputToWaveFile('${absPath}', $fmt)`,
      `  $synth.Speak('${text}')`,
      `  $synth.SetOutputToNull()`
    );
  }
  psScript.push('} finally { $synth.Dispose() }');

  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript.join('; ')], {
    stdio: 'inherit'
  });

  const manifest = { hanoi_hannah: [], us_intercept: [] };
  for (const group of ['hanoi_hannah', 'us_intercept']) {
    for (const clip of VIETNAM_AUDIO_CLIPS[group]) {
      const p = path.join(outDir, `${clip.id}.wav`);
      const raw = fs.readFileSync(p);
      const trimmed = trimAndNormalizeWav(raw);
      fs.writeFileSync(p, trimmed);
      const durSec = Number(((trimmed.length - 44) / (16000 * 2)).toFixed(2));
      manifest[group].push({
        id: clip.id,
        file: clip.file,
        who: clip.who,
        en: clip.en,
        es: clip.es,
        durationSec: durSec
      });
      console.log(`[Vietnam Audio] ${clip.id}.wav · ${(trimmed.length / 1024).toFixed(1)} KB · ${durSec}s`);
    }
  }
  fs.writeFileSync(path.join(outDir, 'clips.json'), JSON.stringify(manifest, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  generateAllClips();
}
