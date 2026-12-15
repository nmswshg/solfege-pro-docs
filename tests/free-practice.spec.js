const { test, expect } = require('@playwright/test');

const hub = '/free-vs-pro/';
test.beforeEach(async ({page}) => {
    await page.route(/googletagmanager|google-analytics/, route => route.abort());
});
test('Japanese home and Android page offer a direct route to browser practice', async ({page}) => {
    for (const path of ['/', '/android-beta/']) {
        await page.goto(path);
        const link = page.locator('.lp-hero__actions a[href="/free-vs-pro/"], .browser-practice-link');
        await expect(link).toBeVisible();
        await link.click();
        await expect(page.locator('[data-mode="interval"]')).toHaveAttribute('aria-pressed','true');
    }
    await page.locator('.try-store a[href="#free-allowance"]').click();
    await expect(page.locator('#free-allowance')).toBeInViewport();
});
test('fretboard example uses guitar notation and the correct sounding pitches',async ({ page }) => {
    await page.addInitScript(() => {
        window.tones = [];
        const create = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function () {
            const osc = create.call(this);
            const start = osc.start.bind(osc);
            osc.start = (...args) => { window.tones.push(osc.frequency.value); start(...args); };
            return osc;
        };
    });
    await page.goto('/guides/fretboard-training/');
    await page.locator('a[href="/free-vs-pro/#fretboard"]').first().click();
    await expect(page.locator('.try-play')).toBeHidden();
    await expect(page.locator('.try-pluck')).toBeVisible();
    const staff = page.locator('[data-note]');
    for (const [index,y,hz] of [[1,44,293.665],[2,37,329.628],[0,51,261.626]]) {
        await expect(staff).toHaveAttribute('transform','translate(180 '+y+') scale(14)');
        await expect(staff).toHaveAttribute('href','#leland-noteQuarterDown');
        await page.locator('.try-pluck').click();
        await expect(page.locator('.try-pluck')).not.toHaveAttribute('aria-busy','true');
        expect(await page.evaluate(()=>window.tones.at(-1))).toBeCloseTo(hz,1);
        await page.locator('.try-answer').nth(index).click();
        await expect(page.locator('.try-foot [role=status]')).toContainText('正解！');
        if(index!==0) await page.locator('.try-more').click();
    }
    await expect(page.locator('.try-summary')).toContainText('3問中3問正解');
    await expect(page.locator('.try-summary a')).toHaveAttribute('href','/manual/fretboard/#mode');
    await page.locator('.try-link').evaluate(el=>el.addEventListener('click',e=>e.preventDefault()));
    await page.locator('.try-link').click();
    const events=await page.evaluate(()=>window.dataLayer.filter(e=>e[0]==='event').map(e=>[e[1],e[2]]));
    const clicks=events.filter(([name])=>name==='app_store_click');
    expect(clicks).toHaveLength(1);
    expect(clicks[0][1]).toMatchObject({cta_position:'free_intro',sample_type:'fretboard',sample_stage:'completed',app_store_campaign:'web_home'});
    for(const phase of ['start','answer','complete']) {
        const matches=events.filter(([name])=>name==='practice_sample_'+phase);
        expect(matches).toHaveLength(1);
        expect(matches[0][1].sample_type).toEqual('fretboard');
        expect(matches[0][1]).not.toHaveProperty('score');
    }
});
test('course selection, feedback, replay and touch targets stay usable',async ({page})=>{
    await page.goto(hub+'?android-beta-preview=1');
    await expect(page.locator('.try-store .android-beta-fab')).toBeVisible();
    for(const [width,height] of [[320,568],[375,667],[390,844],[414,736],[768,1024],[861,900],[1280,850]]){
        await page.setViewportSize({width,height});
        for(const mode of ['interval','fretboard','reading']){
            await page.locator('[data-mode="'+mode+'"]').click();
            await expect(page.locator('.try-play')).toHaveCount(1);
            expect(await page.locator('.try-play').isVisible()).toBe(mode==='interval');
            expect(await page.locator('.try-staff').isVisible()).toBe(mode!=='interval');
            expect(await page.locator('.try-pluck').isVisible()).toBe(mode==='fretboard');
            const layout=await page.locator('.try').evaluate(el=>{
                const link=el.querySelector('.try-link').getBoundingClientRect();
                const android=el.querySelector('.android-beta-fab').getBoundingClientRect();
                return {overlap:link.bottom>android.top,overflow:el.scrollWidth>el.clientWidth+1,
                    small:[...el.querySelectorAll('button')].some(b=>b.offsetHeight && b.offsetHeight<44)};
            });
            expect(layout).toEqual({overlap:false,overflow:false,small:false});
        }
    }
    for (let i=0;i<3;i++) {
        await page.locator('.try-answer').first().click();
        if(i!==2) await page.locator('.try-more').click();
    }
    await expect(page.locator('.try-summary')).toContainText('3問中1問正解');
    await expect(page.locator('.try-summary')).toContainText('ミ・ソ・シ');
    await page.locator('.try-more').click();
    await expect(page.locator('.try-summary')).toBeHidden();
    await expect(page.locator('.try-count')).toHaveText('01 / 03');
});
test('limits, store links and the comparison remain usable without script', async ({browser,baseURL})=>{
    const context=await browser.newContext({javaScriptEnabled:false,baseURL});
    try {
        const page=await context.newPage();
        await page.goto(hub);
        await expect(page.locator('.try-panel')).toBeHidden();
        await expect(page.locator('#free-allowance')).toBeVisible();
        await expect(page.locator('#table')).toBeVisible();
        await expect(page.locator('.try-link')).toHaveAttribute('href',/id6756626617/);
    } finally { await context.close(); }
});
