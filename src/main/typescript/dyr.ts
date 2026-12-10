import {erPaaGorilla, GORILLA_BREDDE, GORILLA_HOYDE, gorillaPosisjoner, erPaaElefantPosisjon, elefantPosisjoner, apePosisjoner, erPaaApe, lovePosisjoner, erPaaLovePosisjon, LOVE_BOKS, sebraPosisjoner, erPaaSebra, SEBRA_BOKS, krokodillePosisjoner, erPaaKrokodille, KROKODILLE_BOKS, kamelPosisjoner, erPaaKamel, KAMEL_BOKS, flodhestPosisjoner, erPaaFlodhest, FLODHEST_BOKS, sjiraffPosisjoner, erPaaSjiraff, SJIRAFF_BOKS, juletrePosisjoner, erPaaJuletre, JULETRE_BOKS, rudolfPosisjoner, erPaaRudolf, RUDOLF_BOKS, type Posisjon} from './dyrlogikk.js';
import {baesj, blinkStjerne, broel, bukk, fellJulekuler, gjesp, hopp, kastApensJulegave, kastJulegave, kastMedHodet, loftSnabel, snapp, spytt, STOPP_BAKGRUNNSANIMASJONER, vuggJulegave} from './dyranimasjon.js';

const svgElement = <K extends keyof SVGElementTagNameMap>(tag: K) =>
    document.createElementNS('http://www.w3.org/2000/svg', tag);

const lag = document.createElement('div');
lag.setAttribute('aria-hidden', 'true');
// z-index -1 legger gorillaene over bakgrunnen, men bak sidens innhold
lag.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none;overflow:hidden;z-index:-1';
document.body.append(lag);

let gorillaer: { posisjon: Posisjon; bilde: HTMLImageElement; gave: SVGUseElement }[] = [];
let elefanter: { posisjon: Posisjon; snabel: SVGUseElement }[] = [];
let aper: { posisjon: Posisjon; gave: SVGUseElement }[] = [];
let lover: { posisjon: Posisjon; munn: SVGUseElement }[] = [];
let sjiraffer: { posisjon: Posisjon; hals: SVGUseElement }[] = [];
let flodhester: { posisjon: Posisjon; munn: SVGUseElement; kjeve: SVGUseElement }[] = [];
let kamler: { posisjon: Posisjon; hode: SVGUseElement; spytt: SVGCircleElement }[] = [];
let krokodiller: { posisjon: Posisjon; kjeve: SVGUseElement }[] = [];
let sebraer: { posisjon: Posisjon; hode: SVGUseElement }[] = [];
let juletraer: { posisjon: Posisjon; julekuler: SVGUseElement[]; stjerne: SVGUseElement; gave: SVGUseElement }[] = [];
let reinsdyr: { posisjon: Posisjon; kuler: SVGUseElement; hale: SVGUseElement; nese: SVGUseElement }[] = [];

const LOVE_ROT = {x: 131, y: 87};

// Sjiraffen står i 377,303 i flisen, rotert -8 grader; halsen er festet i 30,10 (lokale koordinater)
const SJIRAFF_ROT = {x: 377, y: 303};

// Flodhesten står i 126,478 i flisen, rotert -3 grader og skalert 0,82; kjeven henger i 45,38 (lokale koordinater)
const FLODHEST_ROT = {x: 126, y: 478};

// Kamelen står i 594,88 i flisen, rotert -5 grader og skalert 0,74; halsen er festet i 45,15 (lokale koordinater)
const KAMEL_ROT = {x: 594, y: 88};

// Krokodillen står i 363,505 i flisen, rotert -4 grader og skalert 0,82; overkjeven henger i 58,8 (lokale koordinater)
const KROKODILLE_ROT = {x: 363, y: 505};

// Sebraen står i 140,287 i flisen, rotert -10 grader og skalert 0,8; halsen er festet i 20,15 (lokale koordinater)
const SEBRA_ROT = {x: 140, y: 287};

const JULEKULER = ['christmas-bauble-1', 'christmas-bauble-2', 'christmas-bauble-3'];
const JULETRE_ROT = {x: 608, y: 584, skala: .9};
const RUDOLF_ROT = {x: 489, y: 410};

