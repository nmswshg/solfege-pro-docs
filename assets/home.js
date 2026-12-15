(() => {
    const box = document.querySelector('.home-sounds');
    const feedback = document.querySelector('.home-result');
    const Audio = window.AudioContext || window.webkitAudioContext;
    const track = (name, data) => window.SolfegeAnalytics?.track(name, data);
    document.querySelectorAll('[data-home-trial]').forEach(link => {
        link.addEventListener('click', () => track('home_practice_click', { cta_position: link.dataset.homeTrial }));
    });
    const qr = document.querySelector('.home-qr');
    const dialog = document.querySelector('.home-code');
    if (qr && dialog?.showModal) {
        qr.hidden = false;
        qr.addEventListener('click', () => {
            dialog.showModal();
            track('home_qr_open', {cta_position: 'hero'});
        });
        dialog.addEventListener('click', event => {
            const rect = dialog.getBoundingClientRect();
            if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right ||
                event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
        });
    }
    if (!box || !feedback || !Audio) return;

    let context, active;
    function stop() {
        if (!active) return;
        active.button.removeAttribute('aria-busy');
        active.button.setAttribute('aria-label', active.button.textContent + 'を再生');
        clearTimeout(active.timer);
        active.tones.forEach(tone => tone.stop());
        active = null;
    }
    function playNote(pitch, time) {
        const tone = context.createOscillator();
        const volume = context.createGain();
        tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
        volume.gain.setValueAtTime(0, time);
        volume.gain.linearRampToValueAtTime(.16, time + .016);
        volume.gain.exponentialRampToValueAtTime(.0001, time + .74);
        tone.connect(volume).connect(context.destination);
        tone.start(time);
        tone.stop(time + .76);
        return tone;
    }
    const fallback = feedback.textContent;
    function fail(session) {
        if (active !== session) return;
        stop();
        if (context) context.close().catch(() => {});
        context = null;
        feedback.textContent = '音声設定をご確認ください。';
    }
    async function listen(button) {
        const same = active?.button === button;
        stop();
        if (same) {
            feedback.textContent = fallback;
            return;
        }
        const session = active = {button, tones: []};
        session.timer = setTimeout(() => fail(session), 5000);
        button.setAttribute('aria-busy','true');
        button.setAttribute('aria-label', button.textContent + 'の再生を停止');
        try {
            context ||= new Audio();
            await context.resume();
            if (session !== active) return;
            const steps = Number(button.dataset.steps);
            const start = context.currentTime + .04;
            session.tones.push(playNote(60, start), playNote(60 + steps, start + .59));
            feedback.textContent = steps === 3 ? '短3度　ド → ミ♭（半音3つ分）' : '長3度　ド → ミ（半音4つ分）';
            session.tones[1].onended = () => {
                if (active !== session) return;
                session.tones = [];
                stop();
                track('home_interval_listen', {cta_position: 'hero'});
            };
        } catch { fail(session); }
    }
    box.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', () => listen(button));
    });
    window.addEventListener('pagehide', stop);
    box.hidden = false;
})();
