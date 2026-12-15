const {test,expect} = require('@playwright/test');
const paths = ['/features/', '/guides/sight-reading/'];
const events = (page,name) => page.evaluate(name => (window.dataLayer || []).filter(x => x[0] === 'event' && x[1] === name).map(x => x[2]), name);
test.beforeEach(async ({page})=>{
    await page.route(/googletagmanager|google-analytics/, r => r.abort());
});
for (const path of paths) {
    const reading = path === paths[1];
    test('try all three, repeat, and identify the store click ' + path, async ({page})=>{
        await page.setViewportSize({width:390,height:844});
        await page.goto(path);
        const link = page.locator('.try-link');
        await expect(link).toBeInViewport({ratio:1});
        await expect(link).toHaveAttribute('href',new RegExp('6756626617.*ct=web_'+(reading?'guides':'home')+'&mt=8'));
        await expect.poll(async()=>(await events(page,'app_store_view')).length).toBe(1);
        const answers = page.locator('.try-answer');
        for (let n = 0; n<3; n++) {
            if (!reading) {
                await expect(answers.first()).toBeDisabled();
                await page.locator('.try-play').click();
                await expect(answers.first()).toBeEnabled();
            }
            await answers.nth(reading ? [1,1,2][n] : 0).click();
            await expect(page.locator('.try-foot [role=status]')).toContainText('正解');
            await expect(page.locator('.try-answer.is-right')).toHaveCount(1);
            if(reading && n===1) await expect(page.locator('.is-wrong')).toHaveCount(1);
            await page.locator('.try-more').click();
        }
        await expect(page.locator('.try-count')).toHaveText('01 / 03');
        for(const event of ['start','answer','complete']) expect(await events(page,'practice_sample_'+event)).toHaveLength(1);
        await link.evaluate(el=>el.addEventListener('click',e=>e.preventDefault()));
        await link.click();
        const clicks = await events(page,'app_store_click');
        expect(clicks).toHaveLength(1);
        expect(clicks[0].cta_position).toBe(reading?'reading_sample':'features_sample');
    });
    test('widths and keyboard targets ' + path, async ({page})=>{
        await page.goto(path);
        for(const width of [320,375,390,414,480,600,720,740,760,765,768,770,780,820,860,861,900,1024,1280,1440,1920]){
            await page.setViewportSize({width,height:width===375?667:844});
            const result=await page.locator('.try').evaluate(el=>{
                const link=el.querySelector('.try-link').getBoundingClientRect();
                return {overflow:el.scrollWidth-el.clientWidth, bottom:Math.round(link.bottom),
                    cut:[...el.querySelectorAll('button:not([hidden]),.try-copy,.try-store,.try-lead,.try-panel,h1')].filter(x=>x.scrollWidth>x.clientWidth+1 || (x.tagName==='BUTTON' && x.clientHeight<44)).map(x=>x.className)};
            });
            expect(result.overflow,'width '+width).toBeLessThanOrEqual(1);
            expect(result.cut,'width '+width).toEqual([]);
            if (width>=375) expect(result.bottom, 'width '+width).toBeLessThanOrEqual(width===375?667:844);
        }
    });
}
test('article end campaign and dynamically inserted button',async({page})=>{
    await page.goto(paths[1]+'?ctatest=1');
    await page.locator('.article-endnote').scrollIntoViewIfNeeded();
    const badge=page.locator('.rc-modal__badge');
    await expect(badge).toBeVisible();
    await expect(badge).toHaveAttribute('href',/ct=web_guides/);
    await badge.evaluate(el=>el.addEventListener('click',e=>e.preventDefault()));
    await badge.click();
    expect((await events(page,'app_store_click')).map(x=>x.cta_position)).toEqual(['reading_modal']);
});
test('competitor link cannot count as an app install intent',async({page})=>{
    await page.goto('/guides/session-5min-checklist/');
    const other=page.locator('a[href*="id298206806"]');
    await expect(other).toHaveText('iReal Pro');
    await expect(other).not.toHaveAttribute('href',/ct=/);
    await other.evaluate(el=>{el.addEventListener('click',e=>e.preventDefault());el.click()});
    expect(await events(page,'app_store_click')).toHaveLength(0);
});
test('badge network failure keeps the destination accessible',async({page})=>{
    await page.route('https://tools.applemediaservices.com/**',r=>r.abort());
    await page.goto(paths[0]);
    await expect(page.locator('.try-link')).toHaveText(/App Store/);
    await expect(page.locator('.try-link')).toHaveAttribute('href',/id6756626617/);
});
for (const path of paths) {
    test('the Android invitation does not cover the iOS link on ' + path,async({page})=>{
        await page.goto(path+'?android-beta-preview=1');
        const app=page.locator('.try-link');
        const android=page.locator('.try-store .android-beta-fab');
        await expect(android).toBeVisible();
        await app.evaluate(a=>a.addEventListener('click',e=>e.preventDefault()));
        for(const [width,height] of [[320,568],[375,667],[390,844],[393,760],[414,736],[768,1024],[1280,800]]) {
            await page.setViewportSize({width,height});
            await app.scrollIntoViewIfNeeded();
            const rect=await app.boundingBox();
            expect((await android.boundingBox()).y).toBeGreaterThanOrEqual(rect.y+rect.height);
            await app.click({timeout:2500});
            await expect(page.locator('.android-beta-modal')).not.toHaveClass(/is-open/);
        }
        await android.click();
        await expect(page.locator('.android-beta-modal')).toHaveClass(/is-open/);
        await page.keyboard.press('Escape');
        await expect(android).toBeFocused();
    });
}
