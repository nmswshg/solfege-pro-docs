const { test, expect } = require('@playwright/test');

test.beforeEach(async ({page}) => {
    await page.route(/googletagmanager|google-analytics|cloudflareinsights/, route => route.abort());
    await page.emulateMedia({reducedMotion: 'reduce'});
});

test('keep download, practice link and audio controls usable on short screens', async ({page}) => {
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const store = page.locator('.lp-hero__actions .app-store-link');
    const trial = page.locator('[data-home-trial="hero"]');
    await expect(store).toHaveAttribute('href', /id6756626617.*ct=web_home/);
    for (const [width, height] of [[320,568],[375,667],[390,664],[390,844],[768,1024],[769,780],[1024,768],[1440,900]]) {
        await page.setViewportSize({width, height});
        await expect(store).toBeInViewport({ratio: 1});
        await expect(trial).toBeInViewport({ratio: 1});
        const a = await store.boundingBox();
        const b = await trial.boundingBox();
        expect(a.x + a.width).toBeLessThan(b.x);
        if (width >= 375) {
            for (const button of await page.locator('.home-sounds button').all()) {
                await expect(button).toBeInViewport({ratio: 1});
                expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
            }
        }
    }
});

test('play minor and major thirds, stop and switch without an extra completion', async ({page}) => {
    await page.addInitScript(() => {
        window.frequencies = [];
        const original = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function() {
            const tone = original.call(this);
            const start = tone.start.bind(tone);
            tone.start = t => { window.frequencies.push(tone.frequency.value); start(t); };
            return tone;
        };
    });
    await page.goto('/');
    await page.waitForFunction(() => window.SolfegeAnalytics != null);
    const minor = page.locator('[data-steps="3"]');
    const major = page.locator('[data-steps="4"]');
    await minor.click();
    await expect(minor).toHaveAttribute('aria-busy', 'true');
    await minor.click();
    await expect(minor).not.toHaveAttribute('aria-busy', 'true');
    for (const [button, pitch] of [[minor,311.127],[major,329.628]]) {
        await button.click();
        await expect(button).not.toHaveAttribute('aria-busy', 'true');
        const [first, second] = await page.evaluate(() => window.frequencies.slice(-2));
        expect(first).toBeCloseTo(261.626, 1);
        expect(second).toBeCloseTo(pitch, 1);
    }
    const plays = await page.evaluate(() => window.dataLayer.filter(e => e[1] === 'home_interval_listen').map(e => e[2]));
    expect(plays).toHaveLength(2);
    expect(plays[0]).toMatchObject({landing_version: 'ja-listen-2026-12', cta_position: 'hero'});
});

test('desktop QR dialog returns focus and does not record a store click', async ({page}) => {
    await page.setViewportSize({width: 1280, height: 800});
    await page.goto('/');
    await page.waitForFunction(() => window.SolfegeAnalytics != null);
    const trigger = page.locator('.home-qr');
    await trigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.locator('.home-code img').evaluate(img => img.decode());
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    const events = await page.evaluate(() => window.dataLayer.map(e => e[1]));
    expect(events.filter(name => name === 'home_qr_open')).toHaveLength(1);
    expect(events).not.toContain('app_store_click');
});

test('training examples lead to the matching browser exercises', async ({page}) => {
    await page.route(/jsdelivr|unpkg/, r => r.abort());
    for (const key of ['rhythm', 'fretboard', 'reading']) {
        await page.goto('/');
        await page.locator('[data-home-trial="' + key + '"]').click();
        if (key === 'rhythm') await expect(page.locator('#tap-test')).toBeInViewport();
        else await expect(page.locator('[data-mode="' + key + '"]')).toHaveAttribute('aria-pressed','true');
    }
});

test('without Web Audio, the store and practice links remain available', async ({page}) => {
    await page.addInitScript(() => {window.AudioContext = window.webkitAudioContext = undefined;});
    await page.goto('/');
    await expect(page.locator('.home-sounds')).toBeHidden();
    await expect(page.locator('[data-home-trial="hero"]')).toBeVisible();
    await expect(page.locator('.lp-hero__actions img')).toBeVisible();
});
