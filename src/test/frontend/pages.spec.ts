import {readdirSync} from 'node:fs';
import {test, expect, json, submit, type MockResponse} from './support';

const ansatte = [
    {navIdent: 'A123456', visningNavn: 'Testansatt A'},
    {navIdent: 'B123456', visningNavn: 'Testansatt B'}
];
const nomAnsatte = ansatte.map(ansatt => ({
    navident: ansatt.navIdent,
    visningsnavn: ansatt.visningNavn,
    orgTilknytninger: [{orgEnhet: {tilgangsenhetId: '1234'}}]
}));

const basisUrl = '/api/v1/gruppe/medlemmer?gruppeNavn=Basis';
const sammenligningUrl = '/api/v1/gruppe/medlemmer?gruppeNavn=Sammenligning';
const permisjonUrl = '/api/v1/gruppe/medlemmer?gruppeNavn=Alle+disablede+brukere';
const nomBulkUrl = '/api/v1/nom/enhet/bulk';
const enhetsnavnUrl = '/api/v1/navn/1234';
const cacheUrl = '/api/v1/cache/flush';
const matriseUrl = '/api/v1/gruppe/medlemmer/sok/per-ansatt?gruppeNavn=TEMA';

for (const name of ['src/main/resources/static', 'src/main/resources/static/html']
    .flatMap(dir => readdirSync(dir)).filter(name => name.endsWith('.html'))) {
    test(`${name} laster kompilerte moduler over HTTP og har ingen innebygde hendelsesbehandlere`, async ({app}) => {
        await app.open(name.slice(0, -5));
        const scripts = app.page.locator('script');
        for (const script of await scripts.all()) {
            await expect(script).toHaveAttribute('type', 'module');
            await expect(script).toBeEmpty();
            const src = await script.getAttribute('src');
            if (!src) throw new Error(`Mangler skriptkilde i ${name}`);
            expect(src).toMatch(/^\/.*\.js$/);
            const response = await app.page.request.get(src);
            expect(response.ok(), src).toBe(true);
            expect(response.headers()['content-type']).toContain('text/javascript');
        }
        expect(await app.page.locator('*').evaluateAll(elements =>
            elements.some(element => [...element.attributes].some(attribute => attribute.name.startsWith('on')))
        )).toBe(false);
    });

    test(`${name} viser snø uten å hindre brukerinteraksjon`, async ({app}) => {
        await app.page.emulateMedia({reducedMotion: 'no-preference'});
        await app.open(name.slice(0, -5));
        for (const pseudo of ['::before', '::after']) {
            const style = await app.page.locator('body').evaluate((body, pseudo) => {
                const style = getComputedStyle(body, pseudo);
                return {
                    content: style.content,
                    backgroundImage: style.backgroundImage,
                    animationName: style.animationName,
                    position: style.position,
                    pointerEvents: style.pointerEvents,
                    zIndex: style.zIndex
                };
            }, pseudo);
            expect(style.content).toBe('""');
            expect(style.backgroundImage).toContain('radial-gradient');
            expect(style.animationName).toBe('snowfall');
            expect(style.position).toBe('fixed');
            expect(style.pointerEvents).toBe('none');
            expect(style.zIndex).toBe('-1');
        }
    });

    test(`${name} respekterer redusert bevegelse for snø`, async ({app}) => {
        await app.page.emulateMedia({reducedMotion: 'reduce'});
        await app.open(name.slice(0, -5));
        for (const pseudo of ['::before', '::after']) {
            expect(await app.page.locator('body').evaluate(
                (body, pseudo) => getComputedStyle(body, pseudo).animationName, pseudo
            )).toBe('none');
        }
    });

    test(`${name} veksler snø med ett mellomrom og dyresynlighet med to`, async ({app}) => {
        await app.page.emulateMedia({reducedMotion: 'no-preference'});
        await app.page.clock.install();
        await app.open(name.slice(0, -5));
        const body = app.page.locator('body');
        const dyr = app.page.locator('img[src="/images/gorilla.svg"]');
        const animasjoner = () => app.page.locator('body').evaluate(body =>
            ['::before', '::after'].map(pseudo => getComputedStyle(body, pseudo).animationName)
        );
        await app.page.keyboard.press('Space');
        await app.page.clock.fastForward(501);
        expect(await animasjoner()).toEqual(['none', 'none']);
        await expect(body).toHaveCSS('background-image', /wildlife\.svg/);
        expect(await dyr.count()).toBeGreaterThan(0);
        await app.page.keyboard.press('Space');
        await app.page.keyboard.press('Space');
        await app.page.clock.fastForward(501);
        expect(await animasjoner()).toEqual(['none', 'none']);
        await expect(body).toHaveCSS('background-image', /landskap\.svg/);
        await expect(dyr).toHaveCount(0);
        await app.page.keyboard.press('Space');
        await app.page.keyboard.press('Space');
        await app.page.clock.fastForward(501);
        expect(await animasjoner()).toEqual(['none', 'none']);
        await expect(body).toHaveCSS('background-image', /wildlife\.svg/);
        expect(await dyr.count()).toBeGreaterThan(0);
        await app.page.keyboard.press('Space');
        await app.page.clock.fastForward(501);
        expect(await animasjoner()).toEqual(['snowfall', 'snowfall']);
    });
}

test('dobbelt mellomrom lar snøen fortsette når dyrene skjules', async ({app}) => {
    await app.page.clock.install();
    await app.page.emulateMedia({reducedMotion: 'no-preference'});
    await app.open('404');
    await app.page.keyboard.press('Space');
    await app.page.keyboard.press('Space');
    await app.page.clock.fastForward(501);
    const body = app.page.locator('body');
    await expect(body).toHaveCSS('background-image', /landskap\.svg/);
    expect(await body.evaluate(body => getComputedStyle(body, '::before').animationName)).toBe('snowfall');
});

test('holdt mellomrom eller mer enn et halvt sekund mellom trykk skjuler ikke dyrene', async ({app}) => {
    await app.page.clock.install();
    await app.open('404');
    const body = app.page.locator('body');
    await app.page.keyboard.down('Space');
    await app.page.keyboard.down('Space');
    await app.page.keyboard.up('Space');
    await expect(body).toHaveCSS('background-image', /wildlife\.svg/);
    await app.page.clock.fastForward(501);
    await app.page.keyboard.press('Space');
    await app.page.clock.fastForward(501);
    await expect(body).toHaveCSS('background-image', /wildlife\.svg/);
});

test('mellomrom i et tekstfelt stopper ikke snø', async ({app}) => {
    await app.page.emulateMedia({reducedMotion: 'no-preference'});
    await app.page.clock.install();
    await app.open('grupper');
    const felt = app.page.locator('input[name="gruppeNavn"]:visible').first();
    await felt.press('Space');
    await app.page.clock.fastForward(501);
    await expect(felt).toHaveValue(' ');
    expect(await app.page.locator('body').evaluate(body =>
        getComputedStyle(body, '::before').animationName
    )).toBe('snowfall');
});

