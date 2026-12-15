'use strict';

// Japanese discovery pilot. The localized title and lead come from the page.
function practiceSample(html, file, lang) {
    const reading = file === 'guides/sight-reading.html';
    if (lang !== 'ja' || (!reading && file !== 'features.html')) return html;
    const kind = reading ? 'reading' : 'interval';
    const header = html.match(/<header class="page-header">[\s\S]*?<\/header>/)?.[0];
    const title = header?.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]?.trim();
    const lead = header?.match(/<p class="page-header__subtitle">([\s\S]*?)<\/p>/)?.[1]?.trim();
    if (!title || !lead) throw Error('Missing sample content in ' + file);
    const paths = Array.from({length: 6}, (_,i) =>
        '<path d="M0 '+(180+i*15)+' C410 '+(500-i*23)+' 670 '+(30+i*33)+' 1440 '+(330+i*26)+'"/>').join('');
    const panel = `
    <header class="try" data-sample="${kind}">
      <svg class="try-lines" viewBox="0 0 1440 520" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>
      <div class="try-layout">
        <div class="try-copy">
          <p class="try-tag"><span aria-hidden="true"></span>${reading?'譜読みガイド':'ソルフェージュPRO'}<i></i>${reading?'初心者向け':'iPhone・iPad'}</p>
          <h1>${title}</h1>
          <p class="try-lead">${lead}</p>
        </div>
        <section class="try-panel" aria-label="無料の練習問題" hidden>
          <div class="try-cap"><span>${reading?'音符を読む':'音程を聴き取る'}</span><span class="try-count" aria-label="問題番号">01 / 03</span></div>
          <h2>${reading?'この音符の音名は？':'ドの次に鳴る音は？'}</h2>
          ${reading ? `<svg class="try-staff" viewBox="0 0 300 116" role="img" aria-label="ト音記号、下から2番目の線上の音符">
            <path stroke="currentColor" stroke-width="1.1" d="M15 30H285 M15 44H285 M15 58H285 M15 72H285 M15 86H285"/>
            <use href="#leland-gClef" transform="translate(39 72) scale(14)" fill="currentColor"/>
            <use data-note href="#leland-noteQuarterUp" transform="translate(180 72) scale(14)" fill="#ffd676"/>
          </svg>` : `<button class="try-play" type="button" aria-label="2音を再生">
            <svg viewBox="0 0 44 44" width="48" height="48" aria-hidden="true"><circle cx="22" cy="22" r="22" fill="currentColor"/><path d="M18 13L32 22L18 31Z" fill="#211d16"/></svg>
            <svg class="try-wave" viewBox="0 0 240 60" aria-hidden="true"></svg>
          </button>`}
          <div class="try-answers"></div>
          <div class="try-foot">
            <p role="status"></p>
            <button class="try-more" type="button" hidden>次の問題 →</button>
          </div>
        </section>
        <div class="try-store">
          <div><strong>${reading?'アプリで譜読みを練習':'アプリで無料体験'}</strong>
          <p>初回は全9種共通で15クレジット。カード登録不要。<a href="/free-vs-pro/">無料枠の詳細</a></p></div>
          <a class="try-link" href="https://apps.apple.com/jp/app/id6756626617" data-cta-position="${reading?'reading_sample':'features_sample'}">App Store</a>
        </div>
      </div>
    </header>`;
    if (reading) html = html.replace(/<aside class="article-top-cta"[\s\S]*?<\/aside>/, '');
    return html.replace(header, panel).replace('</head>',
        '    <link rel="stylesheet" href="/assets/sample.css">\n    <script defer src="/assets/sample.js"></script>\n</head>');
}
module.exports = practiceSample;
