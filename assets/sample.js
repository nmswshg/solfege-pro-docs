(() => {
    const root = document.querySelector('[data-sample]');
    if (!root) return;
    const get = s => root.querySelector(s);
    const reading = root.dataset.sample === 'reading';
    const announce = get('[role=status]');
    const next = get('.try-more');
    const play = get('.try-play');
    const answerBox = get('.try-answers');
    const track = name => window.SolfegeAnalytics?.track(name, {
        sample_type: root.dataset.sample, source_page: location.pathname
    });
    const badge = get('.try-link img');
    function restoreText() {
        get('.try-link').classList.add('is-fallback');
        get('.try-link').textContent = 'App Store で見る ↗';
    }
    badge.addEventListener('error', restoreText, {once:true});
    if (badge.complete && !badge.naturalWidth) restoreText();
    // Also cover a blocked badge CDN that never finishes the request.
    window.setTimeout(() => {
        if (badge.isConnected && !badge.naturalWidth) restoreText();
    }, 3000);

    const choices = reading ? [['ミ','E'],['ソ','G'],['シ','B']] : [['ミ','長3度'],['ファ','完全4度']];
    const keys = reading ? [1,0,2] : (Math.random() < .5 ? [0,1,1] : [1,0,0]);
    let index = 0, audio, playing = false, answered = false, started = false, heard = false;
    function start() {
        if (!started) { track('practice_sample_start'); started = true; }
    }
    function render() {
        answered = false;
        heard = false;
        get('.try-count').textContent = '0' + (index + 1) + ' / 03';
        next.hidden = true;
        if (reading) {
            const key = keys[index];
            // E4, G4, B4. StaffView places the third line at the center.
            const note = get('[data-note]');
            const staffPosition = key * 2;
            const y = 58 + (4 - staffPosition) * 7;
            note.setAttribute('transform', 'translate(180 ' + y + ') scale(14)');
            note.setAttribute('href', staffPosition < 4 ? '#leland-noteQuarterUp' : '#leland-noteQuarterDown');
            get('.try-staff').setAttribute('aria-label', 'ト音記号、下から' + (key+1) + '番目の線上の音符');
        }
        announce.textContent = reading ? '五線の下から何本目か数えてみましょう。' : '再生ボタンを押して、2音を聴きましょう。';
        buttons.forEach(b => {
            b.disabled = !reading;
            b.classList.remove('is-right','is-wrong');
        });
    }
    function answer(selected) {
        if (answered || (!reading && !heard)) return;
        start();
        answered = true;
        const key = keys[index];
        buttons.forEach(b => b.disabled = true);
        buttons[key].classList.add('is-right');
        if (selected !== key) buttons[selected].classList.add('is-wrong');
        const result = selected === key ? '正解！ ' : '正解は' + choices[key][0] + '。';
        const why = reading ? '下から' + (key+1) + '本目の線は' + choices[key][0] + '（' + choices[key][1] + '）。'
            : 'ドから' + choices[key][0] + 'は' + choices[key][1] + '、半音' + (4+key) + 'つ分。';
        announce.textContent = result + why;
        if (index === 0) track('practice_sample_answer');
        if (index === 2) track('practice_sample_complete');
        next.hidden = false;
        next.textContent = index === 2 ? 'もう一度 ↻' : '次の問題 →';
        next.focus({preventScroll:true});
    }
    answerBox.style.setProperty('--answers', choices.length);
    const buttons = choices.map(([name, subtitle], i) => {
        const b = document.createElement('button');
        b.className = 'try-answer';
        b.type = 'button';
        b.textContent = name;
        const small = document.createElement('small');
        small.textContent = subtitle;
        b.append(small);
        b.addEventListener('click', () => answer(i));
        answerBox.append(b);
        return b;
    });
    next.addEventListener('click', () => {
        if (playing) return;
        index = (index+1)%3;
        if (index === 0) {
            started = false;
            if (!reading) keys.splice(0,3, ...keys.slice().reverse());
        }
        render();
        (play || buttons[0]).focus({preventScroll:true});
    });
    if (play) {
        const wave = get('.try-wave');
        for (let n=0;n<60;n++) {
            const bar = document.createElementNS(wave.namespaceURI, 'path');
            const height = 1.5 + 25 * Math.sin(Math.PI*(n%30)/30)**2 * (.42+.58*Math.cos(n*1.2)**2);
            bar.setAttribute('d', 'M'+(2+4*n)+' '+(30-height)+'v'+(2*height));
            wave.append(bar);
        }
        play.addEventListener('click', async () => {
            if (playing) return;
            playing = true;
            play.setAttribute('aria-busy','true');
            next.disabled = true;
            try {
                audio ||= new (window.AudioContext || window.webkitAudioContext)();
                await audio.resume();
                const t = audio.currentTime + .04;
                const tone = (hz, time) => {
                    const osc = audio.createOscillator();
                    const env = audio.createGain();
                    osc.frequency.value = hz;
                    env.gain.setValueAtTime(0,time);
                    env.gain.linearRampToValueAtTime(.16,time+.018);
                    env.gain.exponentialRampToValueAtTime(.0001,time+.64);
                    osc.connect(env).connect(audio.destination);
                    osc.start(time);
                    osc.stop(time+.66);
                    return osc;
                };
                tone(261.625565,t);
                const last = tone(261.625565*2**((4+keys[index])/12),t+.68);
                start();
                if (!answered) announce.textContent = '再生中…';
                await new Promise(resolve => { last.onended = resolve; });
                heard = true;
                if (!answered) {
                    buttons.forEach(b => b.disabled = false);
                    announce.textContent = 'ミかファを選びましょう。何度でも聴けます。';
                }
            } catch {
                announce.textContent = '再生できませんでした。端末の音声設定をご確認ください。';
            } finally {
                playing = false;
                next.disabled = false;
                play.setAttribute('aria-busy','false');
            }
        });
    }
    render();
    get('.try-panel').hidden = false;
})();