test('mellomrom stopper og gjenopptar dyreanimasjoner', async ({app}) => {
    await app.page.emulateMedia({reducedMotion: 'no-preference'});
    await app.page.clock.install();
    await app.open('404');
    await app.page.locator('main').evaluate(main => main.style.visibility = 'hidden');
    const apegaver = app.page.locator('svg:has(use[href="/images/wildlife.svg#monkey"]) use[href="/images/gorilla.svg#christmas-present"]');
    const gaveanimasjoner = () => apegaver.evaluateAll(gaver =>
        gaver.flatMap(gave => gave.getAnimations()).length
    );
    await expect.poll(gaveanimasjoner).toBeGreaterThan(0);

    const gorillaer = app.page.locator('img[src="/images/gorilla.svg"]');
    const viewport = app.page.viewportSize();
    if (!viewport) throw new Error('Mangler størrelse på visningsområdet');
    for (const gorilla of await gorillaer.all()) {
        const box = await gorilla.boundingBox();
        if (!box || box.x < 0 || box.y < 0
            || box.x + box.width > viewport.width || box.y + box.height > viewport.height) continue;
        const posisjon = {x: box.x + box.width / 2, y: box.y + box.height / 2};
        const hopp = () => gorilla.evaluate(bilde => bilde.getAnimations().length);
        await app.page.mouse.move(posisjon.x, posisjon.y);
        await expect.poll(hopp).toBe(1);

        await app.page.keyboard.press('Space');
        await app.page.clock.fastForward(501);
        expect(await hopp()).toBe(0);
        expect(await gaveanimasjoner()).toBe(0);
        await app.page.mouse.move(0, 0);
        await app.page.mouse.move(posisjon.x, posisjon.y);
        expect(await hopp()).toBe(0);

        const gammelGave = await apegaver.first().elementHandle();
        await app.page.setViewportSize({width: viewport.width + 1, height: viewport.height});
        await expect.poll(() => gammelGave.evaluate(gave => gave.isConnected)).toBe(false);
        await expect(apegaver.first()).toBeAttached();
        expect(await gaveanimasjoner()).toBe(0);
        await app.page.keyboard.press('Space');
        await app.page.clock.fastForward(501);
        await expect.poll(gaveanimasjoner).toBeGreaterThan(0);
        return;
    }
    throw new Error('Ingen synlig gorilla');
});