function plasserDyr() {
    const rot = document.documentElement;
    const bredde = rot.clientWidth;
    const hoyde = rot.getBoundingClientRect().height;
    lag.style.width = `${bredde}px`;
    lag.style.height = `${Math.max(hoyde, rot.scrollHeight)}px`;
    lag.replaceChildren();
    gorillaer = gorillaPosisjoner(bredde, hoyde).map(posisjon => {
        const bilde = document.createElement('img');
        bilde.src = '/images/gorilla.svg';
        bilde.alt = '';
        bilde.width = GORILLA_BREDDE;
        bilde.height = GORILLA_HOYDE;
        bilde.style.cssText = `position:absolute;left:${posisjon.x}px;top:${posisjon.y}px;transform-origin:50% 100%`;
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '-76 -84 152 160');
        svg.setAttribute('width', `${GORILLA_BREDDE}`);
        svg.setAttribute('height', `${GORILLA_HOYDE}`);
        svg.style.cssText = `position:absolute;left:${posisjon.x}px;top:${posisjon.y}px;overflow:visible`;
        const gave = svgElement('use');
        gave.setAttribute('href', '/images/gorilla.svg#christmas-present');
        gave.style.cssText = 'opacity:0;transform-origin:60px 42px';
        svg.append(gave);
        lag.append(bilde, svg);
        return {posisjon, bilde, gave};
    });
    elefanter = elefantPosisjoner(bredde, hoyde).map(posisjon => {
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '-100 -45 210 140');
        svg.setAttribute('width', '210');
        svg.setAttribute('height', '140');
        svg.style.cssText = `position:absolute;left:${posisjon.x - 20}px;top:${posisjon.y - 9}px;overflow:visible;transform:rotate(8deg) scale(.78);transform-origin:100px 45px`;
        const kropp = svgElement('use');
        kropp.setAttribute('href', '/images/wildlife.svg#elephant-body');
        const snabel = svgElement('use');
        snabel.setAttribute('href', '/images/wildlife.svg#elephant-trunk');
        snabel.style.cssText = 'transform-box:view-box;transform-origin:72px 8px';
        const detaljer = svgElement('use');
        detaljer.setAttribute('href', '/images/wildlife.svg#elephant-details');
        svg.append(kropp, snabel, detaljer);
        lag.append(svg);
        return {posisjon, snabel};
    });
    aper = apePosisjoner(bredde, hoyde).map(posisjon => {
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '0 0 110 110');
        svg.setAttribute('width', '110');
        svg.setAttribute('height', '110');
        svg.style.cssText = `position:absolute;left:${posisjon.x}px;top:${posisjon.y}px;overflow:visible`;
        const kropp = svgElement('use');
        kropp.setAttribute('href', '/images/wildlife.svg#monkey');
        const gave = svgElement('use');
        gave.setAttribute('href', '/images/gorilla.svg#christmas-present');
        gave.setAttribute('x', '6');
        gave.setAttribute('y', '2');
        gave.style.cssText = 'transform-box:view-box;transform-origin:66px 44px';
        svg.append(kropp, gave);
        lag.append(svg);
        vuggJulegave(gave);
        return {posisjon, gave};
    });
    lover = lovePosisjoner(bredde, hoyde).map(posisjon => {
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '-100 -45 210 140');
        svg.setAttribute('width', '210');
        svg.setAttribute('height', '140');
        const venstre = posisjon.x - LOVE_BOKS.x + LOVE_ROT.x - 100;
        const topp = posisjon.y - LOVE_BOKS.y + LOVE_ROT.y - 45;
        svg.style.cssText = `position:absolute;left:${venstre}px;top:${topp}px;overflow:visible;transform:rotate(-8deg) scale(.78);transform-origin:100px 45px`;
        const munn = svgElement('use');
        munn.setAttribute('href', '/images/wildlife.svg#lion-mouth');
        munn.style.cssText = 'opacity:0;transform-box:view-box;transform-origin:132px 65px';
        svg.append(munn);
        lag.append(svg);
        return {posisjon, munn};
    });
    sjiraffer = sjiraffPosisjoner(bredde, hoyde).map(posisjon => {
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '-100 -120 200 240');
        svg.setAttribute('width', '200');
        svg.setAttribute('height', '240');
        const venstre = posisjon.x - SJIRAFF_BOKS.x + SJIRAFF_ROT.x - 100;
        const topp = posisjon.y - SJIRAFF_BOKS.y + SJIRAFF_ROT.y - 120;
        svg.style.cssText = `position:absolute;left:${venstre}px;top:${topp}px;overflow:visible;transform:rotate(-8deg);transform-origin:100px 120px`;
        const hals = svgElement('use');
        hals.setAttribute('href', '/images/wildlife.svg#giraffe-neck');
        svg.append(hals);
        lag.append(svg);
        return {posisjon, hals};
    });
    flodhester = flodhestPosisjoner(bredde, hoyde).map(posisjon => {
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '-100 -40 210 130');
        svg.setAttribute('width', '210');
        svg.setAttribute('height', '130');
        const venstre = posisjon.x - FLODHEST_BOKS.x + FLODHEST_ROT.x - 100;
        const topp = posisjon.y - FLODHEST_BOKS.y + FLODHEST_ROT.y - 40;
        svg.style.cssText = `position:absolute;left:${venstre}px;top:${topp}px;overflow:visible;transform:rotate(-3deg) scale(.82);transform-origin:100px 40px`;
        const munn = svgElement('use');
        munn.setAttribute('href', '/images/wildlife.svg#hippo-mouth');
        munn.style.opacity = '0';
        const kjeve = svgElement('use');
        kjeve.setAttribute('href', '/images/wildlife.svg#hippo-jaw');
        svg.append(munn, kjeve);
        lag.append(svg);
        return {posisjon, munn, kjeve};
    });
    kamler = kamelPosisjoner(bredde, hoyde).map(posisjon => {
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '-100 -80 200 190');
        svg.setAttribute('width', '200');
        svg.setAttribute('height', '190');
        const venstre = posisjon.x - KAMEL_BOKS.x + KAMEL_ROT.x - 100;
        const topp = posisjon.y - KAMEL_BOKS.y + KAMEL_ROT.y - 80;
        svg.style.cssText = `position:absolute;left:${venstre}px;top:${topp}px;overflow:visible;transform:rotate(-5deg) scale(.74);transform-origin:100px 80px`;
        const hode = svgElement('use');
        hode.setAttribute('href', '/images/wildlife.svg#camel-head');
        const spytt = svgElement('circle');
        spytt.setAttribute('cx', '88');
        spytt.setAttribute('cy', '-50');
        spytt.setAttribute('r', '4');
        spytt.setAttribute('fill', '#d9efe3');
        spytt.style.opacity = '0';
        svg.append(hode, spytt);
        lag.append(svg);
        return {posisjon, hode, spytt};
    });
    krokodiller = krokodillePosisjoner(bredde, hoyde).map(posisjon => {
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '-100 -30 220 90');
        svg.setAttribute('width', '220');
        svg.setAttribute('height', '90');
        const venstre = posisjon.x - KROKODILLE_BOKS.x + KROKODILLE_ROT.x - 100;
        const topp = posisjon.y - KROKODILLE_BOKS.y + KROKODILLE_ROT.y - 30;
        svg.style.cssText = `position:absolute;left:${venstre}px;top:${topp}px;overflow:visible;transform:rotate(-4deg) scale(.82);transform-origin:100px 30px`;
        const kjeve = svgElement('use');
        kjeve.setAttribute('href', '/images/wildlife.svg#crocodile-jaw');
        svg.append(kjeve);
        lag.append(svg);
        return {posisjon, kjeve};
    });
    sebraer = sebraPosisjoner(bredde, hoyde).map(posisjon => {
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '-100 -100 200 200');
        svg.setAttribute('width', '200');
        svg.setAttribute('height', '200');
        const venstre = posisjon.x - SEBRA_BOKS.x + SEBRA_ROT.x - 100;
        const topp = posisjon.y - SEBRA_BOKS.y + SEBRA_ROT.y - 100;
        svg.style.cssText = `position:absolute;left:${venstre}px;top:${topp}px;overflow:visible;transform:rotate(-10deg) scale(.8);transform-origin:100px 100px`;
        const hode = svgElement('use');
        hode.setAttribute('href', '/images/wildlife.svg#zebra-head');
        svg.append(hode);
        lag.append(svg);
        return {posisjon, hode};
    });
    reinsdyr = rudolfPosisjoner(bredde, hoyde).map(posisjon => {
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '-100 -120 200 240');
        svg.setAttribute('width', '200');
        svg.setAttribute('height', '240');
        const venstre = posisjon.x - RUDOLF_BOKS.x + RUDOLF_ROT.x - 100;
        const topp = posisjon.y - RUDOLF_BOKS.y + RUDOLF_ROT.y - 120;
        svg.style.cssText = `position:absolute;left:${venstre}px;top:${topp}px;overflow:visible;transform:rotate(5deg) scale(.72);transform-origin:100px 120px`;
        const hale = svgElement('use');
        hale.setAttribute('href', '/images/wildlife.svg#rudolf-tail');
        const kuler = svgElement('use');
        kuler.setAttribute('href', '/images/wildlife.svg#rudolf-droppings');
        kuler.style.opacity = '0';
        const nese = svgElement('use');
        nese.setAttribute('href', '/images/wildlife.svg#rudolf-nose');
        nese.style.cssText = 'opacity:0;filter:brightness(1.5) drop-shadow(0 0 12px #ff4545)';
        svg.append(hale, kuler, nese);
        lag.append(svg);
        return {posisjon, kuler, hale, nese};
    });
    juletraer = juletrePosisjoner(bredde, hoyde).map(posisjon => {
        const svg = svgElement('svg');
        svg.setAttribute('viewBox', '-100 -220 200 220');
        svg.setAttribute('width', `${200 * JULETRE_ROT.skala}`);
        svg.setAttribute('height', `${220 * JULETRE_ROT.skala}`);
        const venstre = posisjon.x - JULETRE_BOKS.x + JULETRE_ROT.x - 100 * JULETRE_ROT.skala;
        const topp = posisjon.y - JULETRE_BOKS.y + JULETRE_ROT.y - 220 * JULETRE_ROT.skala;
        svg.style.cssText = `position:absolute;left:${venstre}px;top:${topp}px;overflow:visible`;
        const julekuler = JULEKULER.map(id => {
            const julekule = svgElement('use');
            julekule.setAttribute('href', `/images/wildlife.svg#${id}`);
            return julekule;
        });
        const stjerne = svgElement('use');
        stjerne.setAttribute('href', '/images/wildlife.svg#christmas-star');
        stjerne.style.cssText = 'opacity:0;filter:brightness(1.8) drop-shadow(0 0 10px #ffe58a)';
        const gave = svgElement('use');
        gave.setAttribute('href', '/images/wildlife.svg#christmas-red-present');
        svg.append(...julekuler, stjerne, gave);
        lag.append(svg);
        return {posisjon, julekuler, stjerne, gave};
    });
}

