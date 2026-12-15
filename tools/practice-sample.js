'use strict';

const translations = require('../data/practice-sample.json');
const modes = ['interval','reading','fretboard'];

// The home page and the store comparison share the same localized trial.
// Other Japanese entry points keep their existing introductory copy.
function practiceSample(html, file, lang) {
    const hub = file === 'free-vs-pro.html';
    if (!hub && lang !== 'ja') return html;
    const {page, quiz} = translations[lang];
    if (file === 'android-beta.html') {
        return html.replace(/(<div class="android-beta-hero__actions">[\s\S]*?<\/div>)/,
            '$1\n                <p><a class="browser-practice-link" href="/free-vs-pro/">ブラウザで無料練習する →</a></p>');
    }
    if (file === 'guides/fretboard-training.html') {
        return html.replace('<main class="article-body">', `<main class="article-body">
        <p><strong>ギターの2弦でド・レ・ミを探してみましょう。</strong>
        標準チューニングなら、開放弦のシから1フレットでド、3フレットでレ、5フレットでミです。
        <a href="/free-vs-pro/#fretboard">音と五線譜で指板の3問に挑戦する →</a></p>`);
    }
    const reading = file === 'guides/sight-reading.html';
    if (!hub && !reading && file !== 'features.html') return html;
    const kind = reading ? 'reading' : 'interval';
    const header = html.match(/<header class="page-header">[\s\S]*?<\/header>/)?.[0];
    const title = page.title || header?.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]?.trim();
    const lead = page.lead || header?.match(/<p class="page-header__subtitle">([\s\S]*?)<\/p>/)?.[1]?.trim();
    // The normal build has already applied App Store territory and URL localization.
    const store = html.match(/https:\/\/apps\.apple\.com\/[a-z]{2}\/app\/id6756626617/)?.[0];
    if (!header || !title || !lead || !store) throw Error('Missing sample content in ' + lang + '/' + file);
    const prefix = lang === 'ja' ? '' : '/' + lang.toLowerCase();
    const strings = JSON.stringify(quiz).replace(/</g, '\\u003c');
    const paths = Array.from({length: 6}, (_,i) =>
        '<path d="M0 '+(180+i*15)+' C410 '+(500-i*23)+' 670 '+(30+i*33)+' 1440 '+(330+i*26)+'"/>').join('');
    const staff = `<svg class="try-staff" viewBox="0 0 300 116" role="img" aria-label="${quiz.line.replace('{n}', '2')}">
            <path stroke="currentColor" stroke-width="1.1" d="M15 30H285 M15 44H285 M15 58H285 M15 72H285 M15 86H285"/>
            <use href="#leland-gClef" transform="translate(39 72) scale(14)" fill="currentColor"/>
            <use data-note href="#leland-noteQuarterUp" transform="translate(180 72) scale(14)" fill="#ffd676"/>
          </svg>`;
    const audio = `<button class="try-play" type="button" aria-label="${page.play}">
            <svg viewBox="0 0 44 44" width="48" height="48" aria-hidden="true"><circle cx="22" cy="22" r="22" fill="currentColor"/><path d="M18 13L32 22L18 31Z" fill="#211d16"/></svg>
            <svg class="try-wave" viewBox="0 0 240 60" aria-hidden="true"></svg>
          </button>`;
    const panel = `
    <header class="try${hub?' try-hub':''}" data-sample="${kind}" data-sample-prefix="${prefix}">
      <script type="application/json" data-sample-text>${strings}</script>
      <svg class="try-lines" viewBox="0 0 1440 520" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>
      <div class="try-layout">
        <div class="try-copy">
          <p class="try-tag"><span aria-hidden="true"></span>${hub?page.tag:reading?'譜読みガイド':'ソルフェージュPRO'}<i></i>${hub?page.count:reading?'初心者向け':'iPhone・iPad'}</p>
          <h1>${hub ? title.replace('を無料', 'を<br>無料') : title}</h1>
          <p class="try-lead">${lead}</p>
          <noscript>${page.noscript}</noscript>
        </div>
        <section class="try-panel" aria-label="${page.practice}" hidden>
          ${hub ? `<div class="try-modes" role="group" aria-label="${page.choose}">
            ${modes.map(mode => `<button type="button" data-mode="${mode}" aria-pressed="${mode === kind}">${quiz[mode].tab}</button>`).join('\n            ')}
          </div>` : ''}
          <div class="try-cap"><span>${quiz[kind].label}</span><span class="try-count" aria-label="${page.number}">01 / 03</span></div>
          <h2>${quiz[kind].question}</h2>
          ${reading ? staff : audio}
          ${hub ? `<div class="try-score" hidden>${staff}<button class="try-pluck" type="button" hidden>▶ ${page.listen}</button></div>` : ''}
          <div class="try-answers"></div>
          <div class="try-foot">
            <p role="status"></p>
            <button class="try-more" type="button" hidden>${quiz.next} →</button>
          </div>
          <div class="try-summary" hidden aria-live="polite"><strong></strong><p></p><a></a></div>
        </section>
        <div class="try-store">
          <div><strong>${hub?page.app:reading?'アプリで譜読みを練習':'アプリで無料体験'}</strong>
          <p>${page.credits}<br>${page.card}<a href="${hub?'#free-allowance':'/free-vs-pro/#free-allowance'}">${page.details}</a></p></div>
          <a class="try-link" href="${store}" data-cta-position="${hub?'free_intro':reading?'reading_sample':'features_sample'}">App Store</a>
        </div>
      </div>
    </header>`;
    if (hub) {
        if (prefix) html = html.replace(/href="\/(pricing|features|faq|support|terms|privacy)\//g, `href="${prefix}/$1/`);
        const glyphs = require('node:fs').readFileSync('src/_partials/leland.html', 'utf8');
        html = html.replace(header, glyphs + header).replace('<h2 id="table">', `
        <h2 id="web-practice">${page.heading}</h2>
        <p>${page.scope}</p>
        <ul>
            ${modes.map(mode => `<li><a href="#${mode}">${quiz[mode].tab}</a>${lang === 'ja' ? '　' : ' — '}${quiz[mode].description}</li>`).join('\n            ')}
        </ul>
        <p>${page.tuning}</p>
        <h2 id="table">`);
    }
    if (reading) html = html.replace(/<aside class="article-top-cta"[\s\S]*?<\/aside>/, '');
    return html.replace(header, panel).replace('</head>',
        '    <link rel="stylesheet" href="/assets/sample.css?v=3">\n    <script defer src="/assets/sample.js?v=3"></script>\n</head>');
}
module.exports = practiceSample;
