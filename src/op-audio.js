// Ambientación sonora 3D (HRTF Web Audio) y eventos especiales por Operación Especial

export const OP_MUSIC_CHORDS = {
  default: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 56, 59]],
  mostar: [[50, 54, 57], [51, 55, 58], [50, 54, 57], [48, 52, 55]],
  stalingrado: [[52, 55, 59], [48, 52, 55], [50, 53, 57], [47, 51, 54]],
  finlandia: [[57, 62, 64], [55, 60, 62], [53, 57, 60], [52, 57, 59]],
  desierto: [[52, 53, 59], [52, 56, 59], [53, 57, 60], [52, 56, 59]],
  noir: [[55, 58, 62], [53, 57, 60], [51, 55, 58], [50, 54, 57]],
  vietnam: [[50, 55, 57], [48, 53, 55], [50, 55, 57], [45, 52, 55]],
  vietnam_us: [[50, 55, 57], [48, 53, 55], [50, 55, 57], [45, 52, 55]],
  vietnam_vc: [[48, 53, 55], [47, 52, 55], [45, 50, 53], [48, 52, 55]]
};

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const BED_PROFILES = {
  urban: {
    lowType: 'lowpass', lowF: 260, lowQ: 0.7, lowG: 0.025,
    highType: 'bandpass', highF: 1600, highQ: 0.9, highG: 0.012,
    modAmp: 40, modSpeed: 0.25,
    firstEvent: [999, 999], nextEvent: [999, 999],
    events: []
  },
  mostar: {
    lowType: 'bandpass', lowF: 340, lowQ: 1.1, lowG: 0.14,
    highType: 'bandpass', highF: 2400, highQ: 0.85, highG: 0.032,
    modAmp: 65, modSpeed: 0.35,
    firstEvent: [5.0, 8.0], nextEvent: [14.0, 22.0],
    events: ['adhan', 'adhan', 'mortar', 'birds']
  },
  stalingrado: {
    lowType: 'bandpass', lowF: 360, lowQ: 2.3, lowG: 0.19,
    highType: 'highpass', highF: 1850, highQ: 0.7, highG: 0.055,
    modAmp: 150, modSpeed: 0.42,
    firstEvent: [4.5, 7.5], nextEvent: [12.0, 20.0],
    events: ['katyusha', 'stuka_siren', 'distant_artillery']
  },
  finlandia: {
    lowType: 'lowpass', lowF: 260, lowQ: 0.9, lowG: 0.15,
    highType: 'bandpass', highF: 1850, highQ: 2.6, highG: 0.085,
    modAmp: 460, modSpeed: 0.55,
    firstEvent: [4.5, 8.0], nextEvent: [11.0, 19.0],
    events: ['ice_crack', 'wolf_howl', 'ice_crack']
  },
  desierto: {
    lowType: 'lowpass', lowF: 230, lowQ: 0.85, lowG: 0.16,
    highType: 'bandpass', highF: 2150, highQ: 1.6, highG: 0.095,
    modAmp: 420, modSpeed: 0.48,
    firstEvent: [5.0, 8.5], nextEvent: [13.0, 21.0],
    events: ['heli_flyover', 'desert_adhan', 'radio_static']
  },
  noir: {
    lowType: 'lowpass', lowF: 440, lowQ: 0.7, lowG: 0.16,
    highType: 'bandpass', highF: 3200, highQ: 0.9, highG: 0.105,
    modAmp: 380, modSpeed: 0.32,
    firstEvent: [5.0, 8.0], nextEvent: [13.0, 21.0],
    events: ['noir_siren', 'noir_sax', 'noir_siren']
  },
  vietnam_us: {
    lowType: 'lowpass', lowF: 280, lowQ: 0.9, lowG: 0.15,
    highType: 'bandpass', highF: 2950, highQ: 1.15, highG: 0.088,
    modAmp: 320, modSpeed: 0.42,
    firstEvent: [3.2, 5.5], nextEvent: [11.5, 17.5],
    events: ['hanoi_hannah', 'huey_flyover', 'hanoi_hannah', 'jungle_cicadas', 'jungle_mortar']
  },
  vietnam_vc: {
    lowType: 'lowpass', lowF: 280, lowQ: 0.9, lowG: 0.15,
    highType: 'bandpass', highF: 2950, highQ: 1.15, highG: 0.088,
    modAmp: 320, modSpeed: 0.42,
    firstEvent: [4.0, 6.5], nextEvent: [12.0, 18.0],
    events: ['us_intercept', 'huey_flyover', 'jungle_cicadas', 'jungle_mortar', 'us_intercept']
  }
};
BED_PROFILES.vietnam = BED_PROFILES.vietnam_us;