const storrelsesobservator = new ResizeObserver(plasserDyr);
storrelsesobservator.observe(document.documentElement);
plasserDyr();

// Gorillaen er bak innholdet og skal bare reagere når pekeren er over selve bakgrunnen
function erDekket(element: Element | null) {
    for (let e = element; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        const bakgrunn = getComputedStyle(e);
        if (bakgrunn.backgroundColor !== 'rgba(0, 0, 0, 0)' || bakgrunn.backgroundImage !== 'none') return true;
    }
    return false;
}

let sistePaa: HTMLImageElement | undefined;
let sisteLove: typeof lover[number] | undefined;
let broellyd: HTMLAudioElement | undefined;
let paaElefant = false;
let sisteApe: SVGUseElement | undefined;
let sisteSjiraff: typeof sjiraffer[number] | undefined;
let sisteFlodhest: typeof flodhester[number] | undefined;
let sisteKamel: typeof kamler[number] | undefined;
let sisteKrokodille: typeof krokodiller[number] | undefined;
let sisteSebra: typeof sebraer[number] | undefined;
let sisteJuletre: typeof juletraer[number] | undefined;
let sisteRudolf: typeof reinsdyr[number] | undefined;

const DOBBELTTRYKK_MS = 500;
let ventendeTrykk: {tid: number; timer: number} | undefined;

