const {test, expect} = require('@playwright/test');
const home = require('../data/home.json');
const samples = require('../data/practice-sample.json');
const stores = {en:'us', fr:'fr', de:'de', es:'es', it:'it', ko:'kr', 'pt-BR':'br'};

test.beforeEach(async ({page}) => {
    await page.route(/googletagmanager|google-analytics|cloudflareinsights/, route => route.abort());
    await page.emulateMedia({reducedMotion:'reduce'});
});

for (const [lang, territory] of Object.entries(stores)) {
    const code = lang.toLowerCase();
    const prefix = '/' + code;
    const copy = home[lang];
    const {page: text, quiz} = samples[lang];
    const store = new RegExp('apps.apple.com/' + territory + '/app/id6756626617.*ct=web_home');

    test('localized hero, QR, audio and links ' + lang, async ({page}) => {
        await page.goto(prefix + '/');
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        await expect(page.locator('body')).toHaveAttribute('data-landing-version', code + '-listen-2026-12');
        await expect(page.locator('h1')).toContainText(copy.highlight);
        await expect(page.locator('.home-device img')).toHaveAttribute('src', new RegExp(prefix + '/tour-2'));
        const badge = page.locator('.lp-hero__actions .app-store-link');
        await expect(badge).toHaveAttribute('href', store);
        await expect(badge.locator('img')).toHaveAttribute('src', '/assets/app-store-' + code + '.svg');
        await page.locator('.home-qr').click();
        await expect(page.locator('.home-code img')).toHaveAttribute('src', '/assets/app-store-' + code + '-qr.png');
        await page.locator('.home-code button').click();
        for (const link of await page.locator('.home-topics a, [data-home-trial], .home-plan a, .home-android').all()) {
            expect(await link.getAttribute('href')).toMatch(new RegExp('^' + prefix + '/'));
        }
        for (const [width, height] of [[320,568],[375,667],[390,844],[769,780]]) {
            await page.setViewportSize({width,height});
            await expect(badge).toBeInViewport({ratio:1});
            const trial = page.locator('[data-home-trial="hero"]');
            const box = await badge.boundingBox();
            expect((await trial.boundingBox()).x, lang + width).toBeGreaterThan(box.x + box.width);
            await expect(trial).toBeInViewport({ratio:1});
            if (width >= 375) await expect(page.locator('.home-sounds')).toBeInViewport({ratio:1});
        }
        for (const which of ['minor', 'major']) {
            const button = page.locator('[data-steps="' + (which === 'minor' ? 3 : 4) + '"]');
            const initial = await button.getAttribute('aria-label');
            await button.click();
            await expect(page.locator('.home-result')).toHaveText(copy[which + 'Info']);
            await expect(button).toHaveAttribute('aria-label',copy.stop);
            await button.click();
            await expect(button).toHaveAttribute('aria-label',initial);
        }
    });

    test('finish each localized three-question practice ' + lang, async ({page}) => {
        await page.setViewportSize({width:375,height:812});
        for (const mode of ['interval', 'reading', 'fretboard']) {
            await page.goto(prefix + '/');
            await page.locator('[data-home-trial="' + (mode === 'interval' ? 'hero' : mode) + '"]').click();
            await expect(page.locator('.try h1')).toHaveText(text.title);
            await expect(page.locator('[data-mode="' + mode + '"]')).toHaveAttribute('aria-pressed','true');
            await expect(page.locator('.try-panel h2')).toHaveText(quiz[mode].question);
            await expect(page.locator('.try-link')).toHaveAttribute('href', store);
            for (let i=0; i<3; i++) {
                if (mode === 'interval') await page.locator('.try-play').click();
                await page.locator('.try-answer').first().click();
                await expect(page.locator('.try-foot [role=status]')).not.toContainText(/undefined|[ぁ-んァ-ヴ]/);
                if (i < 2) await page.locator('.try-more').click();
            }
            await expect(page.locator('.try-summary')).toBeVisible();
            await expect(page.locator('.try-summary a')).toContainText(quiz[mode].guide);
            await expect(page.locator('.try-summary a')).toHaveAttribute('href', new RegExp('^' + prefix + '/manual/'));
        }
    });
}