test('løven åpner munnen ved pekerbevegelse og spiller brølet først ved klikk', async ({app}) => {
    const {page} = app;
    await page.setViewportSize({width: 720, height: 600});
    await page.emulateMedia({reducedMotion: 'no-preference'});
    await page.addInitScript(() => {
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
            this.addEventListener('playing', () => document.body.dataset.spiller = 'true', {once: true});
            return play.call(this);
        };
    });
    await app.open('404');
    await page.locator('main').evaluate(main => main.style.visibility = 'hidden');
    const munn = page.locator('use[href="/images/wildlife.svg#lion-mouth"]');
    const posisjon = await munn.evaluateAll(munner => munner.map(munn => {
        const {x, y, width, height} = munn.getBoundingClientRect();
        return {x: x + width / 2, y: y + height / 2, width};
    }).find(({x, y, width}) => width > 0 && x > 0 && x < innerWidth && y > 0 && y < innerHeight));
    if (!posisjon) throw new Error('Ingen synlig løvemunn');

    await page.mouse.move(posisjon.x, posisjon.y);
    await expect.poll(() => munn.evaluateAll(munner =>
        munner.some(munn => Number(getComputedStyle(munn).opacity) > .5)
    )).toBe(true);
    await expect(page.locator('body')).not.toHaveAttribute('data-spiller', 'true');

    await page.mouse.click(posisjon.x, posisjon.y);
    await expect(page.locator('body')).toHaveAttribute('data-spiller', 'true');
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    for (const dyr of ['ape', 'gorilla', 'juletre'] as const) {
        test(`klikk på rød julegave ved ${dyr} åpner Rickroll med bevegelsesinnstillingen ${reducedMotion}`, async ({app}) => {
            await app.page.emulateMedia({reducedMotion});
            await app.open('404');
            await app.page.locator('main').evaluate(main => main.style.visibility = 'hidden');
            await app.page.evaluate(() => {
                window.open = () => {
                    throw new Error('Rickroll skal ikke åpne et nytt vindu');
                };
            });
            const dialog = app.page.getByRole('dialog', {name: 'Rickroll'});
            await app.page.keyboard.type('ng');
            await expect(dialog).toHaveCount(0);
            const gaver = app.page.locator({
                ape: 'use[href="/images/wildlife.svg#monkey"] + use',
                gorilla: 'img[src="/images/gorilla.svg"] + svg use',
                juletre: 'use[href="/images/wildlife.svg#christmas-red-present"]'
            }[dyr]);
            const viewport = app.page.viewportSize();
            if (!viewport) throw new Error('Mangler størrelse på visningsområdet');
            for (const gave of await gaver.all()) {
                await gave.evaluate((element, reducedMotion) => {
                    for (const animation of element.getAnimations()) animation.pause();
                    if (reducedMotion === 'no-preference') {
                        const svg = element instanceof SVGElement ? element.ownerSVGElement : null;
                        if (!svg) throw new Error('Mangler SVG');
                        const box = svg.getBoundingClientRect();
                        document.body.dispatchEvent(new MouseEvent('mousemove', {
                            bubbles: true,
                            clientX: box.x + box.width / 2,
                            clientY: box.y + box.height / 2
                        }));
                        for (const animation of element.getAnimations()) {
                            animation.pause();
                            animation.currentTime = 480;
                        }
                    }
                }, reducedMotion);
                const box = await gave.boundingBox();
                if (!box || box.x < 0 || box.y < 0
                    || box.x + box.width > viewport.width || box.y + box.height > viewport.height) continue;
                const x = box.x + box.width / 2;
                const y = box.y + box.height / 2;
                if (dyr === 'juletre') {
                    await app.page.mouse.click(box.x + box.width * 92 / 42, y);
                    await expect(dialog).toHaveCount(0);
                }
                await app.page.mouse.click(x, y);
                if (dyr === 'gorilla' && reducedMotion === 'reduce') {
                    await expect(dialog).toHaveCount(0);
                    return;
                }
                const video = dialog.locator('iframe');
                for (const lukkemetode of ['knapp', 'Escape']) {
                    await expect(dialog).toBeVisible();
                    await expect(video).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0');
                    await expect(video).toHaveAttribute('allow', 'autoplay; encrypted-media; fullscreen');
                    await expect(video).toHaveAttribute('title', 'Rick Astley - Never Gonna Give You Up');
                    await expect(video).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
                    const lukk = dialog.getByRole('button', {name: 'Lukk video'});
                    await expect(lukk).toBeFocused();
                    if (lukkemetode === 'knapp') {
                        await lukk.click();
                    } else {
                        await app.page.keyboard.press('Escape');
                    }
                    await expect(dialog).toHaveCount(0);
                    await expect(app.page.locator('iframe')).toHaveCount(0);
                    if (lukkemetode === 'knapp') await app.page.mouse.click(x, y);
                }
                await app.page.evaluate(({x, y}) => {
                    const dekke = document.createElement('div');
                    dekke.style.cssText = `position:fixed;left:${x - 20}px;top:${y - 20}px;width:40px;height:40px;background:white`;
                    document.body.append(dekke);
                }, {x, y});
                await app.page.mouse.click(x, y);
                await expect(dialog).toHaveCount(0);
                return;
            }
            throw new Error('Ingen synlig julegave');
        });
    }

    test(`apen kaster en julegave med bevegelsesinnstillingen ${reducedMotion}`, async ({app}) => {
        await app.page.emulateMedia({reducedMotion});
        await app.open('404');
        await app.page.locator('main').evaluate(main => main.style.visibility = 'hidden');
        const viewport = app.page.viewportSize();
        if (!viewport) throw new Error('Mangler størrelse på visningsområdet');
        for (const monkey of await app.page.locator('use[href="/images/wildlife.svg#monkey"]').all()) {
            const box = await monkey.boundingBox();
            if (!box || box.x < 0 || box.y < 0
                || box.x + box.width > viewport.width || box.y + box.height > viewport.height) continue;
            const gift = monkey.locator('..').locator('use[href="/images/gorilla.svg#christmas-present"]');
            await expect(gift).toHaveCount(1);
            expect(await gift.evaluate(element => element.getBoundingClientRect().width)).toBeGreaterThan(0);
            await app.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            await expect.poll(() => gift.evaluate(element => element.getAnimations().length))
                .toBe(reducedMotion === 'reduce' ? 0 : 1);
            if (reducedMotion === 'no-preference') {
                const iterations = await gift.evaluate(element => {
                    const animation = element.getAnimations()[0];
                    if (!animation?.effect) throw new Error('Mangler gaveanimasjon');
                    animation.pause();
                    animation.currentTime = 480;
                    return animation.effect.getTiming().iterations;
                });
                expect(iterations).toBe(1);
                await expect(gift).toHaveCSS('opacity', '1');
                expect(await gift.evaluate(element => element.getBoundingClientRect().y)).toBeLessThan(box.y);
                await gift.evaluate(element => element.getAnimations()[0].finish());
                await expect.poll(() => gift.evaluate(
                    element => element.getAnimations()[0]?.effect?.getTiming().iterations
                )).toBe(Infinity);
            }
            await expect(gift).toHaveCSS('opacity', '1');
            return;
        }
        throw new Error('Ingen synlig ape');
    });

    test(`gorillaen kaster en julegave mens den hopper med bevegelsesinnstillingen ${reducedMotion}`, async ({app}) => {
        await app.page.emulateMedia({reducedMotion});
        await app.open('404');
        await app.page.locator('main').evaluate(main => main.style.visibility = 'hidden');
        const viewport = app.page.viewportSize();
        if (!viewport) throw new Error('Mangler størrelse på visningsområdet');
        for (const gorilla of await app.page.locator('img[src="/images/gorilla.svg"]').all()) {
            const box = await gorilla.boundingBox();
            if (!box || box.x < 0 || box.y < 0
                || box.x + box.width > viewport.width || box.y + box.height > viewport.height) continue;
            const gift = gorilla.locator('xpath=following-sibling::*[1]').locator('use');
            await expect(gift).toHaveCSS('opacity', '0');
            await app.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            for (const element of [gorilla, gift]) {
                await expect.poll(() => element.evaluate(element => element.getAnimations().length))
                    .toBe(reducedMotion === 'reduce' ? 0 : 1);
            }
            if (reducedMotion === 'no-preference') {
                await gift.evaluate(element => {
                    const animation = element.getAnimations()[0];
                    if (!animation) throw new Error('Mangler gaveanimasjon');
                    animation.pause();
                    animation.currentTime = 600;
                });
                await expect(gift).toHaveCSS('opacity', '1');
                expect(await gift.evaluate(element => element.getBoundingClientRect().y)).toBeLessThan(box.y);
                await gift.evaluate(element => element.getAnimations()[0].finish());
                await expect(gift).toHaveCSS('opacity', '0');
                await app.page.mouse.move(0, 0);
                await app.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
                await expect.poll(() => gift.evaluate(element => element.getAnimations().length)).toBe(1);
            } else {
                await expect(gift).toHaveCSS('opacity', '0');
            }
            return;
        }
        throw new Error('Ingen synlig gorilla');
    });

    test(`Rudolfs nese lyser bare når musepekeren er over den med bevegelsesinnstillingen ${reducedMotion}`, async ({app}) => {
        await app.page.emulateMedia({reducedMotion});
        await app.open('404');
        await app.page.locator('main').evaluate(main => main.style.visibility = 'hidden');
        const noses = app.page.locator('use[href="/images/wildlife.svg#rudolf-nose"]');
        const viewport = app.page.viewportSize();
        if (!viewport) throw new Error('Mangler størrelse på visningsområdet');
        for (const nose of await noses.all()) {
            const box = await nose.boundingBox();
            if (box && box.x > 0 && box.y > 0
                && box.x + box.width < viewport.width && box.y + box.height < viewport.height) {
                await expect(nose).toHaveCSS('opacity', '0');
                await app.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
                await expect(nose).toHaveCSS('opacity', '1');
                await expect(nose).toHaveCSS('filter', /brightness\(1\.5\).*drop-shadow/);
                await app.page.mouse.move(0, 0);
                await expect(nose).toHaveCSS('opacity', '0');
                return;
            }
        }
        throw new Error('Ingen synlig Rudolf-nese');
    });

    test(`juletreanimasjoner respekterer bevegelsesinnstillingen ${reducedMotion}`, async ({app}) => {
        await app.page.emulateMedia({reducedMotion});
        await app.open('404');
        await app.page.locator('main').evaluate(main => main.style.visibility = 'hidden');
        const baubles = app.page.locator('use[href="/images/wildlife.svg#christmas-bauble-1"]');
        const viewport = app.page.viewportSize();
        if (!viewport) throw new Error('Mangler størrelse på visningsområdet');
        for (const bauble of await baubles.all()) {
            const box = await bauble.boundingBox();
            if (box && box.x > 0 && box.y > 0
                && box.x + box.width < viewport.width && box.y + box.height < viewport.height) {
                await app.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
                await expect.poll(() => bauble.evaluate(
                    element => element.getAnimations().length
                )).toBe(reducedMotion === 'reduce' ? 0 : 1);
                const star = bauble.locator('..').locator('use[href="/images/wildlife.svg#christmas-star"]');
                await expect.poll(() => star.evaluate(
                    element => element.getAnimations().length
                )).toBe(reducedMotion === 'reduce' ? 0 : 1);
                if (reducedMotion === 'no-preference') {
                    await star.evaluate(element => {
                        const animation = element.getAnimations()[0];
                        if (!animation) throw new Error('Mangler stjerneanimasjon');
                        animation.pause();
                        animation.currentTime = 450;
                    });
                    await expect(star).toHaveCSS('opacity', '1');
                    await expect(star).toHaveCSS('filter', /brightness\(1\.8\).*drop-shadow/);
                } else {
                    await expect(star).toHaveCSS('opacity', '0');
                }
                return;
            }
        }
        throw new Error('Ingen synlig julekule');
    });
}