function avbrytDyreanimasjoner() {
    for (const animasjon of lag.getAnimations({subtree: true})) animasjon.cancel();
    if (sisteRudolf) sisteRudolf.nese.style.opacity = '0';
    sisteLove = undefined;
    broellyd?.pause();
    paaElefant = false;
}

function veksleAnimasjoner() {
    const stoppet = document.body.classList.toggle(STOPP_BAKGRUNNSANIMASJONER);
    if (!lag.isConnected) return;
    if (stoppet) {
        avbrytDyreanimasjoner();
    } else {
        plasserDyr();
    }
}

function veksleDyr() {
    if (document.body.classList.toggle('skjul-dyr')) {
        avbrytDyreanimasjoner();
        storrelsesobservator.disconnect();
        lag.remove();
    } else {
        document.body.append(lag);
        storrelsesobservator.observe(document.documentElement);
        plasserDyr();
    }
}

document.addEventListener('keydown', hendelse => {
    if (hendelse.repeat) return;
    const mål = hendelse.target;
    const mellomrom = hendelse.key === ' ' && !hendelse.defaultPrevented &&
        !hendelse.altKey && !hendelse.ctrlKey && !hendelse.metaKey && !hendelse.shiftKey &&
        !(mål instanceof HTMLElement && mål.isContentEditable) &&
        !(mål instanceof Element && mål.closest('button, input, select, textarea, summary, [role="button"]'));
    const nå = performance.now();
    if (ventendeTrykk) {
        const dobbelttrykk = mellomrom && nå - ventendeTrykk.tid <= DOBBELTTRYKK_MS;
        window.clearTimeout(ventendeTrykk.timer);
        ventendeTrykk = undefined;
        if (dobbelttrykk) {
            veksleDyr();
            return;
        }
        veksleAnimasjoner();
    }
    if (!mellomrom) return;
    ventendeTrykk = {
        tid: nå,
        timer: window.setTimeout(() => {
            ventendeTrykk = undefined;
            veksleAnimasjoner();
        }, DOBBELTTRYKK_MS)
    };
});

