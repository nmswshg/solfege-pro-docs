'use strict';

// Japanese discovery pilot. The localized title and lead come from the page.
function practiceSample(html, file, lang) {
    if (lang !== 'ja') return html;
    if (file === 'index.html') {
        return html.replace(/<a href="#how" class="lp-button lp-button--ghost">.*?<\/a>/,
            '<a href="/free-vs-pro/" class="lp-button lp-button--ghost">無料で3問試す<span aria-hidden="true">→</span></a>');
    }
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
    const hub = file === 'free-vs-pro.html';
    const reading = file === 'guides/sight-reading.html';
    if (!hub && !reading && file !== 'features.html') return html;
    const kind = reading ? 'reading' : 'interval';
    const header = html.match(/<header class="page-header">[\s\S]*?<\/header>/)?.[0];
    const title = header?.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]?.trim();
    const lead = header?.match(/<p class="page-header__subtitle">([\s\S]*?)<\/p>/)?.[1]?.trim();
    if (!title || !lead) throw Error('Missing sample content in ' + file);
    const paths = Array.from({length: 6}, (_,i) =>
        '<path d="M0 '+(180+i*15)+' C410 '+(500-i*23)+' 670 '+(30+i*33)+' 1440 '+(330+i*26)+'"/>').join('');
    const staff = `<svg class="try-staff" viewBox="0 0 300 116" role="img" aria-label="ト音記号、下から2番目の線上の音符">
            <path stroke="currentColor" stroke-width="1.1" d="M15 30H285 M15 44H285 M15 58H285 M15 72H285 M15 86H285"/>
            <use href="#leland-gClef" transform="translate(39 72) scale(14)" fill="currentColor"/>
            <use data-note href="#leland-noteQuarterUp" transform="translate(180 72) scale(14)" fill="#ffd676"/>
          </svg>`;
    const audio = `<button class="try-play" type="button" aria-label="2音を再生">
            <svg viewBox="0 0 44 44" width="48" height="48" aria-hidden="true"><circle cx="22" cy="22" r="22" fill="currentColor"/><path d="M18 13L32 22L18 31Z" fill="#211d16"/></svg>
            <svg class="try-wave" viewBox="0 0 240 60" aria-hidden="true"></svg>
          </button>`;
    const panel = `
    <header class="try${hub?' try-hub':''}" data-sample="${kind}">
      <svg class="try-lines" viewBox="0 0 1440 520" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>
      <div class="try-layout">
        <div class="try-copy">
          <p class="try-tag"><span aria-hidden="true"></span>${hub?'ブラウザで無料体験':reading?'譜読みガイド':'ソルフェージュPRO'}<i></i>${hub?'各3問':reading?'初心者向け':'iPhone・iPad'}</p>
          <h1>${hub ? title.replace('を無料', 'を<br>無料') : title}</h1>
          <p class="try-lead">${lead}</p>
          <noscript>練習問題はJavaScriptを有効にすると表示されます。</noscript>
        </div>
        <section class="try-panel" aria-label="無料の練習問題" hidden>
          ${hub ? `<div class="try-modes" role="group" aria-label="練習を選択">
            <button type="button" data-mode="interval" aria-pressed="true">音程</button>
            <button type="button" data-mode="reading" aria-pressed="false">譜読み</button>
            <button type="button" data-mode="fretboard" aria-pressed="false">ギター指板</button>
          </div>` : ''}
          <div class="try-cap"><span>${reading?'音符を読む':'音程を聴き取る'}</span><span class="try-count" aria-label="問題番号">01 / 03</span></div>
          <h2>${reading?'この音符の音名は？':'ドの次に鳴る音は？'}</h2>
          ${reading ? staff : audio}
          ${hub ? `<div class="try-score" hidden>${staff}<button class="try-pluck" type="button" hidden>▶ 音を聴く</button></div>` : ''}
          <div class="try-answers"></div>
          <div class="try-foot">
            <p role="status"></p>
            <button class="try-more" type="button" hidden>次の問題 →</button>
          </div>
          <div class="try-summary" hidden aria-live="polite"><strong></strong><p></p><a></a></div>
        </section>
        <div class="try-store">
          <div><strong>${hub?'iPhone・iPadで続ける':reading?'アプリで譜読みを練習':'アプリで無料体験'}</strong>
          <p>全9種で計15クレジット<br>カード登録不要。<a href="${hub?'#free-allowance':'/free-vs-pro/#free-allowance'}">無料枠の詳細</a></p></div>
          <a class="try-link" href="https://apps.apple.com/jp/app/id6756626617" data-cta-position="${hub?'free_intro':reading?'reading_sample':'features_sample'}">App Store</a>
        </div>
      </div>
    </header>`;
    if (hub) {
        const glyphs = require('node:fs').readFileSync('src/_partials/leland.html', 'utf8');
        html = html.replace(header, glyphs + header).replace('<h2 id="table">', `
        <h2 id="web-practice">ブラウザの無料練習でできること</h2>
        <p>このページの練習は登録不要です。何度解いてもアプリのクレジットは減りません。結果はアプリに引き継がれません。</p>
        <ul>
            <li><a href="#interval">音程</a>　ドの次に鳴るミ（長3度）とファ（完全4度）を聴き分けます。</li>
            <li><a href="#reading">譜読み</a>　ト音記号の下から1・2・3本目の線にあるミ・ソ・シを読みます。</li>
            <li><a href="#fretboard">ギター指板</a>　標準チューニングの2弦で、ド・レ・ミの位置を音と楽譜から探します。</li>
        </ul>
        <p>ギターの2弦は開放でシ（B3）。1フレットがド（C4）、3フレットがレ（D4）、5フレットがミ（E4）です。ギター譜は実音より1オクターブ高く書くため、ここではC5・D5・E5で表示します。</p>
        <h2 id="table">`);
    }
    if (reading) html = html.replace(/<aside class="article-top-cta"[\s\S]*?<\/aside>/, '');
    return html.replace(header, panel).replace('</head>',
        '    <link rel="stylesheet" href="/assets/sample.css?v=2">\n    <script defer src="/assets/sample.js?v=2"></script>\n</head>');
}
module.exports = practiceSample;