test('navigasjon på startsiden bruker lenker', async ({app}) => {
    await app.open('index');
    expect(await app.page.locator('nav a').evaluateAll(links => links.map(link => link.getAttribute('href'))))
        .toEqual(['/html/ansatt.html', '/html/grupper.html', '/html/gruppematrise.html']);
});

test('cacheknappen viser at oppfriskingen var vellykket', async ({app}) => {
    await app.open('index', [json(cacheUrl, 17)]);
    const {page, calls} = app;
    await page.locator('#oppfrisk-caches').click();
    await expect(page.locator('#cache-status')).toBeVisible();
    await expect(page.locator('#cache-status')).toHaveText('Cache oppfrisket. 17 n\u00f8kler slettet.');
    await expect(page.locator('#oppfrisk-caches')).toBeEnabled();
    expect(new URL(calls[0].url()).pathname).toBe('/api/v1/cache/flush');
    expect(calls[0].method()).toBe('POST');
});

for (const [name, response, message] of [
    ['feildetaljer', json(cacheUrl, {detail: 'Ingen tilgang'}, 403), 'Ingen tilgang'],
    ['HTTP-feil', {url: cacheUrl, status: 500, body: ''}, 'Kunne ikke oppfriske cache (HTTP 500).'],
    ['omdirigering', {url: cacheUrl, status: 302, headers: {location: '/index.html'}, body: ''}, 'Failed to fetch'],
    ['nettverksfeil', {url: cacheUrl, abort: true}, 'Failed to fetch']
] satisfies [string, MockResponse, string][]) {
    test(`cachefeil ved ${name} forblir synlig og knappen aktiveres igjen`, async ({app}) => {
        await app.open('index', [response]);
        const {page} = app;
        await page.locator('#oppfrisk-caches').click();
        await expect(page.locator('#cache-status')).toHaveText(`Oppfrisking feilet: ${message}`);
        await expect(page.locator('#cache-status')).toHaveClass(/error/);
        await expect(page.locator('#oppfrisk-caches')).toBeEnabled();
    });
}

for (const [name, parameter] of [['403', 'arsak'], ['401', 'navident']]) {
    test(`${name} viser spørringsverdier kun som tekst`, async ({app}) => {
        await app.open(name);
        await expect(app.page.locator(`#${parameter}`)).toBeHidden();
        const value = '<img src=x onerror=alert(1)>';
        await app.open(name, [], `?${new URLSearchParams({[parameter]: value})}`);
        await expect(app.page.locator(`#${parameter}`)).toBeVisible();
        await expect(app.page.locator(`#${parameter}-verdi`)).toHaveText(value);
        await expect(app.page.locator(`#${parameter}-verdi > *`)).toHaveCount(0);
    });
}

for (const [name, response, message] of [
    ['HTTP-feil', {status: 500, body: ''}, 'Kunne ikke hente gruppenavnforslag (HTTP 500).'],
    ['ugyldige data', {json: {}}, 'Uventet respons: forventet en liste med gruppenavn.']
] as const) {
    test(`gruppeforslag viser ${name} uten å deaktivere søk`, async ({app}) => {
        await app.page.route('**/gruppenavn.json', route => route.fulfill(response));
        await app.open('grupper');
        await expect(app.page.locator('#gruppenavn-status')).toHaveText(`Henting av gruppenavnforslag feilet: ${message}`);
        await expect(app.page.locator('#gruppenavn-status')).toHaveClass(/error/);
        await expect(app.page.locator('#gruppenavn option')).toHaveCount(0);
        await expect(app.page.locator('#vis-medlemmer')).toBeEnabled();
    });
}

test('gruppeutforskeren laster enhetsforslag fra en statisk fil', async ({app}) => {
    await app.open('grupper');
    const option = app.page.locator('#enheter option[value="vy600u"]');
    await expect(option).toHaveAttribute('value', 'vy600u');
    await expect(option).toHaveAttribute('label', 'Kontroll \u00d8st');
    await expect(app.page.locator('#tilgangsenhetId')).toHaveAttribute('list', 'enheter');
    await expect(app.page.locator('#enheter-status')).toBeEmpty();
});

test('enhetssøk tillater navn lengre enn seks tegn, men krever en ID ved innsending', async ({app}) => {
    await app.open('grupper');
    const input = app.page.locator('#tilgangsenhetId');
    await input.pressSequentially('Kontroll');
    await expect(input).toHaveValue('Kontroll');
    expect(await input.evaluate((element: HTMLInputElement) => element.validity.patternMismatch)).toBe(true);
    for (const id of ['vy600u', '1234']) {
        await input.fill(id);
        expect(await input.evaluate((element: HTMLInputElement) => element.validity.valid)).toBe(true);
    }
});

for (const [name, response, message] of [
    ['HTTP-feil', {status: 500, body: ''}, 'Kunne ikke hente enhetsforslag (HTTP 500).'],
    ['ugyldige data', {json: {}}, 'Uventet respons: forventet en liste med orgEnheter.']
] as const) {
    test(`enhetsforslag viser ${name} uten å deaktivere søk`, async ({app}) => {
        await app.page.route('**/enheter.json', route => route.fulfill(response));
        await app.open('grupper');
        await expect(app.page.locator('#enheter-status')).toHaveText(`Henting av enhetsforslag feilet: ${message}`);
        await expect(app.page.locator('#enheter-status')).toHaveClass(/error/);
        await expect(app.page.locator('#enheter option')).toHaveCount(0);
        await expect(app.page.locator('#nom-form button[type="submit"]')).toBeEnabled();
    });
}