document.addEventListener('mousemove', hendelse => {
    if (!lag.isConnected || document.body.classList.contains(STOPP_BAKGRUNNSANIMASJONER)) return;
    const {pageX, pageY} = hendelse;
    const gorilla = gorillaer.find(({posisjon}) => erPaaGorilla(pageX, pageY, posisjon));
    const love = lover.find(({posisjon}) => erPaaLovePosisjon(pageX, pageY, posisjon));
    const elefant = elefanter.find(({posisjon}) => erPaaElefantPosisjon(pageX, pageY, posisjon));
    const ape = aper.find(({posisjon}) => erPaaApe(pageX, pageY, posisjon));
    const juletre = juletraer.find(({posisjon}) => erPaaJuletre(pageX, pageY, posisjon));
    const sjiraff = sjiraffer.find(({posisjon}) => erPaaSjiraff(pageX, pageY, posisjon));
    const flodhest = flodhester.find(({posisjon}) => erPaaFlodhest(pageX, pageY, posisjon));
    const kamel = kamler.find(({posisjon}) => erPaaKamel(pageX, pageY, posisjon));
    const krokodille = krokodiller.find(({posisjon}) => erPaaKrokodille(pageX, pageY, posisjon));
    const sebra = sebraer.find(({posisjon}) => erPaaSebra(pageX, pageY, posisjon));
    const rudolf = reinsdyr.find(({posisjon}) => erPaaRudolf(pageX, pageY, posisjon));
    const dekket = (gorilla || love || elefant || ape || juletre || sjiraff || flodhest || kamel || krokodille || sebra || rudolf) && erDekket(hendelse.target as Element | null);

    const gorillaTreff = !dekket ? gorilla : undefined;
    if (gorillaTreff && gorillaTreff.bilde !== sistePaa) {
        hopp(gorillaTreff.bilde);
        kastJulegave(gorillaTreff.gave);
    }
    sistePaa = gorillaTreff?.bilde;

    const loveTreff = !dekket ? love : undefined;
    if (loveTreff && loveTreff !== sisteLove) broel(loveTreff.munn);
    sisteLove = loveTreff;

    const elefantTreff = Boolean(elefant && !dekket);
    if (elefantTreff && !paaElefant) {
        if (elefant) loftSnabel(elefant.snabel);
    }
    paaElefant = elefantTreff;

    const apeTreff = !dekket ? ape?.gave : undefined;
    if (apeTreff && apeTreff !== sisteApe) kastApensJulegave(apeTreff);
    sisteApe = apeTreff;

    const sjiraffTreff = !dekket ? sjiraff : undefined;
    if (sjiraffTreff && sjiraffTreff !== sisteSjiraff) bukk(sjiraffTreff.hals);
    sisteSjiraff = sjiraffTreff;

    const flodhestTreff = !dekket ? flodhest : undefined;
    if (flodhestTreff && flodhestTreff !== sisteFlodhest) {
        gjesp(flodhestTreff.munn, flodhestTreff.kjeve);
    }
    sisteFlodhest = flodhestTreff;

    const kamelTreff = !dekket ? kamel : undefined;
    if (kamelTreff && kamelTreff !== sisteKamel) {
        spytt(kamelTreff.hode, kamelTreff.spytt);
    }
    sisteKamel = kamelTreff;

    const krokodilleTreff = !dekket ? krokodille : undefined;
    if (krokodilleTreff && krokodilleTreff !== sisteKrokodille) {
        snapp(krokodilleTreff.kjeve);
    }
    sisteKrokodille = krokodilleTreff;

    const sebraTreff = !dekket ? sebra : undefined;
    if (sebraTreff && sebraTreff !== sisteSebra) {
        kastMedHodet(sebraTreff.hode);
    }
    sisteSebra = sebraTreff;

    const rudolfTreff = !dekket ? rudolf : undefined;
    if (sisteRudolf && sisteRudolf !== rudolfTreff) sisteRudolf.nese.style.opacity = '0';
    if (rudolfTreff && rudolfTreff !== sisteRudolf) {
        rudolfTreff.nese.style.opacity = '1';
        baesj(rudolfTreff.kuler, rudolfTreff.hale);
    }
    sisteRudolf = rudolfTreff;

    const juletreTreff = !dekket ? juletre : undefined;
    if (juletreTreff && juletreTreff !== sisteJuletre) {
        fellJulekuler(juletreTreff.julekuler);
        blinkStjerne(juletreTreff.stjerne);
    }
    sisteJuletre = juletreTreff;
});

