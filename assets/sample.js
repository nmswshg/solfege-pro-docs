(() => {
    const root = document.querySelector('[data-sample]');
    if (!root) return;
    const get = s => root.querySelector(s);
    const copy = JSON.parse(get('[data-sample-text]').textContent);
    const fill = (message, values) => message.replace(/\{(\w+)\}/g, (_, key) => values[key]);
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
        get('.try-link').textContent = copy.store + ' ↗';
    }
    badge.addEventListener('error', restoreText, {once:true});
    if (badge.complete && !badge.naturalWidth) restoreText();
    // Also cover a blocked badge CDN that never finishes the request.
    window.setTimeout(() => {
        if (badge.isConnected && !badge.naturalWidth) restoreText();
    }, 3000);

    const modes = [...root.querySelectorAll('[data-mode]')];
    const summary = get('.try-summary');
    const panel = get('.try-panel');
    const pluck = get('.try-pluck');
    const exercises = {
        interval: { ...copy.interval, notes: [64,65], path: '/manual/interval/' },
        reading: { ...copy.reading, positions: [0,2,4], path: '/manual/sight-reading/' },
        // Written guitar notes sit one octave above sounding C4, D4 and E4.
        fretboard: { ...copy.fretboard, notes: [60,62,64], positions: [5,6,7], path: '/manual/fretboard/#mode' }
    };
    let task, keys, index, correct, audio, playing = false, answered, heard;
    const current = () => keys[index];
    const buttons = () => [...answerBox.children];
    function start() {
        if (root.dataset.stage !== 'ready') return;
        root.dataset.stage = 'started';
        track('practice_sample_start');
    }
    function render() {
        answered = heard = false;
        const key = current();
        get('.try-count').textContent = '0' + (index + 1) + ' / 03';
        next.hidden = summary.hidden = true;
        if (task.positions) {
            const pos = task.positions[key];
            const note = get('[data-note]');
            note.setAttribute('transform', 'translate(180 ' + (86 - pos * 7) + ') scale(14)');
            note.setAttribute('href', pos < 4 ? '#leland-noteQuarterUp' : '#leland-noteQuarterDown');
            const place = fill(pos % 2 ? copy.space : copy.line, {n: Math.floor(pos / 2) + 1});
            get('.try-staff').setAttribute('aria-label', place);
        }
        announce.textContent = task.prompt;
        buttons().forEach(b => {
            b.disabled = task === exercises.interval;
            b.classList.remove('is-right','is-wrong');
        });
    }
    function select(mode, repeat = false) {
        root.dataset.sample = mode;
        root.dataset.stage = 'ready';
        task = exercises[mode];
        index = correct = 0;
        keys = mode === 'interval' ? [0,1,Math.floor(Math.random()*2)] : mode === 'reading' ? [1,0,2] : [1,2,0];
        if (mode === 'interval' || repeat) {
            for (let i = keys.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i+1));
                [keys[i],keys[j]] = [keys[j],keys[i]];
            }
        }
        if (modes.length) {
            modes.forEach(b => b.setAttribute('aria-pressed',String(mode === b.dataset.mode)));
            get('.try-score').hidden = !task.positions;
            play.hidden = mode !== 'interval';
            pluck.hidden = mode !== 'fretboard';
            get('.try-cap span').textContent = task.label;
            get('h2').textContent = task.question;
        }
        answerBox.style.setProperty('--answers',task.choices.length);
        answerBox.replaceChildren(...task.choices.map(([name,subtitle],i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'try-answer';
            b.textContent = name;
            b.append(Object.assign(document.createElement('small'),{textContent:subtitle}));
            b.addEventListener('click',() => answer(i));
            return b;
        }));
        render();
    }
    function answer(selected) {
        if (answered || playing || (task === exercises.interval && !heard)) return;
        start();
        answered = true;
        const key = current(), options = buttons();
        options.forEach(b => b.disabled = true);
        options[key].classList.add('is-right');
        if (selected === key) correct++;
        else options[selected].classList.add('is-wrong');
        const [note, label] = task.choices[key];
        const result = selected === key ? copy.correct
            : fill(task === exercises.fretboard ? copy.fretAnswer : copy.answer, {note});
        const explanation = fill(task.explain, {
            note, label, pitch: task.pitches?.[key], n: (task === exercises.interval ? 4 : 1) + key
        });
        announce.textContent = result + ' ' + explanation;
        if (index === 0) {
            root.dataset.stage = 'answered';
            track('practice_sample_answer');
        }
        if (index === 2) {
            root.dataset.stage = 'completed';
            summary.hidden = false;
            summary.querySelector('strong').textContent = fill(copy.score, {n: correct});
            summary.querySelector('p').textContent = correct === 3 ? task.advance : task.review;
            const link = summary.querySelector('a');
            link.href = root.dataset.samplePrefix + task.path;
            link.textContent = task.guide + ' →';
            track('practice_sample_complete');
        }
        next.hidden = false;
        next.textContent = index === 2 ? copy.again + ' ↻' : copy.next + ' →';
        next.focus({preventScroll:true});
        if (!summary.hidden) summary.scrollIntoView({block:"nearest"});
    }
    next.addEventListener('click', () => {
        if (playing || !answered) return;
        if (index === 2) select(root.dataset.sample,true);
        else { index++; render(); }
        (task === exercises.interval ? play : buttons()[0]).focus({preventScroll:true});
    });

    function tone(midi,time) {
        const osc = audio.createOscillator(), env = audio.createGain();
        osc.frequency.value = 440 * 2**((midi-69)/12);
        env.gain.setValueAtTime(0,time);
        env.gain.linearRampToValueAtTime(.16,time+.018);
        env.gain.exponentialRampToValueAtTime(.0001,time+.64);
        osc.connect(env).connect(audio.destination);
        osc.start(time);
        osc.stop(time+.66);
        return osc;
    }
    async function listen({currentTarget:button}) {
        if (playing) return;
        playing = true;
        button.setAttribute('aria-busy','true');
        modes.forEach(b => b.disabled = true);
        next.disabled = true;
        const oldStatus = announce.textContent;
        let timeout;
        try {
            audio ||= new (window.AudioContext || window.webkitAudioContext)();
            const limit = new Promise((_,reject) => { timeout = setTimeout(reject,5000); });
            await Promise.race([audio.resume(),limit]);
            const t = audio.currentTime + .04;
            const interval = task === exercises.interval;
            if (interval) tone(60,t);
            const last = tone(task.notes[current()],t+(interval ? .68 : 0));
            start();
            if (!answered) announce.textContent = copy.playing;
            await Promise.race([new Promise(resolve => { last.onended = resolve; }),limit]);
            heard = true;
            if (!answered) {
                buttons().forEach(b => b.disabled = false);
                announce.textContent = task.heard;
            } else announce.textContent = oldStatus;
        } catch {
            if (audio) { audio.close().catch(() => {}); audio = null; }
            announce.textContent = copy.error;
        } finally {
            clearTimeout(timeout);
            playing = false;
            modes.forEach(b => b.disabled = false);
            next.disabled = false;
            button.removeAttribute('aria-busy');
        }
    }
    if (play) {
        const wave = get('.try-wave');
        for (let n=0;n<60;n++) {
            const bar = document.createElementNS(wave.namespaceURI, 'path');
            const height = 1.5 + 25 * Math.sin(Math.PI*(n%30)/30)**2 * (.42+.58*Math.cos(n*1.2)**2);
            bar.setAttribute('d', 'M'+(2+4*n)+' '+(30-height)+'v'+2*height);
            wave.append(bar);
        }
        play.addEventListener('click',listen);
    }
    pluck?.addEventListener('click',listen);
    const valid = name => modes.some(b => b.dataset.mode === name);
    function activate(mode) {
        if (!valid(mode) || playing) return;
        if (mode !== root.dataset.sample) select(mode);
        panel.scrollIntoView({block:'nearest'});
    }
    modes.forEach(b => b.addEventListener('click',() => {
        activate(b.dataset.mode);
        history.replaceState(null,'','#' + b.dataset.mode);
    }));
    if (modes.length) {
        document.querySelectorAll('a[href^="#"]').forEach(link => {
            const mode = link.hash.slice(1);
            if (valid(mode)) link.addEventListener('click',() => activate(mode));
        });
        window.addEventListener('hashchange',() => activate(location.hash.slice(1)));
    }
    const initial = location.hash.slice(1);
    select(valid(initial) ? initial : root.dataset.sample);
    panel.hidden = false;
})();
