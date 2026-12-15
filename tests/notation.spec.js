const {test,expect}=require('@playwright/test');

test('Leland G clef, note centers and stem directions follow the staff',async({page})=>{
    await page.goto('/guides/sight-reading/');
    const clef=page.locator('.try-staff use').first();
    await expect(clef).toHaveAttribute('href','#leland-gClef');
    await expect(clef).toHaveAttribute('transform','translate(39 72) scale(14)');
    for(const [pitch, y, direction, answer] of [['G4',72,'Up',1],['E4',86,'Up',0],['B4',58,'Down',2]]){
        const note=page.locator('[data-note]');
        await expect(note).toHaveAttribute('href','#leland-noteQuarter'+direction);
        await expect(note).toHaveAttribute('transform','translate(180 '+y+') scale(14)');
        const bounds=await note.evaluate(el=>el.getBBox().height);
        expect(bounds).toBeGreaterThan(3.9);
        expect(bounds).toBeLessThan(4.1);
        if (process.env.NOTATION_PREVIEW) await page.locator('.try-panel').screenshot({path:'../note-'+pitch+'.png'});
        await page.locator('.try-answer').nth(answer).click();
        await expect(page.locator('.try-foot [role=status]')).toContainText('正解！');
        await page.locator('.try-more').click();
    }
});
for(const lang of ['','en/','de/','fr/','es/','ko/','it/','pt-br/']){
    test('music notation fits the diagrams '+(lang||'ja'), async({page})=>{
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.goto('/'+lang+'guides/sight-reading/');
        await expect(page.locator('.notation-staff')).toHaveCount(3);
        for(const width of [320,375,390,768,1280]){
            await page.setViewportSize({width,height:844});
            const failures=await page.evaluate(()=>{
                const issues=[];
                for(const svg of document.querySelectorAll('svg.notation-staff,svg.try-staff')){
                    const rect=svg.getBoundingClientRect();
                    for(const glyph of svg.querySelectorAll('use')){
                        const box=glyph.getBoundingClientRect();
                        if(!box.width||box.left<rect.left-1||box.right>rect.right+1||box.top<rect.top-1||box.bottom>rect.bottom+1)
                            issues.push(glyph.outerHTML);
                    }
                }
                for(const el of document.querySelectorAll('.landmark-diagram,.staff-diagram,.landmark-names,.staff-limits'))
                    if(el.scrollWidth>el.clientWidth+1) issues.push(el.className);
                return issues;
            });
            expect(failures,'width '+width).toEqual([]);
            if (!lang && process.env.NOTATION_PREVIEW && [390,1280].includes(width))
                for(const sel of ['staff-diagram','landmark-diagram']) await page.locator('.'+sel).screenshot({path:'../'+sel+width+'.png'});
        }
    });
}