let rickrollDialog: HTMLDialogElement | undefined;

function visRickroll() {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', 'Rickroll');
    dialog.style.cssText = 'width:800px;max-width:calc(100vw - 2rem);max-height:calc(100dvh - 2rem);box-sizing:border-box;padding:1rem;border:0;border-radius:8px;background:#111;color:white';
    const lukk = document.createElement('button');
    lukk.type = 'button';
    lukk.textContent = 'Lukk video';
    lukk.autofocus = true;
    lukk.style.cssText = 'display:block;margin:0 0 1rem auto;padding:.5rem 1rem;cursor:pointer';
    lukk.addEventListener('click', () => dialog.close());
    const video = document.createElement('iframe');
    video.title = 'Rick Astley - Never Gonna Give You Up';
    video.src = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0';
    video.allow = 'autoplay; encrypted-media; fullscreen';
    video.allowFullscreen = true;
    video.referrerPolicy = 'strict-origin-when-cross-origin';
    video.style.cssText = 'display:block;width:100%;aspect-ratio:16/9;border:0';
    dialog.append(lukk, video);
    dialog.addEventListener('close', () => {
        dialog.remove();
        rickrollDialog = undefined;
    });
    document.body.append(dialog);
    rickrollDialog = dialog;
    dialog.showModal();
}

document.addEventListener('click', hendelse => {
    if (!lag.isConnected || rickrollDialog?.open ||
        erDekket(hendelse.target instanceof Element ? hendelse.target : null)) return;
    const gaver = [...gorillaer, ...aper, ...juletraer];
    const treff = gaver.some(({gave}) => {
        if (getComputedStyle(gave).opacity === '0') return false;
        const boks = gave.getBoundingClientRect();
        return hendelse.clientX >= boks.left && hendelse.clientX <= boks.right
            && hendelse.clientY >= boks.top && hendelse.clientY <= boks.bottom;
    });
    if (treff) {
        visRickroll();
        return;
    }
    if (document.body.classList.contains(STOPP_BAKGRUNNSANIMASJONER)) return;
    const love = lover.find(({posisjon}) => erPaaLovePosisjon(hendelse.pageX, hendelse.pageY, posisjon));
    if (!love) return;
    broel(love.munn);
    broellyd ??= new Audio('/audio/lovebroel.wav');
    broellyd.currentTime = 0;
    void broellyd.play().catch((feil: unknown) => {
        if (!(feil instanceof DOMException && feil.name === 'AbortError')) {
            console.warn('Kunne ikke spille av løvebrølet', feil);
        }
    });
});