test('gruppeutforskeren sammenligner basismedlemmer med permisjonsstatus som standard', async ({app}) => {
    await app.open('grupper', [
        json(basisUrl, ansatte),
        json(permisjonUrl, [{navIdent: 'B123456'}]),
        json(nomBulkUrl, nomAnsatte),
        {url: enhetsnavnUrl, body: 'Testenhet'}
    ]);
    const {page, calls} = app;
    await submit(page, '#gruppe-form', 'Basis');
    await expect(page.locator('#status')).toHaveText('2 medlemmer i Basis');
    expect(calls).toHaveLength(4);
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(page.locator('.sok-panel')).toHaveCount(1);
    await expect(page.locator('#felles-resultat')).toBeVisible();
    await expect(page.locator('#sammenligning-detaljer')).toBeVisible();
    await expect(page.locator('#felles-medlemmer tr')).toHaveText([
        'Kun i Basis1', 'Basis og Ansatt er i permisjon1'
    ]);
    await expect(page.locator('#sammenligning-tabell-overskrift th')).toHaveText([
        'Nav-ident', 'Navn', 'Nom tilgangsenhet', 'Nom tilgangsenhet navn', 'Ansatt er i permisjon'
    ]);
    const memberRows = page.locator('#sammenligning-tabell-rader tr');
    await expect(memberRows).toHaveCount(2);
    await expect(memberRows.locator('td:last-child')).toHaveText(['', '\u2713']);
    await expect(memberRows.first().locator('td').nth(2)).toHaveText('Testenhet');
    await page.locator('#kopier-detaljvisning').click();
    await expect(page.locator('#kopier-status')).toHaveText('Tabellen er kopiert til utklippstavlen.');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
        'B123456;Testansatt B;1234;Testenhet;true'
    );
    const memberSort = page.locator('#sammenligning-tabell-overskrift .sorter-knapp').first();
    await memberSort.click();
    await memberSort.click();
    await expect(memberRows.first().locator('th')).toHaveText('B123456');
    await expect(memberRows.first().locator('a')).toHaveAttribute('href', '/html/ansatt.html?ansattid=B123456');
});

for (const [name, response, error] of [
    ['tom permisjonsgruppe', json(permisjonUrl, []), undefined],
    ['feil ved permisjonsoppslag', json(permisjonUrl, {detail: 'Ingen tilgang'}, 403), 'Ingen tilgang'],
    ['ugyldig svar fra permisjonsoppslag', json(permisjonUrl, {}), 'Uventet respons: forventet en liste med nav-identer.']
] satisfies [string, MockResponse, string | undefined][]) {
    test(`visningen av basismedlemmer håndterer ${name}`, async ({app}) => {
        await app.open('grupper', [
            json(basisUrl, ansatte), response, json(nomBulkUrl, nomAnsatte),
            {url: enhetsnavnUrl, body: 'Testenhet'}
        ]);
        const {page} = app;
        await submit(page, '#gruppe-form', 'Basis');
        await expect(page.locator('#sammenligning-detaljer')).toBeVisible();
        await expect(page.locator('#sammenligning-tabell-rader tr td:last-child'))
            .toHaveText(error ? ['Oppslag feilet', 'Oppslag feilet'] : ['', '']);
        if (error) {
            await expect(page.locator('#felles-status')).toHaveText(`Kunne ikke hente permisjonsstatus: ${error}`);
            await expect(page.locator('#felles-status')).toHaveClass(/error/);
            await expect(page.locator('#felles-medlemmer tr')).toHaveCount(0);
        } else {
            await expect(page.locator('#felles-medlemmer tr')).toHaveText([
                'Kun i Basis2', 'Basis og Ansatt er i permisjon0'
            ]);
        }
    });
}

test('gruppeutforskeren legger til og fjerner sammenligningspaneler', async ({app}) => {
    await app.open('grupper', [
        json(basisUrl, ansatte),
        json(sammenligningUrl, [ansatte[0]]),
        json(permisjonUrl, [{navIdent: 'B123456'}]),
        json(nomBulkUrl, nomAnsatte),
        {url: enhetsnavnUrl, body: 'Testenhet'},
        json(permisjonUrl, [{navIdent: 'B123456'}]),
        json(nomBulkUrl, nomAnsatte),
        {url: enhetsnavnUrl, body: 'Testenhet'},
        json(permisjonUrl, [{navIdent: 'B123456'}]),
        json(nomBulkUrl, nomAnsatte),
        {url: enhetsnavnUrl, body: 'Testenhet'}
    ]);
    const {page} = app;
    await submit(page, '#gruppe-form', 'Basis');
    await expect(page.locator('#felles-resultat')).toBeVisible();
    await page.locator('.nytt-sok').click();
    await expect(page.locator('#felles-resultat')).toBeHidden();
    const panel = page.locator('.sok-panel').nth(1);
    await expect(panel.locator('label')).toHaveAttribute('for', await panel.locator('input').getAttribute('id') ?? '');
    await submit(page, '#gruppe-form-2', 'Sammenligning');
    await expect(page.locator('#felles-resultat')).toBeVisible();
    await expect(page.locator('#sammenligning-detaljer')).toBeVisible();
    await panel.locator('.fjern-gruppe').click();
    await expect(page.locator('.sok-panel')).toHaveCount(1);
    await expect(page.locator('#felles-resultat')).toBeVisible();
    await expect(page.locator('#felles-medlemmer tr')).toHaveText([
        'Kun i Basis1', 'Basis og Ansatt er i permisjon1'
    ]);
    await expect(page.locator('html')).not.toHaveClass(/soker/);
});

test.describe('detaljer for gruppesammenligning', () => {
    test.beforeEach(async ({app}) => {
        await app.open('grupper', [
            json(basisUrl, ansatte),
            json(sammenligningUrl, [ansatte[0]]),
            json(permisjonUrl, [{navIdent: 'B123456'}, {navIdent: 'C123456'}]),
            json(nomBulkUrl, nomAnsatte),
            {url: enhetsnavnUrl, body: 'Testenhet'},
            json(permisjonUrl, [{navIdent: 'B123456'}, {navIdent: 'C123456'}]),
            json(nomBulkUrl, nomAnsatte),
            {url: enhetsnavnUrl, body: 'Testenhet'}
        ]);
        await submit(app.page, '#gruppe-form', 'Basis');
        await app.page.locator('.nytt-sok').click();
        await submit(app.page, '#gruppe-form-2', 'Sammenligning');
        await expect(app.page.locator('#sammenligning-detaljer')).toBeVisible();
    });

    test('beriker enheter og viser oppsummeringer av medlemskap', async ({app}) => {
        const {page, calls} = app;
        expect(calls).toHaveLength(8);
        const nomCall = calls.find(call => new URL(call.url()).pathname === nomBulkUrl);
        expect(nomCall?.postDataJSON()).toEqual(['A123456', 'B123456']);
        const summary = page.locator('#felles-medlemmer tr');
        await expect(summary).toHaveText([
            'Kun i Basis1', 'Basis og Ansatt er i permisjon1', 'Basis og Sammenligning1'
        ]);
        await expect(summary.nth(0).locator('td').nth(1)).toHaveText('1');
        await expect(summary.nth(1).locator('td').nth(1)).toHaveText('1');
        const rows = page.locator('#sammenligning-tabell-rader tr');
        await expect(rows.first().locator('td').nth(1)).toHaveText('1234');
        await expect(rows.first().locator('td').nth(2)).toHaveText('Testenhet');
        await expect(rows.first().locator('td').nth(3)).toHaveText('\u2713');
        await expect(rows.nth(1).locator('td').nth(3)).toBeEmpty();
        await expect(page.locator('#sammenligning-tabell-overskrift th')).toHaveText([
            'Nav-ident', 'Navn', 'Nom tilgangsenhet', 'Nom tilgangsenhet navn',
            'Sammenligning', 'Ansatt er i permisjon'
        ]);
        await expect(rows.first().locator('td').nth(4)).toBeEmpty();
        await expect(rows.nth(1).locator('td').nth(4)).toHaveText('\u2713');
    });

    for (const [name, column] of [['ansatt-ID', 0], ['permisjonsstatus', 5]] as const) {
        test(`sorterer etter ${name}`, async ({app}) => {
            const sort = app.page.locator('#sammenligning-tabell-overskrift .sorter-knapp').nth(column);
            await sort.click();
            await sort.click();
            await expect(app.page.locator('#sammenligning-tabell-rader tr').first().locator('th'))
                .toHaveText('B123456');
        });
    }

    test('kopierer enhetsdetaljer og medlemskap', async ({app}) => {
        await app.page.locator('#kopier-detaljvisning').click();
        await expect(app.page.locator('#kopier-status')).toHaveText('Tabellen er kopiert til utklippstavlen.');
        const copied = await app.page.evaluate(() => navigator.clipboard.readText());
        expect(copied).toContain('Sammenligning;Ansatt er i permisjon');
        expect(copied).toContain('A123456;Testansatt A;1234;Testenhet;true;false');
        expect(copied).toContain('B123456;Testansatt B;1234;Testenhet;false;true');
    });
});