const VIETNAM_CLIPS = {
  hanoi_hannah: [
    { file: './audio/vietnam/hannah_01.wav', who: 'HANOI HANNAH (RADIO HANOI)', es: '«¿Cómo estás, G.I.? Me parece que la mayoría de ustedes están muy mal informados sobre el rumbo de esta guerra.»', dur: 7.5 },
    { file: './audio/vietnam/hannah_02.wav', who: 'HANOI HANNAH (RADIO HANOI)', es: '«G.I., tu gobierno te mintió. Sabés que no podés ganar esta guerra. Volvé a casa mientras todavía puedas.»', dur: 9.0 },
    { file: './audio/vietnam/hannah_03.wav', who: 'HANOI HANNAH (RADIO HANOI)', es: '«¿Por qué morir en el barro de una selva extranjera por una causa perdida, G.I.? Tu familia te está esperando.»', dur: 7.5 },
    { file: './audio/vietnam/hannah_04.wav', who: 'HANOI HANNAH (RADIO HANOI)', es: '«Escuchá la lluvia, G.I. Nuestros francotiradores te ven en esa torre de vigilancia. Soltá tu rifle.»', dur: 8.6 },
    { file: './audio/vietnam/hannah_05.wav', who: 'HANOI HANNAH (RADIO HANOI)', es: '«Otro muchacho estadounidense perdido en la selva. ¿Quién te va a recordar en tu país, G.I.?»', dur: 6.6 },
    { file: './audio/vietnam/hannah_06.wav', who: 'HANOI HANNAH (RADIO HANOI)', es: '«Estás completamente solo ahí afuera, G.I. A tus comandantes no les importa si vivís o morís.»', dur: 6.6 }
  ],
  us_intercept: [
    { file: './audio/vietnam/us_radio_01.wav', who: 'INTERCEPTADO USMC', es: '«[INTERCEPTADO USMC] Comando, aquí Torre Dos. ¡Recibimos fuego de francotirador desde la arboleda del río!»', dur: 6.1 },
    { file: './audio/vietnam/us_radio_02.wav', who: 'INTERCEPTADO USMC', es: '«[INTERCEPTADO USMC] ¡Cuidado, Charlie está en los búnkeres de bambú! ¡Solicito apoyo de Huey, cambio!»', dur: 6.4 },
    { file: './audio/vietnam/us_radio_03.wav', who: 'INTERCEPTADO USMC', es: '«[INTERCEPTADO USMC] Pluma Blanca está en vigilancia. ¡Agachen las cabezas y barran la ladera!»', dur: 4.5 },
    { file: './audio/vietnam/us_radio_04.wav', who: 'INTERCEPTADO USMC', es: '«[INTERCEPTADO USMC] ¡Torre Uno fijada! ¿Alguien tiene visual sobre ese francotirador del otro lado del río?»', dur: 5.2 }
  ]
};

