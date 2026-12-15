import { StoryEngine } from '../core/story-engine.js?v=12.0.2';
import { formatText } from '../core/text-template.js?v=12.0.2';
import { renderTappableEnglish } from '../core/word-dictionary.js?v=12.0.2';
import { playVoice, setTalkStateListener, stopVoice } from '../core/audio-player.js?v=12.0.2';
import { renderChibiPuppet, getSpeakerAvatarImg } from '../fx/puppet-controller.js?v=12.0.2';
import { renderAmbientFx, spawnHearts, spawnCorrectFx } from '../fx/ambient-fx.js?v=12.0.2';
import { sfx } from '../fx/sfx-synth.js?v=12.0.2';
import { mountScene } from '../core/scene-manager.js?v=12.0.2';
import { renderMapScene } from './map-scene.js?v=12.0.2';
import { renderWardrobeScene } from './wardrobe-scene.js?v=12.0.2';
import { openSocialDonateModal } from './social-donate-modal.js?v=12.0.2';
import { store, showToast, applySettingsToDOM, getAdminQaFlags } from '../core/state.js?v=12.0.2';

const SPEAKER_ICON_SVG = `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;

export function renderStoryScene(root, { episodeFile }) {
  let engine = null;
  let epData = null;
  let phase = 'learn';
  let learnIdx = 0;
  let practiceIdx = 0;
  let stepSeq = 0;

  root.innerHTML = `<div style="padding:32px;text-align:center;font-weight:700;">Đang mở hành trình...</div>`;

  const epUrl = episodeFile + (episodeFile.includes('?') ? '&' : '?') + 'v=11.7';
  fetch(epUrl, { cache: 'no-store' })
    .then((r) => r.json())
    .then((data) => {
      epData = data;
      (epData.preload_images || []).forEach((src) => { const im = new Image(); im.src = src; });
      engine = new StoryEngine(epData);
      renderCurrentPhase();
    })
    .catch(() => {
      root.innerHTML = `<div style="padding:24px;">Không tải được tập truyện. Hãy chạy game qua <code>python -m http.server 8000</code> hoặc link GitHub Pages!</div>`;
    });

  function stepBarHtml() {
    const s1 = phase === 'learn' ? 'active' : 'done';
    const s2 = phase === 'practice' ? 'active' : phase === 'story' ? 'done' : '';
    const s3 = phase === 'story' ? 'active' : '';
    return `
      <div class="step-bar">
        <div class="step-pill ${s1}">1. Học chữ</div>
        <div class="step-pill ${s2}">2. Thực hành</div>
        <div class="step-pill ${s3}">3. Câu chuyện</div>
      </div>
    `;
  }

  function renderCurrentPhase() {
    stepSeq += 1;
    stopVoice();
    if (phase === 'learn') renderLearnStep();
    else if (phase === 'practice') renderPracticeStep();
    else renderStoryBeat();
  }

  // ---------------------------------------------------------
  // STEP 1: HOC CHU (BUOC NGHE HET AUDIO MOI MO NUT TIEP THEO)
  // ---------------------------------------------------------
  function renderLearnStep() {
    const mySeq = ++stepSeq;
    const cards = epData.learn_cards || [];
    if (!cards.length) { phase = 'practice'; return renderCurrentPhase(); }
    const card = cards[learnIdx];
    const nextLabel = learnIdx < cards.length - 1 ? 'Thẻ tiếp theo →' : 'Sang bước 2: Thực hành →';

    root.innerHTML = `
      ${stepBarHtml()}
      <div class="learn-wrap" style="background-image:url('${epData.background_image}');">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <button class="icon-btn" id="btn-back-map">← Bản đồ</button>
          <div style="display:flex;align-items:center;gap:6px;">
            ${getAdminQaFlags().skipAudio ? `<button class="icon-btn" id="btn-admin-jump-story" style="background:#eef2ff;color:#3730a3;border-color:#a5b4fc;font-weight:800;">⚡ Vào Truyện</button>` : ''}
            <span class="badge-pill">Thẻ ${learnIdx + 1} / ${cards.length}</span>
          </div>
        </div>

        <div class="vocab-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="badge-pill">${epData.city} · Từ thực chiến</span>
            <button class="btn btn-secondary" id="btn-say-card" style="min-height:42px;padding:6px 12px;font-size:13px;">
              ${SPEAKER_ICON_SVG} Nghe đọc
            </button>
          </div>
          <div style="font-size:26px;font-weight:800;color:#194a7a;margin-top:6px;line-height:1.35;">${renderTappableEnglish(card.en)}</div>
          <div style="font-size:11.5px;color:var(--text-muted);">Chạm vào bất kỳ từ tiếng Anh nào ở trên để tra từ điển</div>
          <div style="font-size:14px;color:var(--accent-warm-dark);font-weight:700;">Cách đọc gợi nhớ: ${card.phonetic}</div>
          <div style="font-size:17px;font-weight:700;color:var(--text-main);">${card.vi}</div>
          <div class="grammar-drawer" style="margin-top:6px;">
            <img class="grammar-dofyn-mini" src="assets/images/dofyn/dofyn_main.webp?v=12.0.2" alt="Bé Dofyn" />
            <div><strong>Mẹo nhớ nhanh:</strong> ${card.tip}</div>
          </div>
        </div>

        <div style="margin-top:auto;display:flex;gap:8px;">
          ${learnIdx > 0 ? `<button class="btn btn-secondary" id="btn-prev-card" style="flex:1;">← Thẻ trước</button>` : ''}
          <button class="btn btn-primary" id="btn-next-card" style="flex:2;opacity:0.55;" disabled>
            Đang đọc... (nghe hết nhé)
          </button>
        </div>
      </div>
    `;

    const nextBtn = root.querySelector('#btn-next-card');
    let hasHeard = false;

    function lockNext(text) {
      nextBtn.disabled = true;
      nextBtn.style.opacity = '0.55';
      nextBtn.textContent = text;
    }
    function unlockNext() {
      hasHeard = true;
      nextBtn.disabled = false;
      nextBtn.style.opacity = '1';
      nextBtn.textContent = nextLabel;
    }

    const adminSkip = getAdminQaFlags().skipAudio;
    async function speakAndUnlock() {
      if (adminSkip) {
        unlockNext();
        playVoice({ fallbackText: card.en, lang: 'en-US' });
        return;
      }
      lockNext('Đang đọc... (nghe hết nhé)');
      const res = await playVoice({ fallbackText: card.en, lang: 'en-US' });
      if (mySeq !== stepSeq) return;
      if (res?.blocked) {
        lockNext('Bấm "Nghe đọc" ở trên để nghe nhé');
        return;
      }
      if (!res?.cancelled) unlockNext();
    }

    root.querySelector('#btn-say-card').onclick = () => {
      speakAndUnlock();
    };
    speakAndUnlock();

    root.querySelector('#btn-back-map').onclick = () => { stopVoice(); sfx.pop(); mountScene(renderMapScene); };
    const jumpStoryBtn1 = root.querySelector('#btn-admin-jump-story');
    if (jumpStoryBtn1) jumpStoryBtn1.onclick = () => { stopVoice(); sfx.pop(); phase = 'story'; renderCurrentPhase(); };
    if (learnIdx > 0) {
      root.querySelector('#btn-prev-card').onclick = () => { stopVoice(); sfx.pop(); learnIdx--; renderLearnStep(); };
    }
    nextBtn.onclick = () => {
      if (!hasHeard || nextBtn.disabled) return;
      stopVoice();
      sfx.pop();
      if (learnIdx < cards.length - 1) {
        learnIdx++;
        renderLearnStep();
      } else {
        phase = 'practice';
        practiceIdx = 0;
        renderCurrentPhase();
      }
    };
  }

  // ---------------------------------------------------------
  // STEP 2: THUC HANH NHE (CHONG BAM NHANH NHAY BUOC)
  // ---------------------------------------------------------
  function renderPracticeStep() {
    const mySeq = ++stepSeq;
    const drills = epData.practice_drills || [];
    if (!drills.length) { phase = 'story'; return renderCurrentPhase(); }
    const drill = drills[practiceIdx];
    let lockedTransition = false;

    root.innerHTML = `
      ${stepBarHtml()}
      <div class="learn-wrap" style="background-image:url('${epData.background_image}');">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <button class="icon-btn" id="btn-back-map">← Bản đồ</button>
          <div style="display:flex;align-items:center;gap:6px;">
            ${getAdminQaFlags().skipAudio ? `<button class="icon-btn" id="btn-admin-jump-story" style="background:#eef2ff;color:#3730a3;border-color:#a5b4fc;font-weight:800;">⚡ Vào Truyện</button>` : ''}
            <span class="badge-pill">Thực hành ${practiceIdx + 1} / ${drills.length}</span>
          </div>
        </div>

        <div class="vocab-card" id="practice-box"></div>
      </div>
    `;

    root.querySelector('#btn-back-map').onclick = () => { stopVoice(); sfx.pop(); mountScene(renderMapScene); };
    const jumpStoryBtn2 = root.querySelector('#btn-admin-jump-story');
    if (jumpStoryBtn2) jumpStoryBtn2.onclick = () => { stopVoice(); sfx.pop(); phase = 'story'; renderCurrentPhase(); };
    const box = root.querySelector('#practice-box');

    if (drill.type === 'listen_pick') {
      box.innerHTML = `
        <div style="font-weight:800;color:var(--accent-warm-dark);">${drill.prompt}</div>
        <button class="btn btn-primary" id="btn-listen-drill" style="width:100%;">${SPEAKER_ICON_SVG} Bấm để nghe câu tiếng Anh</button>
        <div class="choice-list" id="drill-options"></div>
      `;
      const sayTarget = () => playVoice({ fallbackText: drill.target_en, lang: 'en-US' });
      box.querySelector('#btn-listen-drill').onclick = sayTarget;
      sayTarget();

      const opts = box.querySelector('#drill-options');
      opts.innerHTML = drill.options
        .map((o, idx) => `<button class="choice-btn" data-idx="${idx}"><strong>${o.en}</strong><span>${o.vi}</span></button>`)
        .join('');
      opts.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.onclick = async () => {
          if (lockedTransition) return;
          const picked = drill.options[Number(btn.dataset.idx)];
          if (!picked.correct) {
            sfx.wrong();
            showToast('Nghe kỹ lại một chút rồi chọn lại nhé!');
            return;
          }
          lockedTransition = true;
          sfx.correct(); spawnCorrectFx();
          showToast('Chính xác! Nhớ mặt chữ quá tốt!');
          if (!getAdminQaFlags().skipAudio) await playVoice({ fallbackText: drill.target_en, lang: 'en-US' });
          if (mySeq !== stepSeq) return;
          if (practiceIdx < drills.length - 1) { practiceIdx++; renderPracticeStep(); }
          else { phase = 'story'; renderCurrentPhase(); }
        };
      });
    } else if (drill.type === 'build_sentence') {
      const tokens = [...drill.target_tokens, ...(drill.distractors || [])].sort(() => Math.random() - 0.5);
      const selectedIndices = [];
      let wrongAttempts = 0;
      const targetSentence = drill.target_tokens.join(' ');
      box.innerHTML = `
        <div style="font-weight:800;color:var(--accent-warm-dark);">${drill.prompt}</div>
        <div class="lego-zone" id="lego-zone"></div>
        <div class="lego-bank" id="lego-bank"></div>
        <div id="lego-hint-box" style="display:none;background:linear-gradient(135deg,#fffbeb,#fef3c7);border:1.5px solid #f59e0b;border-radius:14px;padding:10px 12px;text-align:left;width:100%;">
          <div style="font-size:12.5px;font-weight:800;color:#92400e;margin-bottom:4px;">💡 Gợi ý từ Bé Dofyn (sau 5 lần thử):</div>
          <div style="font-size:15px;font-weight:800;color:#1e293b;margin-bottom:8px;">"${targetSentence}"</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary" id="btn-hint-listen" style="min-height:36px;padding:5px 10px;font-size:12.5px;">🔊 Nghe mẫu</button>
            <button type="button" class="btn btn-primary" id="btn-hint-autofill" style="min-height:36px;padding:5px 10px;font-size:12.5px;">✨ Xếp sẵn giúp mình</button>
          </div>
        </div>
        <button class="btn btn-green" id="btn-check-lego" style="width:100%;">Kiểm tra & Vào Câu Chuyện</button>
      `;
      const zone = box.querySelector('#lego-zone');
      const bank = box.querySelector('#lego-bank');
      const hintBox = box.querySelector('#lego-hint-box');

      function drawLego() {
        zone.innerHTML = selectedIndices.length
          ? selectedIndices.map((tokIdx, pos) => `<button class="lego-chip" data-rm="${pos}">${tokens[tokIdx]}</button>`).join('')
          : `<span style="color:var(--text-muted);font-size:13px;align-self:center;">Chạm vào các mảnh chữ bên dưới để ghép...</span>`;
        bank.innerHTML = tokens
          .map((t, i) => `<button class="lego-chip" data-add="${i}" ${selectedIndices.includes(i) ? 'style="opacity:0.35;" disabled' : ''}>${t}</button>`)
          .join('');
        zone.querySelectorAll('[data-rm]').forEach((b) => {
          b.onclick = () => { if (lockedTransition) return; sfx.pop(); selectedIndices.splice(Number(b.dataset.rm), 1); drawLego(); };
        });
        bank.querySelectorAll('[data-add]').forEach((b) => {
          b.onclick = () => { if (lockedTransition) return; sfx.pop(); selectedIndices.push(Number(b.dataset.add)); drawLego(); };
        });
      }
      drawLego();

      box.querySelector('#btn-hint-listen').onclick = () => {
        if (lockedTransition) return;
        sfx.pop();
        playVoice({ fallbackText: targetSentence, lang: 'en-US' });
      };

      box.querySelector('#btn-hint-autofill').onclick = () => {
        if (lockedTransition) return;
        sfx.pop();
        selectedIndices.length = 0;
        const used = new Set();
        for (const word of drill.target_tokens) {
          const idx = tokens.findIndex((t, i) => t === word && !used.has(i));
          if (idx !== -1) {
            used.add(idx);
            selectedIndices.push(idx);
          }
        }
        drawLego();
        showToast('Đã xếp đúng thứ tự rồi, bấm "Kiểm tra" để tiếp tục nhé!');
      };

      box.querySelector('#btn-check-lego').onclick = async () => {
        if (lockedTransition) return;
        const builtSentence = selectedIndices.map((i) => tokens[i]).join(' ');
        if (builtSentence === targetSentence) {
          lockedTransition = true;
          const checkBtn = box.querySelector('#btn-check-lego');
          checkBtn.disabled = true;
          checkBtn.textContent = 'Đang đọc câu hoàn chỉnh...';
          sfx.correct(); spawnCorrectFx();
          showToast('Tuyệt vời! Nghe lại câu vừa ghép nhé!');
          if (!getAdminQaFlags().skipAudio) await playVoice({ fallbackText: targetSentence, lang: 'en-US' });
          if (mySeq !== stepSeq) return;
          if (practiceIdx < drills.length - 1) { practiceIdx++; renderPracticeStep(); }
          else { phase = 'story'; renderCurrentPhase(); }
        } else {
          wrongAttempts += 1;
          sfx.wrong();
          if (wrongAttempts >= 5) {
            hintBox.style.display = 'block';
            showToast('Bé Dofyn vừa mở gợi ý bên dưới cho bạn rồi nè! 💡');
          } else {
            showToast(`Chưa đúng thứ tự, chạm vào mảnh chữ để xếp lại nhé! (${wrongAttempts}/5)`);
          }
        }
      };
    }
  }

  // ---------------------------------------------------------
  // STEP 3: STORY THUC CHIEN (BUOC NGHE HET AUDIO MOI QUA CANH)
  // ---------------------------------------------------------
  function renderStoryBeat() {
    const mySeq = ++stepSeq;
    stopVoice();
    const beat = engine.currentBeat;
    const ep = engine.episode;
    const activeBg = beat.bg || ep.background_image;
    const locLabel = beat.location_badge || ep.city;
    let lockedChoice = false;

    root.innerHTML = `
      ${stepBarHtml()}
      <div class="story-stage">
        <div class="backdrop-canvas" id="stage-backdrop" style="background-image:url('${activeBg}');">
          <button class="icon-btn" id="btn-back-map" style="position:absolute;top:10px;left:10px;z-index:15;">← Bản đồ</button>
          <span class="badge-pill" style="position:absolute;top:12px;right:10px;z-index:15;max-width:calc(100% - 118px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${locLabel}</span>
          ${Array.isArray(ep.trio_cast) && ep.trio_cast.length ? `
            <div class="trio-cast-bar ${ep.trio_cast.length >= 4 ? 'trio-cast-bar--quad' : ''}" aria-label="Hội thoại ${ep.trio_cast.length} người">
              ${ep.trio_cast.map((m) => {
                const isAct = (beat.speaker || 'player') === m.id;
                const imgSrc = getSpeakerAvatarImg(m.id);
                return `
                  <div class="trio-pill ${isAct ? 'is-speaking' : ''}">
                    <img src="${imgSrc}" alt="${m.label}" />
                    <span>${m.label}</span>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
          <div class="puppet-slot" id="puppet-slot">
            ${beat.comic_badge ? `<div class="comic-tag">${formatText(beat.comic_badge)}</div>` : ''}
            ${renderChibiPuppet(beat.speaker || 'player')}
          </div>
        </div>
        <div class="dialogue-panel" id="dialogue-panel"></div>
      </div>
    `;

    renderAmbientFx(root.querySelector('#stage-backdrop'), ep.ambient);

    const puppetSlot = root.querySelector('#puppet-slot');
    if (beat.puppet_fx) puppetSlot.classList.add(`fx-${beat.puppet_fx}`);

    setTalkStateListener((isTalking) => {
      puppetSlot.classList.toggle('is-talking', isTalking);
    });

    root.querySelector('#btn-back-map').onclick = () => { stopVoice(); sfx.pop(); mountScene(renderMapScene); };

    const panel = root.querySelector('#dialogue-panel');

    if (beat.type === 'stamp_reward') {
      engine.completeEpisode();
      applySettingsToDOM();
      sfx.stamp();
      spawnHearts(8);
      const giftedNames = (ep.reward_items || [])
        .map((id) => store.catalog.find((c) => c.id === id)?.name)
        .filter(Boolean);
      const giftBannerHtml = giftedNames.length
        ? `<div style="background:linear-gradient(135deg,#fffbeb,#fef3c7);border:1.5px solid #f59e0b;border-radius:12px;padding:8px 12px;font-size:13px;font-weight:700;color:#92400e;width:100%;">
             🎁 Quà tặng bản đồ mới: ${giftedNames.join(' · ')} — Đã cất vào Tủ Đồ!
           </div>`
        : '';
      panel.innerHTML = `
        <div style="text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center;">
          <div class="fx-stamp-slam badge-pill" style="font-size:16px;padding:8px 16px;border-width:2px;">
            ${ep.reward_stamp.name}
          </div>
          ${giftBannerHtml}
          <div class="text-vi">${formatText(beat.text_vi)}</div>
          <div style="display:flex;gap:8px;width:100%;margin-top:4px;">
            <button class="btn btn-primary" id="btn-finish-map" style="flex:1;">Về Bản Đồ</button>
            ${giftedNames.length
              ? `<button class="btn btn-secondary" id="btn-finish-wardrobe" style="flex:1;">🎁 Mở Tủ Đồ</button>`
              : `<button class="btn btn-pink" id="btn-finish-donate" style="flex:1;">Ủng hộ Team</button>`}
          </div>
        </div>
      `;
      panel.querySelector('#btn-finish-map').onclick = () => { sfx.pop(); mountScene(renderMapScene); };
      const wardBtn = panel.querySelector('#btn-finish-wardrobe');
      if (wardBtn) wardBtn.onclick = () => { sfx.pop(); mountScene(renderWardrobeScene); };
      const donBtn = panel.querySelector('#btn-finish-donate');
      if (donBtn) donBtn.onclick = () => { sfx.pop(); openSocialDonateModal(); };
      return;
    }

    const speakerLabel = formatText(beat.speaker_label || 'Nhân vật');
    const grammarBtnHtml = beat.grammar_tip ? `<button class="icon-btn" id="btn-grammar-tip">Mẹo</button>` : '';
    const listenBtnHtml = beat.text_en ? `<button class="icon-btn" id="btn-replay-voice" title="Nghe lại">${SPEAKER_ICON_SVG}</button>` : '';

    let bodyHtml = `
      <div class="speaker-row">
        <span class="speaker-name">${speakerLabel}</span>
        <div style="display:flex;gap:6px;">${grammarBtnHtml}${listenBtnHtml}</div>
      </div>
      <div id="grammar-slot" class="hidden"></div>
    `;
    if (beat.text_en) bodyHtml += `<div class="text-en">${renderTappableEnglish(beat.text_en)}</div><div style="font-size:11px;color:var(--text-muted);margin-top:-4px;">Chạm từng từ màu xanh để xem nghĩa & phiên âm</div>`;
    if (beat.text_vi) bodyHtml += `<div class="text-vi">${formatText(beat.text_vi)}</div>`;
    if (beat.branch_choice) bodyHtml += `<div><span class="badge-pill" style="background:#eef2ff;color:#4338ca;border-color:#a5b4fc;font-size:11px;">💬 Chọn theo gu bạn — phản ứng sẽ đổi theo lựa chọn!</span></div>`;
    if (beat.prompt) bodyHtml += `<div style="font-weight:800;color:var(--accent-warm-dark);">${formatText(beat.prompt)}</div>`;

    const adminSkipStory = getAdminQaFlags().skipAudio;
    if (beat.type === 'dialogue' || beat.type === 'narration') {
      const needsAudio = Boolean(beat.text_en) && !adminSkipStory;
      bodyHtml += `<button class="btn btn-primary" id="btn-next-beat" style="width:100%;margin-top:4px;${needsAudio ? 'opacity:0.55;' : ''}" ${needsAudio ? 'disabled' : ''}>${needsAudio ? 'Đang nghe câu thoại...' : (adminSkipStory && beat.text_en ? '⚡ Tiếp tục ngay →' : 'Tiếp tục →')}</button>`;
    } else if (beat.type === 'choice') {
      bodyHtml += `<div class="choice-list" id="choice-list"></div>`;
    }

    panel.innerHTML = bodyHtml;

    if (beat.grammar_tip) {
      const tipSlot = panel.querySelector('#grammar-slot');
      panel.querySelector('#btn-grammar-tip').onclick = () => {
        sfx.pop();
        tipSlot.classList.toggle('hidden');
        tipSlot.innerHTML = `
          <div class="grammar-drawer">
            <img class="grammar-dofyn-mini" src="assets/images/dofyn/dofyn_main.webp?v=12.0.2" alt="Bé Dofyn" />
            <div><strong>${beat.grammar_tip.title}:</strong> ${beat.grammar_tip.explain}</div>
          </div>
        `;
      };
    }

    const nextBeatBtn = panel.querySelector('#btn-next-beat');
    let beatHeard = !beat.text_en || adminSkipStory;

    async function playBeatAudio() {
      if (adminSkipStory) {
        beatHeard = true;
        playVoice({ fileUrl: beat.voice_en, fallbackText: beat.text_en, lang: 'en-US' });
        return;
      }
      if (nextBeatBtn) {
        nextBeatBtn.disabled = true;
        nextBeatBtn.style.opacity = '0.55';
        nextBeatBtn.textContent = 'Đang nghe câu thoại...';
      }
      const res = await playVoice({ fileUrl: beat.voice_en, fallbackText: beat.text_en, lang: 'en-US' });
      if (mySeq !== stepSeq) return;
      if (res?.blocked && nextBeatBtn) {
        nextBeatBtn.textContent = 'Bấm nút Loa để nghe câu thoại nhé';
        return;
      }
      if (!res?.cancelled) {
        beatHeard = true;
        if (nextBeatBtn) {
          nextBeatBtn.disabled = false;
          nextBeatBtn.style.opacity = '1';
          nextBeatBtn.textContent = 'Tiếp tục →';
        }
      }
    }

    if (beat.text_en) {
      panel.querySelector('#btn-replay-voice').onclick = playBeatAudio;
      playBeatAudio();
    }

    if (nextBeatBtn) {
      nextBeatBtn.onclick = () => {
        if (!beatHeard || nextBeatBtn.disabled) return;
        nextBeatBtn.disabled = true;
        stopVoice();
        sfx.pop();
        engine.goTo(beat.next);
        renderStoryBeat();
      };
    }

    if (beat.type === 'choice') {
      const list = panel.querySelector('#choice-list');
      list.innerHTML = beat.options
        .map((o, idx) => `<button class="choice-btn" data-idx="${idx}"><strong>${o.label}</strong>${o.sub ? `<span>${o.sub}</span>` : ''}</button>`)
        .join('');
      list.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.onclick = async () => {
          if (lockedChoice) return;
          const opt = beat.options[Number(btn.dataset.idx)];
          if (opt.correct === false) {
            sfx.wrong();
            showToast(formatText(opt.wrong_msg || 'Thử lại lựa chọn khác nhé!'));
            return;
          }
          lockedChoice = true;
          list.querySelectorAll('.choice-btn').forEach((b) => { b.disabled = true; if (b !== btn) b.style.opacity = '0.45'; });
          sfx.correct(); spawnCorrectFx();
          if (opt.set_flag) engine.setFlag(opt.set_flag);
          if (opt.speak_en) {
            const oldTag = puppetSlot.querySelector('.comic-tag');
            if (oldTag) oldTag.remove();
            const speechBubble = document.createElement('div');
            speechBubble.className = 'comic-tag';
            speechBubble.textContent = `🗣️ ${opt.label}`;
            puppetSlot.prepend(speechBubble);
            const matchedCard = (ep.learn_cards || []).find(
              (c) => c.voice_en && (c.en === opt.speak_en || c.en === opt.label)
            );
            const choiceFileUrl = opt.voice_en || (matchedCard ? matchedCard.voice_en : undefined);
            if (adminSkipStory) {
              await new Promise((r) => setTimeout(r, 150));
            } else {
              await playVoice({ fileUrl: choiceFileUrl, fallbackText: opt.speak_en, lang: 'en-US' });
              if (mySeq !== stepSeq) return;
              await new Promise((r) => setTimeout(r, 380));
            }
          } else {
            await new Promise((r) => setTimeout(r, 220));
          }
          if (mySeq !== stepSeq) return;
          engine.goTo(opt.next);
          renderStoryBeat();
        };
      });
    }
  }

  return () => {
    stepSeq += 1;
    stopVoice();
    setTalkStateListener(null);
  };
}