for (const [name, response, error, reverseLookups] of [
    ['tom gruppe', json(permisjonUrl, []), undefined],
    ['tom gruppe med omvendt rekkefølge på simulerte svar', json(permisjonUrl, []), undefined, true],
    ['HTTP-feil', json(permisjonUrl, {detail: 'Ingen tilgang'}, 403), 'Ingen tilgang'],
    ['nettverksfeil', {url: permisjonUrl, abort: true}, 'Failed to fetch'],
    ['ugyldig liste', json(permisjonUrl, {}), 'Uventet respons: forventet en liste med nav-identer.'],
    ['ugyldig medlem', json(permisjonUrl, [{navIdent: 42}]), 'Uventet respons: forventet en liste med nav-identer.']
] satisfies [string, MockResponse, string | undefined, boolean?][]) {
    test(`gruppedetaljer beholder permisjonskolonnen ved ${name}`, async ({app}) => {
        const lookups = [
            response,
            json(nomBulkUrl, nomAnsatte)
        ];
        await app.open('grupper', [
            json(basisUrl, ansatte), json(sammenligningUrl, [ansatte[0]]),
            json(permisjonUrl, []), json(nomBulkUrl, nomAnsatte),
            {url: enhetsnavnUrl, body: 'Testenhet'},
            ...(reverseLookups ? lookups.reverse() : lookups), {url: enhetsnavnUrl, body: 'Testenhet'}
        ]);
        const {page} = app;
        await submit(page, '#gruppe-form', 'Basis');
        await page.locator('.nytt-sok').click();
        await submit(page, '#gruppe-form-2', 'Sammenligning');
        await expect(page.locator('#sammenligning-tabell-overskrift th').last())
            .toHaveText('Ansatt er i permisjon');
        const cells = page.locator('#sammenligning-tabell-rader tr td:last-child');
        await expect(cells).toHaveText(error ? ['Oppslag feilet', 'Oppslag feilet'] : ['', '']);
        if (error) {
            await expect(cells.first()).toHaveClass(/error/);
            await expect(cells.first()).toHaveAttribute('title', error);
        }
        await expect(page.locator('#felles-medlemmer tr')).toHaveText([
            'Kun i Basis1', `Basis og Ansatt er i permisjon${error ? 'Oppslag feilet' : '0'}`,
            'Basis og Sammenligning1'
        ]);
        await page.locator('#kopier-detaljvisning').click();
        await expect(page.locator('#kopier-status')).toHaveText(error
            ? 'Kopiering feilet: Medlemskap er ikke ferdig hentet eller oppslaget feilet.'
            : 'Tabellen er kopiert til utklippstavlen.');
        if (!error) {
            expect(await page.evaluate(() => navigator.clipboard.readText()))
                .toContain('A123456;Testansatt A;1234;Testenhet;true;false');
        }
    });
}

for (const [id, response, extra, url] of [
    ['1234', nomAnsatte, [{url: enhetsnavnUrl, body: 'Testenhet'}], '/api/v1/nom/ansatte/1234'],
    ['ab123c', {ansatte: nomAnsatte, navn: 'Testenhet'}, [], '/api/v1/nom/ansatte/enhet/ab123c']
] satisfies [string, unknown, MockResponse[], string][]) {
    test(`gruppeutforskeren bevarer URL-oppslag for ${id}`, async ({app}) => {
        await app.open('grupper', [
            json(url, response), ...extra,
            json(permisjonUrl, [{navIdent: 'B123456'}]),
            json(nomBulkUrl, nomAnsatte),
            {url: enhetsnavnUrl, body: 'Testenhet'}
        ], `?tilgangsenhetId=${id}`);
        const {page} = app;
        await expect(page.locator('#nom-status')).toContainText('2 medlemmer i');
        await expect(page.locator('#nom-status')).toContainText('Testenhet');
        expect(new URL(app.calls[0].url()).pathname).toBe(url);
        await expect(page.locator('.nytt-sok')).toBeEnabled();
        await expect(page.locator('#sammenligning-detaljer')).toBeVisible();
        await expect(page.locator('#sammenligning-tabell-rader tr td:last-child')).toHaveText(['', '\u2713']);
        await expect(page.locator('html')).not.toHaveClass(/soker/);
    });
}

for (const [name, response, message] of [
    ['HTTP-feil', json(basisUrl, {detail: 'Ingen tilgang'}, 403), 'Ingen tilgang'],
    ['ugyldig liste', json(basisUrl, {}), 'Uventet respons: forventet en liste med medlemmer.'],
    ['ugyldig medlem', json(basisUrl, [{navIdent: 42, visningNavn: 'Ugyldig'}]), 'Uventet respons: mangler nav-ident eller navn.']
] satisfies [string, MockResponse, string][]) {
    test(`gruppeutforskeren viser ${name}`, async ({app}) => {
        await app.open('grupper', [response]);
        const {page} = app;
        await submit(page, '#gruppe-form', 'Basis');
        await expect(page.locator('#status')).toHaveText(`Henting feilet: ${message}`);
        await expect(page.locator('#status')).toHaveClass(/error/);
        await expect(page.locator('#vis-medlemmer')).toBeEnabled();
    });
}