export function createOpSoundscapeManager() {
  let actx = null;
  let masterDest = null;
  let ambientGain = null;
  let eventGain = null;
  let pinkNoiseBuf = null;

  let bedLowSrc = null;
  let bedLowFilt = null;
  let bedLowGain = null;
  let bedHighSrc = null;
  let bedHighFilt = null;
  let bedHighGain = null;

  let currentProfile = 'urban';
  let currentGroundY = -7.5;
  let playing = false;
  let clock = 0;
  let nextEventAt = 999;
  let lastAdhanAt = -30;
  let lastEventName = '';
  let lastBroadcastAt = -30;
  let subtitleCb = null;
  let amCurve = null;
  const clipBufferCache = new Map();
  const clipPending = new Map();
  const clipCursor = { hanoi_hannah: 0, us_intercept: 0 };

  const activeEvents = [];

  function buildPinkNoiseBuffer(ctx) {
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
      data[i] = Math.max(-1, Math.min(1, sample));
    }
    return buf;
  }

  function applyBedSettings(smooth = true) {
    if (!actx || !bedLowFilt || !bedHighFilt) return;
    const cfg = BED_PROFILES[currentProfile] || BED_PROFILES.urban;
    const t = actx.currentTime;
    const tau = smooth ? 0.45 : 0.05;

    bedLowFilt.type = cfg.lowType;
    bedLowFilt.Q.setTargetAtTime(cfg.lowQ, t, tau);
    bedLowFilt.frequency.setTargetAtTime(Math.max(30, cfg.lowF), t, tau);
    bedLowGain.gain.setTargetAtTime(playing ? cfg.lowG : 0.0001, t, tau);

    bedHighFilt.type = cfg.highType;
    bedHighFilt.Q.setTargetAtTime(cfg.highQ, t, tau);
    bedHighFilt.frequency.setTargetAtTime(Math.max(40, cfg.highF), t, tau);
    bedHighGain.gain.setTargetAtTime(playing ? cfg.highG : 0.0001, t, tau);

    ambientGain.gain.setTargetAtTime(playing ? 0.9 : 0.0001, t, smooth ? 0.35 : 0.05);
  }

  function attach(ctx, dest) {
    if (!ctx || !dest || actx === ctx) return;
    actx = ctx;
    masterDest = dest;
    pinkNoiseBuf = buildPinkNoiseBuffer(ctx);

    ambientGain = ctx.createGain();
    ambientGain.gain.value = 0.0001;
    ambientGain.connect(masterDest);

    eventGain = ctx.createGain();
    eventGain.gain.value = 1.0;
    eventGain.connect(ambientGain);

    bedLowFilt = ctx.createBiquadFilter();
    bedLowGain = ctx.createGain();
    bedLowGain.gain.value = 0.0001;
    bedLowSrc = ctx.createBufferSource();
    bedLowSrc.buffer = pinkNoiseBuf;
    bedLowSrc.loop = true;
    bedLowSrc.connect(bedLowFilt);
    bedLowFilt.connect(bedLowGain);
    bedLowGain.connect(ambientGain);
    bedLowSrc.start(0);

    bedHighFilt = ctx.createBiquadFilter();
    bedHighGain = ctx.createGain();
    bedHighGain.gain.value = 0.0001;
    bedHighSrc = ctx.createBufferSource();
    bedHighSrc.buffer = pinkNoiseBuf;
    bedHighSrc.loop = true;
    bedHighSrc.connect(bedHighFilt);
    bedHighFilt.connect(bedHighGain);
    bedHighGain.connect(ambientGain);
    bedHighSrc.start(0, 1.37);

    applyBedSettings(false);
  }

  function setSpatialPos(panner, x, y, z) {
    if (panner.positionX) {
      panner.positionX.value = x;
      panner.positionY.value = y;
      panner.positionZ.value = z;
    } else {
      panner.setPosition(x, y, z);
    }
  }

  function createSpatialOut(pos, refDist = 28, rolloff = 0.35) {
    const pan = actx.createPanner();
    pan.panningModel = 'HRTF';
    pan.distanceModel = 'inverse';
    pan.refDistance = refDist;
    pan.rolloffFactor = rolloff;
    pan.maxDistance = 2000;
    setSpatialPos(pan, pos[0], pos[1], pos[2]);
    pan.connect(eventGain);
    return pan;
  }

  function createCanyonEcho(dest) {
    const dry = actx.createGain();
    dry.gain.value = 0.85;
    dry.connect(dest);

    const lp = actx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1550;
    lp.connect(dest);

    const d1 = actx.createDelay(1.5);
    d1.delayTime.value = 0.36;
    const g1 = actx.createGain();
    g1.gain.value = 0.32;
    d1.connect(g1);
    g1.connect(lp);

    const d2 = actx.createDelay(1.5);
    d2.delayTime.value = 0.78;
    const g2 = actx.createGain();
    g2.gain.value = 0.16;
    d2.connect(g2);
    g2.connect(lp);

    const input = actx.createGain();
    input.gain.value = 1.0;
    input.connect(dry);
    input.connect(d1);
    input.connect(d2);
    return { input, nodes: [dry, lp, d1, g1, d2, g2] };
  }

  function registerEvent(durationSec, sources, nodes, onUpdate = null) {
    const ev = {
      endTime: actx.currentTime + durationSec + 0.5,
      sources,
      nodes,
      onUpdate,
      startedAt: actx.currentTime,
      durationSec
    };
    activeEvents.push(ev);
    return ev;
  }

  function cleanupExpiredEvents() {
    if (!actx) return;
    const now = actx.currentTime;
    for (let i = activeEvents.length - 1; i >= 0; i--) {
      const ev = activeEvents[i];
      if (now >= ev.endTime) {
        for (const n of ev.nodes) {
          try { n.disconnect(); } catch {}
        }
        activeEvents.splice(i, 1);
      }
    }
  }

  function stopActiveEvents() {
    if (!actx) {
      activeEvents.length = 0;
      return;
    }
    const now = actx.currentTime;
    for (const ev of activeEvents) {
      for (const s of ev.sources) {
        try { s.stop(now + 0.12); } catch {}
      }
      for (const n of ev.nodes) {
        if (n instanceof GainNode) {
          try {
            n.gain.cancelScheduledValues(now);
            n.gain.setTargetAtTime(0.0001, now, 0.04);
          } catch {}
        }
      }
      ev.endTime = now + 0.2;
    }
  }

  /* ---------------- Eventos espaciales por Operación ---------------- */

  function playAdhan(muffled = false) {
    const gy = currentGroundY;
    const sources = [];
    const nodes = [];
    const now = actx.currentTime;
    if (!muffled) lastAdhanAt = clock;

    const minaretPos = muffled
      ? (Math.random() < 0.5 ? [-21, gy + 25, -42] : [23, gy + 28, -47])
      : (Math.random() < 0.55 ? [18.5, gy + 23, -47.5] : [32.0, gy + 24, -82.0]);

    const pan = createSpatialOut(minaretPos, muffled ? 24 : 42, muffled ? 0.45 : 0.25);
    const echo = createCanyonEcho(pan);
    nodes.push(pan, echo.input, ...echo.nodes);

    // Minaret horn / loudspeaker bandpass
    const speaker = actx.createBiquadFilter();
    speaker.type = 'bandpass';
    speaker.frequency.value = muffled ? 880 : 1080;
    speaker.Q.value = muffled ? 1.4 : 1.1;
    speaker.connect(echo.input);
    nodes.push(speaker);

    // 3 parallel vocal formants ("Aa / Oh")
    const formantMix = actx.createGain();
    formantMix.gain.value = 1.0;
    const formants = [
      [680, 5.0, 0.72],
      [1180, 6.0, 0.46],
      [2450, 6.5, 0.22]
    ];
    for (const [ff, fq, fg] of formants) {
      const bf = actx.createBiquadFilter();
      bf.type = 'bandpass';
      bf.frequency.value = ff;
      bf.Q.value = fq;
      const g = actx.createGain();
      g.gain.value = fg;
      formantMix.connect(bf);
      bf.connect(g);
      g.connect(speaker);
      nodes.push(bf, g);
    }
    nodes.push(formantMix);

    // Maqam Hijaz melodic phrases (D4=62, Eb4=63, F#4=66, G4=67, A4=69)
    const phrases = [
      [[62, 0.9], [66, 0.75], [67, 1.35], [66, 0.65], [63, 0.7], [62, 1.4]],
      [[67, 0.85], [69, 1.15], [67, 0.65], [66, 0.85], [63, 0.8], [62, 1.6]]
    ];

    const voiceGain = actx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.connect(formantMix);
    nodes.push(voiceGain);

    const oscMain = actx.createOscillator();
    oscMain.type = 'sawtooth';
    const oscSub = actx.createOscillator();
    oscSub.type = 'triangle';
    const subGain = actx.createGain();
    subGain.gain.value = 0.45;
    oscMain.connect(voiceGain);
    oscSub.connect(subGain);
    subGain.connect(voiceGain);
    nodes.push(subGain);

    // Subtle vocal vibrato
    const vib = actx.createOscillator();
    vib.type = 'sine';
    vib.frequency.value = 5.2;
    const vibGain = actx.createGain();
    vibGain.gain.value = 6.5;
    vib.connect(vibGain);
    vibGain.connect(oscMain.detune);
    vibGain.connect(oscSub.detune);
    nodes.push(vibGain);

    let cursor = now + 0.08;
    const peakGain = muffled ? 0.14 : 0.28;
    for (let pIdx = 0; pIdx < phrases.length; pIdx++) {
      const ph = phrases[pIdx];
      const phStart = cursor;
      let phDur = 0;
      for (let nIdx = 0; nIdx < ph.length; nIdx++) {
        const [midi, dur] = ph[nIdx];
        const freq = Math.max(40, mtof(midi));
        if (nIdx === 0) {
          oscMain.frequency.setValueAtTime(freq, cursor);
          oscSub.frequency.setValueAtTime(freq * 0.5, cursor);
        } else {
          oscMain.frequency.exponentialRampToValueAtTime(freq, cursor + 0.12);
          oscSub.frequency.exponentialRampToValueAtTime(freq * 0.5, cursor + 0.12);
        }
        cursor += dur;
        phDur += dur;
      }
      voiceGain.gain.setValueAtTime(0.0001, phStart);
      voiceGain.gain.linearRampToValueAtTime(peakGain, phStart + 0.35);
      voiceGain.gain.setValueAtTime(peakGain * 0.9, phStart + Math.max(0.45, phDur - 0.55));
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, phStart + phDur);
      cursor += 0.75; // brief breath between phrases
    }

    const totalDur = cursor - now + 0.2;
    oscMain.start(now);
    oscMain.stop(now + totalDur);
    oscSub.start(now);
    oscSub.stop(now + totalDur);
    vib.start(now);
    vib.stop(now + totalDur);
    sources.push(oscMain, oscSub, vib);

    registerEvent(totalDur + 1.1, sources, nodes);
  }

  function playDistantMortar(pos) {
    const now = actx.currentTime;
    const pan = createSpatialOut(pos, 35, 0.32);
    const echo = createCanyonEcho(pan);
    const lp = actx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(62, now + 1.4);
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.55, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);

    const src = actx.createBufferSource();
    src.buffer = pinkNoiseBuf;
    src.connect(lp);
    lp.connect(g);
    g.connect(echo.input);
    src.start(now, Math.random() * 0.8, 1.7);

    registerEvent(2.5, [src], [pan, echo.input, ...echo.nodes, lp, g]);
  }

  function playBirds() {
    const gy = currentGroundY;
    const now = actx.currentTime;
    const pan = createSpatialOut([(Math.random() < 0.5 ? -1 : 1) * 11, gy + 14, -34], 22, 0.45);
    const sources = [];
    const nodes = [pan];
    for (let i = 0; i < 4; i++) {
      const t0 = now + i * (0.24 + Math.random() * 0.14);
      const o = actx.createOscillator();
      o.type = 'sine';
      const baseF = 2400 + Math.random() * 900;
      o.frequency.setValueAtTime(baseF, t0);
      o.frequency.exponentialRampToValueAtTime(baseF * 1.32, t0 + 0.06);
      o.frequency.exponentialRampToValueAtTime(baseF * 0.88, t0 + 0.12);
      const g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
      o.connect(g);
      g.connect(pan);
      o.start(t0);
      o.stop(t0 + 0.16);
      sources.push(o);
      nodes.push(g);
    }
    registerEvent(1.6, sources, nodes);
  }

  function playKatyusha() {
    const now = actx.currentTime;
    const side = Math.random() < 0.5 ? -1 : 1;
    const pan = createSpatialOut([side * 90, 18, -135], 40, 0.28);
    const echo = createCanyonEcho(pan);
    const sources = [];
    const nodes = [pan, echo.input, ...echo.nodes];

    // 6 staggered screaming rocket launches
    for (let i = 0; i < 6; i++) {
      const t0 = now + i * 0.32;
      const bp = actx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420 + i * 25, t0);
      bp.frequency.exponentialRampToValueAtTime(1180, t0 + 0.72);
      bp.Q.value = 3.2;

      const g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.78);

      const nSrc = actx.createBufferSource();
      nSrc.buffer = pinkNoiseBuf;
      nSrc.connect(bp);
      bp.connect(g);
      g.connect(echo.input);
      nSrc.start(t0, Math.random() * 0.5, 0.82);

      const o = actx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(340 + i * 18, t0);
      o.frequency.exponentialRampToValueAtTime(790, t0 + 0.7);
      const og = actx.createGain();
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(0.05, t0 + 0.12);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72);
      o.connect(og);
      og.connect(echo.input);
      o.start(t0);
      o.stop(t0 + 0.76);

      sources.push(nSrc, o);
      nodes.push(bp, g, og);
    }

    // Distant salvo impacts 2.4s later
    for (let j = 0; j < 4; j++) {
      const ti = now + 2.35 + j * 0.24;
      const lp = actx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, ti);
      lp.frequency.exponentialRampToValueAtTime(55, ti + 0.9);
      const ig = actx.createGain();
      ig.gain.setValueAtTime(0.0001, ti);
      ig.gain.exponentialRampToValueAtTime(0.32, ti + 0.03);
      ig.gain.exponentialRampToValueAtTime(0.0001, ti + 0.95);
      const isrc = actx.createBufferSource();
      isrc.buffer = pinkNoiseBuf;
      isrc.connect(lp);
      lp.connect(ig);
      ig.connect(echo.input);
      isrc.start(ti, Math.random() * 0.5, 1.0);
      sources.push(isrc);
      nodes.push(lp, ig);
    }

    registerEvent(4.5, sources, nodes);
  }

  function playStukaSiren() {
    const now = actx.currentTime;
    const pan = createSpatialOut([(Math.random() < 0.5 ? -1 : 1) * 110, 55, -140], 45, 0.25);
    const echo = createCanyonEcho(pan);
    const bp = actx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 820;
    bp.Q.value = 1.6;
    bp.connect(echo.input);

    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.8);
    g.gain.setValueAtTime(0.11, now + 2.3);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
    g.connect(bp);

    const o = actx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(920, now);
    o.frequency.exponentialRampToValueAtTime(420, now + 3.1);
    o.connect(g);
    o.start(now);
    o.stop(now + 3.5);

    registerEvent(4.3, [o], [pan, echo.input, ...echo.nodes, bp, g]);
  }

  function playIceCrack() {
    const gy = currentGroundY;
    const now = actx.currentTime;
    const pan = createSpatialOut([(Math.random() - 0.5) * 44, gy + 1.0, -24], 20, 0.45);
    const echo = createCanyonEcho(pan);
    const sources = [];
    const nodes = [pan, echo.input, ...echo.nodes];

    for (let i = 0; i < 3; i++) {
      const t0 = now + i * (0.09 + Math.random() * 0.12);
      const bp = actx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2500 - i * 400, t0);
      bp.frequency.exponentialRampToValueAtTime(520, t0 + 0.28);
      bp.Q.value = 5.5;
      const g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.38, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);

      const s = actx.createBufferSource();
      s.buffer = pinkNoiseBuf;
      s.connect(bp);
      bp.connect(g);
      g.connect(echo.input);
      s.start(t0, Math.random() * 0.5, 0.38);
      sources.push(s);
      nodes.push(bp, g);
    }

    registerEvent(1.8, sources, nodes);
  }

  function playWolfHowl() {
    const gy = currentGroundY;
    const now = actx.currentTime;
    const pan = createSpatialOut([(Math.random() < 0.5 ? -1 : 1) * 72, gy + 6, -92], 32, 0.32);
    const echo = createCanyonEcho(pan);
    const bp = actx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 640;
    bp.Q.value = 3.6;
    bp.connect(echo.input);

    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.45);
    g.gain.setValueAtTime(0.12, now + 1.8);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.9);
    g.connect(bp);

    const o1 = actx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(290, now);
    o1.frequency.exponentialRampToValueAtTime(495, now + 0.65);
    o1.frequency.exponentialRampToValueAtTime(465, now + 1.55);
    o1.frequency.exponentialRampToValueAtTime(325, now + 2.85);
    o1.connect(g);

    const o2 = actx.createOscillator();
    o2.type = 'sawtooth';
    o2.frequency.setValueAtTime(290 * 2, now);
    o2.frequency.exponentialRampToValueAtTime(495 * 2, now + 0.65);
    o2.frequency.exponentialRampToValueAtTime(465 * 2, now + 1.55);
    o2.frequency.exponentialRampToValueAtTime(325 * 2, now + 2.85);
    const g2 = actx.createGain();
    g2.gain.value = 0.25;
    o2.connect(g2);
    g2.connect(g);

    o1.start(now);
    o1.stop(now + 2.95);
    o2.start(now);
    o2.stop(now + 2.95);
    registerEvent(3.8, [o1, o2], [pan, echo.input, ...echo.nodes, bp, g, g2]);
  }

  function playHeliFlyover() {
    const now = actx.currentTime;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const pan = createSpatialOut([-dir * 130, 38, -70], 34, 0.35);

    const lp = actx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 230;
    lp.connect(pan);

    const masterG = actx.createGain();
    masterG.gain.setValueAtTime(0.0001, now);
    masterG.gain.linearRampToValueAtTime(0.32, now + 1.8);
    masterG.gain.setValueAtTime(0.32, now + 5.0);
    masterG.gain.exponentialRampToValueAtTime(0.0001, now + 7.2);
    masterG.connect(lp);

    // Rotor blade thump via AM modulation (~13.5 Hz)
    const rotorBase = actx.createGain();
    rotorBase.gain.value = 0.55;
    rotorBase.connect(masterG);
    const lfo = actx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 13.5;
    const lfoDepth = actx.createGain();
    lfoDepth.gain.value = 0.45;
    lfo.connect(lfoDepth);
    lfoDepth.connect(rotorBase.gain);

    const rSrc = actx.createBufferSource();
    rSrc.buffer = pinkNoiseBuf;
    rSrc.loop = true;
    rSrc.connect(rotorBase);

    // Turbine whine with Doppler drop
    const turb = actx.createOscillator();
    turb.type = 'triangle';
    turb.frequency.setValueAtTime(540, now);
    turb.frequency.exponentialRampToValueAtTime(425, now + 7.0);
    const turbG = actx.createGain();
    turbG.gain.value = 0.055;
    turb.connect(turbG);
    turbG.connect(masterG);

    rSrc.start(now);
    rSrc.stop(now + 7.3);
    lfo.start(now);
    lfo.stop(now + 7.3);
    turb.start(now);
    turb.stop(now + 7.3);

    registerEvent(7.4, [rSrc, lfo, turb], [pan, lp, masterG, rotorBase, lfoDepth, turbG], (u) => {
      const x = (-1 + 2 * u) * dir * 130;
      setSpatialPos(pan, x, 38, -70);
    });
  }

  function playRadioStatic() {
    const now = actx.currentTime;
    const bp = actx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2300;
    bp.Q.value = 2.2;
    bp.connect(eventGain);

    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    g.connect(bp);

    const s = actx.createBufferSource();
    s.buffer = pinkNoiseBuf;
    s.connect(g);
    s.start(now, Math.random() * 0.6, 0.32);

    const beep = actx.createOscillator();
    beep.type = 'sine';
    beep.frequency.value = 1860;
    const bg = actx.createGain();
    bg.gain.setValueAtTime(0.0001, now + 0.26);
    bg.gain.exponentialRampToValueAtTime(0.05, now + 0.28);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    beep.connect(bg);
    bg.connect(eventGain);
    beep.start(now + 0.26);
    beep.stop(now + 0.42);

    registerEvent(0.55, [s, beep], [bp, g, bg]);
  }

  function getAmCurve() {
    if (amCurve) return amCurve;
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * 2.4);
    }
    amCurve = curve;
    return curve;
  }

  function loadVoiceClip(url) {
    if (!actx) return Promise.resolve(null);
    if (clipBufferCache.has(url)) return Promise.resolve(clipBufferCache.get(url));
    if (clipPending.has(url)) return clipPending.get(url);
    const p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab && actx ? actx.decodeAudioData(ab) : null))
      .then((buf) => {
        if (buf) clipBufferCache.set(url, buf);
        clipPending.delete(url);
        return buf;
      })
      .catch(() => {
        clipPending.delete(url);
        return null;
      });
    clipPending.set(url, p);
    return p;
  }

  function preloadVietnamClips(kind) {
    const list = VIETNAM_CLIPS[kind];
    if (!list || !actx) return;
    for (const c of list) loadVoiceClip(c.file);
  }

  function playVoiceBroadcast(kind) {
    const list = VIETNAM_CLIPS[kind];
    if (!list?.length || !actx) return;
    const idx = clipCursor[kind] % list.length;
    clipCursor[kind] = (idx + 1) % list.length;
    const clip = list[idx];
    const isHannah = kind === 'hanoi_hannah';
    lastBroadcastAt = clock;

    loadVoiceClip(clip.file).then((voiceBuf) => {
      if (!actx || actx.state !== 'running' || !playing) return;
      if (isHannah && currentProfile !== 'vietnam_us') return;
      if (!isHannah && currentProfile !== 'vietnam_vc') return;

      const gy = currentGroundY;
      const now = actx.currentTime;
      const pos = isHannah
        ? [(Math.random() < 0.5 ? -18 : 18), gy + 11, -46]
        : [2.4, 1.1, 1.6];
      const pan = createSpatialOut(pos, isHannah ? 38 : 8, isHannah ? 0.24 : 0.45);
      const echo = createCanyonEcho(pan);

      // AM / Field radio bandpass + subtle megaphone saturation
      const hp = actx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = isHannah ? 380 : 450;
      const bp = actx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = isHannah ? 1320 : 1550;
      bp.Q.value = isHannah ? 1.55 : 1.9;
      const shaper = actx.createWaveShaper();
      shaper.curve = getAmCurve();
      shaper.oversample = 'none';

      hp.connect(bp);
      bp.connect(shaper);
      shaper.connect(echo.input);

      const dur = voiceBuf ? voiceBuf.duration : clip.dur;
      const introDelay = 0.34;
      const sources = [];
      const nodes = [pan, echo.input, ...echo.nodes, hp, bp, shaper];

      // Radio squelch / propaganda chime intro + tail static
      const statG = actx.createGain();
      statG.gain.setValueAtTime(0.0001, now);
      statG.gain.exponentialRampToValueAtTime(isHannah ? 0.08 : 0.11, now + 0.04);
      statG.gain.setValueAtTime(isHannah ? 0.032 : 0.045, now + introDelay);
      statG.gain.setValueAtTime(isHannah ? 0.032 : 0.045, now + introDelay + dur);
      statG.gain.exponentialRampToValueAtTime(isHannah ? 0.075 : 0.09, now + introDelay + dur + 0.06);
      statG.gain.exponentialRampToValueAtTime(0.0001, now + introDelay + dur + 0.28);
      statG.connect(hp);
      nodes.push(statG);

      const statSrc = actx.createBufferSource();
      statSrc.buffer = pinkNoiseBuf;
      statSrc.loop = true;
      statSrc.connect(statG);
      statSrc.start(now);
      statSrc.stop(now + introDelay + dur + 0.32);
      sources.push(statSrc);

      // Radio chime (2-note propaganda tone for Hanoi Hannah, VHF squelch beep for USMC)
      const chimeNotes = isHannah ? [[523.25, 0.02, 0.14], [659.25, 0.16, 0.16]] : [[1760, 0.02, 0.11]];
      for (const [f, off, cd] of chimeNotes) {
        const cg = actx.createGain();
        cg.gain.setValueAtTime(0.0001, now + off);
        cg.gain.exponentialRampToValueAtTime(0.11, now + off + 0.015);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + off + cd);
        cg.connect(hp);
        const co = actx.createOscillator();
        co.type = 'sine';
        co.frequency.value = f;
        co.connect(cg);
        co.start(now + off);
        co.stop(now + off + cd + 0.04);
        sources.push(co);
        nodes.push(cg);
      }

      if (voiceBuf) {
        const vg = actx.createGain();
        vg.gain.value = isHannah ? 0.88 : 0.72;
        vg.connect(hp);
        const vs = actx.createBufferSource();
        vs.buffer = voiceBuf;
        vs.connect(vg);
        vs.start(now + introDelay);
        sources.push(vs);
        nodes.push(vg);
      }

      if (subtitleCb) {
        subtitleCb(clip.who, clip.es, Math.round((dur + 1.0) * 1000));
      }
      registerEvent(dur + 1.3, sources, nodes);
    });
  }

  function playHueyFlyover() {
    const now = actx.currentTime;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const pan = createSpatialOut([-dir * 135, 34, -64], 36, 0.34);

    const lp = actx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 210;
    lp.connect(pan);

    const masterG = actx.createGain();
    masterG.gain.setValueAtTime(0.0001, now);
    masterG.gain.linearRampToValueAtTime(0.36, now + 1.9);
    masterG.gain.setValueAtTime(0.36, now + 5.2);
    masterG.gain.exponentialRampToValueAtTime(0.0001, now + 7.4);
    masterG.connect(lp);

    // Classic UH-1 Huey two-blade rotor slap (~10.8 Hz)
    const rotorBase = actx.createGain();
    rotorBase.gain.value = 0.55;
    rotorBase.connect(masterG);
    const lfo = actx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 10.8;
    const lfoDepth = actx.createGain();
    lfoDepth.gain.value = 0.45;
    lfo.connect(lfoDepth);
    lfoDepth.connect(rotorBase.gain);

    const rSrc = actx.createBufferSource();
    rSrc.buffer = pinkNoiseBuf;
    rSrc.loop = true;
    rSrc.connect(rotorBase);

    const turb = actx.createOscillator();
    turb.type = 'triangle';
    turb.frequency.setValueAtTime(490, now);
    turb.frequency.exponentialRampToValueAtTime(385, now + 7.2);
    const turbG = actx.createGain();
    turbG.gain.value = 0.048;
    turb.connect(turbG);
    turbG.connect(masterG);

    rSrc.start(now);
    rSrc.stop(now + 7.5);
    lfo.start(now);
    lfo.stop(now + 7.5);
    turb.start(now);
    turb.stop(now + 7.5);

    registerEvent(7.6, [rSrc, lfo, turb], [pan, lp, masterG, rotorBase, lfoDepth, turbG], (u) => {
      const x = (-1 + 2 * u) * dir * 135;
      setSpatialPos(pan, x, 34, -64);
    });
  }

  function playJungleCicadas() {
    const gy = currentGroundY;
    const now = actx.currentTime;
    const pan = createSpatialOut([(Math.random() < 0.5 ? -1 : 1) * 16, gy + 5, -24], 20, 0.42);
    const bp = actx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 4700;
    bp.Q.value = 4.2;
    bp.connect(pan);

    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.048, now + 0.45);
    g.gain.setValueAtTime(0.044, now + 2.5);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    g.connect(bp);

    const lfo = actx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 14;
    const lfoG = actx.createGain();
    lfoG.gain.value = 0.024;
    lfo.connect(lfoG);
    lfoG.connect(g.gain);

    const s = actx.createBufferSource();
    s.buffer = pinkNoiseBuf;
    s.loop = true;
    s.connect(g);

    s.start(now);
    s.stop(now + 3.3);
    lfo.start(now);
    lfo.stop(now + 3.3);
    registerEvent(3.5, [s, lfo], [pan, bp, g, lfoG]);
  }

  function playNoirSiren() {
    const gy = currentGroundY;
    const now = actx.currentTime;
    const pan = createSpatialOut([(Math.random() < 0.5 ? -1 : 1) * 38, gy + 4, -48], 26, 0.38);
    const echo = createCanyonEcho(pan);
    const bp = actx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 920;
    bp.Q.value = 1.4;
    bp.connect(echo.input);

    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.4);
    g.gain.setValueAtTime(0.075, now + 3.4);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);
    g.connect(bp);

    const o = actx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(610, now);
    o.frequency.exponentialRampToValueAtTime(1140, now + 1.05);
    o.frequency.exponentialRampToValueAtTime(620, now + 2.1);
    o.frequency.exponentialRampToValueAtTime(1120, now + 3.15);
    o.frequency.exponentialRampToValueAtTime(590, now + 4.15);
    o.connect(g);
    o.start(now);
    o.stop(now + 4.25);

    registerEvent(5.1, [o], [pan, echo.input, ...echo.nodes, bp, g]);
  }

  function playNoirSax() {
    const gy = currentGroundY;
    const now = actx.currentTime;
    const pan = createSpatialOut([(Math.random() < 0.5 ? -1 : 1) * 30, gy + 6, -42], 24, 0.4);
    const echo = createCanyonEcho(pan);

    const lp = actx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1350;
    lp.Q.value = 2.4;
    lp.connect(echo.input);

    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.connect(lp);

    const o = actx.createOscillator();
    o.type = 'sawtooth';
    o.connect(g);

    const vib = actx.createOscillator();
    vib.type = 'sine';
    vib.frequency.value = 5.4;
    const vg = actx.createGain();
    vg.gain.value = 8;
    vib.connect(vg);
    vg.connect(o.detune);

    // Melancholic blues motif in G minor (G4, Bb4, C5, Db5, C5, Bb4, G4)
    const notes = [[67, 0.65], [70, 0.55], [72, 0.85], [73, 0.45], [72, 0.5], [70, 0.65], [67, 1.3]];
    let cur = now + 0.05;
    for (let i = 0; i < notes.length; i++) {
      const [m, d] = notes[i];
      const f = mtof(m);
      if (i === 0) o.frequency.setValueAtTime(f, cur);
      else o.frequency.exponentialRampToValueAtTime(f, cur + 0.08);
      cur += d;
    }
    const dur = cur - now;
    g.gain.linearRampToValueAtTime(0.075, now + 0.35);
    g.gain.setValueAtTime(0.068, now + dur - 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    o.start(now);
    o.stop(now + dur + 0.05);
    vib.start(now);
    vib.stop(now + dur + 0.05);

    registerEvent(dur + 1.0, [o, vib], [pan, echo.input, ...echo.nodes, lp, g, vg]);
  }

  function dispatchEvent(name) {
    if (!actx || actx.state !== 'running') return;
    if (name === 'adhan') playAdhan(false);
    else if (name === 'desert_adhan') playAdhan(true);
    else if (name === 'mortar') playDistantMortar([(Math.random() < 0.5 ? -1 : 1) * 120, 16, -145]);
    else if (name === 'distant_artillery') playDistantMortar([(Math.random() < 0.5 ? -1 : 1) * 105, 14, -135]);
    else if (name === 'birds') playBirds();
    else if (name === 'katyusha') playKatyusha();
    else if (name === 'stuka_siren') playStukaSiren();
    else if (name === 'ice_crack') playIceCrack();
    else if (name === 'wolf_howl') playWolfHowl();
    else if (name === 'heli_flyover') playHeliFlyover();
    else if (name === 'radio_static') playRadioStatic();
    else if (name === 'noir_siren') playNoirSiren();
    else if (name === 'noir_sax') playNoirSax();
    else if (name === 'hanoi_hannah') playVoiceBroadcast('hanoi_hannah');
    else if (name === 'us_intercept') playVoiceBroadcast('us_intercept');
    else if (name === 'huey_flyover') playHueyFlyover();
    else if (name === 'jungle_cicadas') playJungleCicadas();
    else if (name === 'jungle_mortar') playDistantMortar([(Math.random() < 0.5 ? -1 : 1) * 95, 10, -125]);
  }

  function setProfile(profileId = 'urban', worldState = null) {
    const next = BED_PROFILES[profileId] ? profileId : 'urban';
    if (worldState && Number.isFinite(worldState.groundY)) {
      currentGroundY = worldState.groundY;
    }
    if (next !== currentProfile) {
      currentProfile = next;
      stopActiveEvents();
      const cfg = BED_PROFILES[currentProfile];
      nextEventAt = clock + rand(cfg.firstEvent[0], cfg.firstEvent[1]);
    }
    if (next === 'vietnam_us') preloadVietnamClips('hanoi_hannah');
    else if (next === 'vietnam_vc') preloadVietnamClips('us_intercept');
    applyBedSettings(true);
  }

  function setPlaying(active) {
    const next = !!active;
    if (playing === next) return;
    playing = next;
    if (playing) {
      const cfg = BED_PROFILES[currentProfile] || BED_PROFILES.urban;
      nextEventAt = clock + rand(cfg.firstEvent[0], cfg.firstEvent[1]);
    } else {
      stopActiveEvents();
    }
    applyBedSettings(true);
  }

  function update(dt) {
    clock += dt;
    if (!actx || actx.state !== 'running') return;

    cleanupExpiredEvents();
    const now = actx.currentTime;
    for (const ev of activeEvents) {
      if (ev.onUpdate) {
        const u = Math.min(1, Math.max(0, (now - ev.startedAt) / Math.max(0.1, ev.durationSec)));
        ev.onUpdate(u);
      }
    }

    if (!playing) return;
    const cfg = BED_PROFILES[currentProfile] || BED_PROFILES.urban;

    // Gentle wind/ambient filter breathing modulation
    if (bedLowFilt && bedHighFilt && cfg.modAmp > 0) {
      const m = Math.sin(clock * cfg.modSpeed) * 0.65 + Math.cos(clock * cfg.modSpeed * 1.7) * 0.35;
      if (currentProfile === 'stalingrado' || currentProfile === 'mostar') {
        bedLowFilt.frequency.setTargetAtTime(Math.max(40, cfg.lowF + m * cfg.modAmp), now, 0.25);
      } else {
        bedHighFilt.frequency.setTargetAtTime(Math.max(80, cfg.highF + m * cfg.modAmp), now, 0.25);
      }
    }

    if (cfg.events.length && clock >= nextEventAt) {
      let evName = pick(cfg.events);
      // Avoid firing adhan or radio voice broadcasts too close together
      if ((evName === 'adhan' || evName === 'desert_adhan') && clock - lastAdhanAt < 24 && cfg.events.some((e) => e !== evName)) {
        evName = pick(cfg.events.filter((e) => e !== 'adhan' && e !== 'desert_adhan'));
      } else if ((evName === 'hanoi_hannah' || evName === 'us_intercept') && clock - lastBroadcastAt < 14 && cfg.events.some((e) => e !== evName)) {
        evName = pick(cfg.events.filter((e) => e !== 'hanoi_hannah' && e !== 'us_intercept'));
      } else if (evName === lastEventName && cfg.events.length > 1) {
        const alts = cfg.events.filter((e) => e !== lastEventName);
        if (alts.length) evName = pick(alts);
      }
      lastEventName = evName;
      dispatchEvent(evName);
      nextEventAt = clock + rand(cfg.nextEvent[0], cfg.nextEvent[1]);
    }
  }

  function triggerNow(evName) {
    if (!actx || actx.state !== 'running') return false;
    if (evName) {
      dispatchEvent(evName);
      return true;
    }
    const cfg = BED_PROFILES[currentProfile];
    if (cfg && cfg.events.length) {
      dispatchEvent(cfg.events[0]);
      return true;
    }
    return false;
  }

  return {
    attach,
    setProfile,
    setPlaying,
    setSubtitleCallback(fn) { subtitleCb = typeof fn === 'function' ? fn : null; },
    update,
    triggerNow,
    getProfile: () => currentProfile
  };
}