test('matrisen krever en basisgruppe før søk etter medlemskap', async ({app}) => {
    await app.open('gruppematrise');
    await submit(app.page, '#sok-form', 'TEMA');
    expect(app.calls).toHaveLength(0);
    await expect(app.page.locator('#status')).toHaveText('Velg f\u00f8rst en gruppe som skal utforskes.');
});

test.describe('medlemskapsmatrise', () => {
    test.beforeEach(async ({app}) => {
        await app.open('gruppematrise', [
            json(basisUrl, ansatte),
            json(nomBulkUrl, nomAnsatte),
            json(matriseUrl, [
                {ansatt: ansatte[0], grupper: ['TEMA 10', 'TEMA 2', 'OTHER']},
                {ansatt: ansatte[1], grupper: ['TEMA 2']},
                {ansatt: {navIdent: 'C123456'}, grupper: ['TEMA 3']}
            ]),
            json(permisjonUrl, [{navIdent: 'B123456'}])
        ]);
        await submit(app.page, '#gruppe-form', 'Basis');
        await submit(app.page, '#sok-form', 'TEMA');
        await expect(app.page.locator('#status')).toHaveText('2 ansatte og 3 grupper');
    });

    test('beholder ansatte fra basisgruppen og filtrerer gruppenavn', async ({app}) => {
        const {page, calls} = app;
        expect(calls).toHaveLength(4);
        const nomCall = calls.find(call => new URL(call.url()).pathname === nomBulkUrl);
        expect(nomCall?.postDataJSON()).toEqual(['A123456', 'B123456']);
        await expect(page.locator('#basis-status')).toContainText('2 ansatt(e) valgt fra Basis.');
        await expect(page.locator('#resultat')).toBeVisible();
        await expect(page.locator('#tabell-overskrift th')).toHaveText([
            'Nav-ident', 'Navn', 'Nom-enhet', 'Ansatt er i permisjon', 'TEMA 10', 'TEMA 2'
        ]);
        const rows = page.locator('#tabell-rader tr');
        await expect(rows).toHaveCount(2);
        await expect(rows.first().locator('td').nth(1)).toHaveText('1234');
        await expect(rows.first().locator('td').nth(3)).toHaveAttribute('aria-label', 'Medlem');
        await expect(rows.nth(1).locator('td').nth(3)).toHaveClass('nei');
        await expect(rows.first().locator('a')).toHaveAttribute('href', '/html/ansatt.html?ansattid=A123456');
    });

    test('sorterer ansatte etter ID', async ({app}) => {
        const sort = app.page.locator('#tabell-overskrift th').first().locator('button');
        await sort.click();
        await sort.click();
        await expect(app.page.locator('#tabell-rader tr').first().locator('th')).toHaveText('B123456');
    });

    test('kopierer ansattes medlemskap', async ({app}) => {
        await app.page.locator('#kopier-matrise').click();
        await expect(app.page.locator('#kopier-status')).toHaveText('Matrisen er kopiert til utklippstavlen.');
        const copied = await app.page.evaluate(() => navigator.clipboard.readText());
        expect(copied).toContain('A123456;Testansatt A;1234;false;true;true');
        expect(copied).toContain('B123456;Testansatt B;1234;true;false;true');
    });
});

for (const [id, response, url] of [
    ['1234', nomAnsatte, '/api/v1/nom/ansatte/1234'],
    ['ab123c', {ansatte: nomAnsatte, navn: 'Testenhet'}, '/api/v1/nom/ansatte/enhet/ab123c']
] satisfies [string, unknown, string][]) {
    test(`matrisen støtter Nom-oppslag for ${id} og tomme resultater`, async ({app}) => {
        await app.open('gruppematrise', [
            json(url, response), json(nomBulkUrl, nomAnsatte),
            json('/api/v1/gruppe/medlemmer/sok/per-ansatt?gruppeNavn=MISSING', []), json(permisjonUrl, [])
        ]);
        const {page} = app;
        await submit(page, '#nom-form', id);
        expect(new URL(app.calls[0].url()).pathname).toBe(url);
        await expect(page.locator('#nom-status')).toContainText('2 ansatt');
        await submit(page, '#sok-form', 'MISSING');
        await expect(page.locator('#resultat')).toBeHidden();
        await expect(page.locator('#status')).toContainText('Ingen av de 2 ansatte');
    });
}

test('matrisen viser oppslagsfeil', async ({app}) => {
    await app.open('gruppematrise', [
        json(basisUrl, {detail: 'Ingen tilgang'}, 403),
        json(basisUrl, ansatte), json(nomBulkUrl, nomAnsatte),
        json(matriseUrl, {detail: 'S\u00f8k feilet'}, 500)
    ]);
    const {page} = app;
    await submit(page, '#gruppe-form', 'Basis');
    await expect(page.locator('#basis-status')).toHaveText('Henting feilet: Ingen tilgang');
    await submit(page, '#gruppe-form', 'Basis');
    await submit(page, '#sok-form', 'TEMA');
    await expect(page.locator('#status')).toHaveText('S\u00f8k feilet');
    await expect(page.locator('#status')).toHaveClass(/error/);
});

for (const [name, response, error] of [
    ['HTTP-feil', json(permisjonUrl, {detail: 'Ingen tilgang'}, 403), 'Ingen tilgang'],
    ['HTTP-feil uten svarinnhold', {url: permisjonUrl, status: 503, body: ''}, 'Kunne ikke hente disablede brukere (HTTP 503).'],
    ['nettverksfeil', {url: permisjonUrl, abort: true}, 'Failed to fetch'],
    ['ugyldig liste', json(permisjonUrl, {}), 'Uventet respons: forventet en liste med nav-identer.'],
    ['ugyldig medlem', json(permisjonUrl, [{navIdent: 42}]), 'Uventet respons: forventet en liste med nav-identer.']
] satisfies [string, MockResponse, string][]) {
    test(`matrisen bevarer delvise resultater ved ${name} i permisjonsoppslag`, async ({app}) => {
        await app.open('gruppematrise', [
            json(basisUrl, ansatte), json(nomBulkUrl, nomAnsatte),
            json(matriseUrl, [{ansatt: ansatte[0], grupper: ['TEMA']}]),
            response
        ]);
        const {page} = app;
        await submit(page, '#gruppe-form', 'Basis');
        await submit(page, '#sok-form', 'TEMA');
        await expect(page.locator('#resultat')).toBeVisible();
        await expect(page.locator('#status')).toHaveClass(/error/);
        await expect(page.locator('#status')).toContainText('Kunne ikke hente permisjonsstatus.');
        await expect(page.locator('#tabell-overskrift th')).toHaveText([
            'Nav-ident', 'Navn', 'Nom-enhet', 'Ansatt er i permisjon', 'TEMA'
        ]);
        const rows = page.locator('#tabell-rader tr');
        const permissionCells = rows.locator('td:nth-child(4)');
        await expect(permissionCells).toHaveText(['Oppslag feilet', 'Oppslag feilet']);
        await expect(permissionCells.first()).toHaveClass(/error/);
        await expect(permissionCells.first()).toHaveAttribute('title', error);
        await expect(rows.first().locator('td').nth(1)).toHaveText('1234');
        await expect(rows.first().locator('td').last()).toHaveText('\u2713');
        await page.evaluate(() => navigator.clipboard.writeText('unchanged'));
        await page.locator('#kopier-matrise').click();
        await expect(page.locator('#kopier-status')).toHaveText(
            'Kopiering feilet: Kan ikke kopiere matrisen fordi ett eller flere oppslag feilet.'
        );
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('unchanged');
    });
}

for (const [name, response, error] of [
    ['HTTP-feil', json(nomBulkUrl, {detail: 'Utilgjengelig'}, 503), 'HTTP 503'],
    ['nettverksfeil', {url: nomBulkUrl, abort: true}, 'Failed to fetch'],
    ['ugyldig liste', json(nomBulkUrl, {}), 'Uventet respons fra Nom: forventet en liste med ansatte med navident og orgTilknytninger.'],
    ['ugyldig ansatt', json(nomBulkUrl, [{navident: 42}]), 'Uventet respons fra Nom: forventet en liste med ansatte med navident og orgTilknytninger.']
] satisfies [string, MockResponse, string][]) {
    test(`matrisen bevarer delvise resultater ved ${name} i Nom-oppslag`, async ({app}) => {
        await app.open('gruppematrise', [
            json(basisUrl, ansatte), response,
            json(matriseUrl, [{ansatt: ansatte[0], grupper: ['TEMA']}]),
            json(permisjonUrl, [{navIdent: 'B123456'}])
        ]);
        const {page} = app;
        await submit(page, '#gruppe-form', 'Basis');
        await expect(page.locator('#basis-status')).toHaveClass(/error/);
        await expect(page.locator('#basis-status')).toContainText(`Kunne ikke hente Nom-enheter: ${error}`);
        await submit(page, '#sok-form', 'TEMA');
        await expect(page.locator('#resultat')).toBeVisible();
        await expect(page.locator('#status')).toHaveClass(/error/);
        await expect(page.locator('#status')).toContainText('Kunne ikke hente Nom-enheter.');
        const rows = page.locator('#tabell-rader tr');
        const unitCells = rows.locator('td:nth-child(3)');
        await expect(unitCells).toHaveText(['Oppslag feilet', 'Oppslag feilet']);
        await expect(unitCells.first()).toHaveClass(/error/);
        await expect(unitCells.first()).toHaveAttribute('title', error);
        await expect(rows.nth(1).locator('td').nth(2)).toHaveText('\u2713');
        await expect(rows.first().locator('td').last()).toHaveText('\u2713');
        await page.locator('#kopier-matrise').click();
        await expect(page.locator('#kopier-status')).toHaveText(
            'Kopiering feilet: Kan ikke kopiere matrisen fordi ett eller flere oppslag feilet.'
        );
    });
}

test('matrisen viser ukjent permisjonsstatus når ingen samsvarende medlemskap returneres', async ({app}) => {
    await app.open('gruppematrise', [
        json(basisUrl, ansatte), json(nomBulkUrl, nomAnsatte),
        json(matriseUrl, []), json(permisjonUrl, {detail: 'Utilgjengelig'}, 503)
    ]);
    const {page} = app;
    await submit(page, '#gruppe-form', 'Basis');
    await submit(page, '#sok-form', 'TEMA');
    await expect(page.locator('#resultat')).toBeVisible();
    await expect(page.locator('#tabell-rader tr td.error')).toHaveText(['Oppslag feilet', 'Oppslag feilet']);
    await expect(page.locator('#status')).toContainText('Kunne ikke hente permisjonsstatus.');
});

test('matrisen fjerner feilmarkeringer og tillater kopiering etter vellykkede oppslag', async ({app}) => {
    await app.open('gruppematrise', [
        json(basisUrl, ansatte), json(nomBulkUrl, {}, 503),
        json(matriseUrl, [{ansatt: ansatte[0], grupper: ['TEMA']}]), json(permisjonUrl, {}, 503),
        json(basisUrl, ansatte), json(nomBulkUrl, nomAnsatte),
        json(matriseUrl, [{ansatt: ansatte[0], grupper: ['TEMA']}]), json(permisjonUrl, [])
    ]);
    const {page} = app;
    await submit(page, '#gruppe-form', 'Basis');
    await submit(page, '#sok-form', 'TEMA');
    await expect(page.locator('#status')).toContainText('Kunne ikke hente Nom-enheter og permisjonsstatus.');
    await expect(page.locator('#tabell-rader td.error')).toHaveCount(4);
    await page.locator('#kopier-matrise').click();
    await expect(page.locator('#kopier-status')).toHaveClass(/error/);

    await submit(page, '#gruppe-form', 'Basis');
    await submit(page, '#sok-form', 'TEMA');
    await expect(page.locator('#resultat')).toBeVisible();
    await expect(page.locator('#basis-status')).not.toHaveClass(/error/);
    await expect(page.locator('#status')).toHaveText('2 ansatte og 1 grupper');
    await expect(page.locator('#status')).not.toHaveClass(/error/);
    await expect(page.locator('#tabell-rader td.error')).toHaveCount(0);
    await page.locator('#kopier-matrise').click();
    await expect(page.locator('#kopier-status')).toHaveText('Matrisen er kopiert til utklippstavlen.');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('A123456;Testansatt A;1234;true');
});

test('matrisen viser utklippstavlefeil via den synlige kopieringsknappen', async ({app}) => {
    await app.page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {value: undefined}));
    await app.open('gruppematrise', [
        json(basisUrl, ansatte), json(nomBulkUrl, nomAnsatte),
        json(matriseUrl, [{ansatt: ansatte[0], grupper: ['TEMA']}]),
        json(permisjonUrl, [])
    ]);
    const {page} = app;
    await submit(page, '#gruppe-form', 'Basis');
    await submit(page, '#sok-form', 'TEMA');
    await page.locator('#kopier-matrise').click();
    await expect(page.locator('#kopier-status')).toContainText('Utklippstavlen er ikke tilgjengelig');
    await expect(page.locator('#kopier-status')).toHaveClass(/error/);
    await expect(page.locator('#kopier-matrise')).toBeEnabled();
});

for (const name of ['grupper', 'gruppematrise']) {
    test(`${name} krever et Nom-enhetsobjekt som inneholder en ansattliste`, async ({app}) => {
        await app.open(name, [json('/api/v1/nom/ansatte/enhet/ab123c', nomAnsatte)]);
        await submit(app.page, '#nom-form', 'ab123c');
        await expect(app.page.locator('#nom-status'))
            .toHaveText('Henting feilet: Uventet respons: forventet en liste med medlemmer.');
        await expect(app.page.locator('#nom-status')).toHaveClass(/error/);
    });
}
