export const STOPP_BAKGRUNNSANIMASJONER = 'stopp-bakgrunnsanimasjoner';

const animasjonerErAv = () => document.body.classList.contains(STOPP_BAKGRUNNSANIMASJONER)
    || matchMedia('(prefers-reduced-motion: reduce)').matches;

const LOVE_BROEL_VARIGHET = 2050;
const GJESP_VARIGHET = 2000;
const SPYTT_VARIGHET = 1800;
const SNAPP_VARIGHET = 1500;
const SEBRA_VARIGHET = 1400;

export function broel(munn: SVGUseElement) {
    if (animasjonerErAv()) return;
    for (const animasjon of munn.getAnimations()) animasjon.cancel();
    munn.animate([
        {transform: 'scaleY(.12)', opacity: 0, offset: 0, easing: 'ease-out'},
        {transform: 'scaleY(1)', opacity: 1, offset: .18},
        {transform: 'scaleY(.8)', opacity: 1, offset: .43},
        {transform: 'scaleY(1)', opacity: 1, offset: .58},
        {transform: 'scaleY(.85)', opacity: 1, offset: .83, easing: 'ease-in'},
        {transform: 'scaleY(.12)', opacity: 0, offset: 1}
    ], {duration: LOVE_BROEL_VARIGHET});
}

export function bukk(hals: SVGUseElement) {
    if (animasjonerErAv()) return;
    for (const animasjon of hals.getAnimations()) animasjon.cancel();
    const boy = (grader: number) => `translate(30px, 10px) rotate(${grader}deg) translate(-30px, -10px)`;
    hals.animate([
        {transform: boy(0), offset: 0},
        {transform: boy(70), offset: .35},
        {transform: boy(70), offset: .65},
        {transform: boy(0), offset: 1}
    ], {duration: 2200, easing: 'ease-in-out'});
}

export function gjesp(munn: SVGUseElement, kjeve: SVGUseElement) {
    if (animasjonerErAv()) return;
    for (const animasjon of [...munn.getAnimations(), ...kjeve.getAnimations()]) animasjon.cancel();
    const apning = (grader: number) => `translate(45px, 38px) rotate(${grader}deg) translate(-45px, -38px)`;
    const tidsfordeling = {duration: GJESP_VARIGHET, easing: 'ease-in-out'};
    kjeve.animate([
        {transform: apning(0), offset: 0},
        {transform: apning(38), offset: .3},
        {transform: apning(38), offset: .7},
        {transform: apning(0), offset: 1}
    ], tidsfordeling);
    munn.animate([
        {opacity: 0, offset: 0},
        {opacity: 1, offset: .1},
        {opacity: 1, offset: .9},
        {opacity: 0, offset: 1}
    ], tidsfordeling);
}

export function spytt(hode: SVGUseElement, spytt: SVGCircleElement) {
    if (animasjonerErAv()) return;
    for (const animasjon of [...hode.getAnimations(), ...spytt.getAnimations()]) animasjon.cancel();
    const vipp = (grader: number) => `translate(45px, 15px) rotate(${grader}deg) translate(-45px, -15px)`;
    hode.animate([
        {transform: vipp(0), offset: 0, easing: 'ease-out'},
        {transform: vipp(-22), offset: .3, easing: 'ease-in'},
        {transform: vipp(12), offset: .4, easing: 'ease-out'},
        {transform: vipp(12), offset: .55, easing: 'ease-in-out'},
        {transform: vipp(0), offset: 1}
    ], {duration: SPYTT_VARIGHET});
    spytt.animate([
        {transform: 'translate(0, 0) scale(.6)', opacity: 0, offset: 0},
        {transform: 'translate(0, 0) scale(.6)', opacity: 0, offset: .4},
        {transform: 'translate(0, 0) scale(1)', opacity: 1, offset: .41},
        {transform: 'translate(70px, -12px) scale(1.3)', opacity: 1, offset: .6, easing: 'ease-in'},
        {transform: 'translate(130px, 55px) scale(1)', opacity: 0, offset: .85},
        {transform: 'translate(130px, 55px) scale(1)', opacity: 0, offset: 1}
    ], {duration: SPYTT_VARIGHET, easing: 'linear'});
}

export function snapp(kjeve: SVGUseElement) {
    if (animasjonerErAv()) return;
    for (const animasjon of kjeve.getAnimations()) animasjon.cancel();
    const hengsel = (grader: number) => `translate(58px, 8px) rotate(${grader}deg) translate(-58px, -8px)`;
    kjeve.animate([
        {transform: hengsel(0), offset: 0, easing: 'ease-out'},
        {transform: hengsel(-34), offset: .25},
        {transform: hengsel(-34), offset: .42, easing: 'ease-in'},
        {transform: hengsel(2), offset: .47, easing: 'ease-out'},
        {transform: hengsel(0), offset: .52},
        {transform: hengsel(0), offset: 1}
    ], {duration: SNAPP_VARIGHET});
}

export function kastMedHodet(hode: SVGUseElement) {
    if (animasjonerErAv()) return;
    for (const animasjon of hode.getAnimations()) animasjon.cancel();
    const vipp = (grader: number) => `translate(20px, 15px) rotate(${grader}deg) translate(-20px, -15px)`;
    hode.animate([0, -26, 4, -22, 2, -14, 0].map((grader, i, alle) => ({
        transform: vipp(grader),
        offset: i / (alle.length - 1),
        easing: 'ease-in-out'
    })), {duration: SEBRA_VARIGHET});
}

export function blinkStjerne(stjerne: SVGUseElement) {
    if (animasjonerErAv() || stjerne.getAnimations().length > 0) return;
    stjerne.animate([{opacity: 0}, {opacity: 1}, {opacity: 0}], {
        duration: 900,
        iterations: 3,
        easing: 'ease-in-out'
    });
}

export function fellJulekuler(julekuler: SVGUseElement[]) {
    if (animasjonerErAv()) return;
    julekuler.forEach((julekule, i) => {
        if (julekule.getAnimations().length > 0) return;
        const {y, height} = julekule.getBBox();
        const fall = -y - height / 2;
        julekule.animate([
            {transform: 'translate(0, 0) rotate(0deg)', opacity: 1, offset: 0, easing: 'ease-in'},
            {transform: `translate(${(i - 1) * 6}px, ${fall}px) rotate(${180 + i * 90}deg)`, opacity: 1, offset: .35, easing: 'ease-out'},
            {transform: `translate(${(i - 1) * 9}px, ${fall - 14}px) rotate(${240 + i * 90}deg)`, opacity: 1, offset: .45, easing: 'ease-in'},
            {transform: `translate(${(i - 1) * 11}px, ${fall}px) rotate(${300 + i * 90}deg)`, opacity: 1, offset: .55},
            {transform: `translate(${(i - 1) * 11}px, ${fall}px) rotate(${300 + i * 90}deg)`, opacity: 1, offset: .8},
            {transform: `translate(${(i - 1) * 11}px, ${fall}px) rotate(${300 + i * 90}deg)`, opacity: 0, offset: .81},
            {transform: 'translate(0, 0) rotate(0deg)', opacity: 0, offset: .9},
            {transform: 'translate(0, 0) rotate(0deg)', opacity: 1, offset: 1}
        ], {duration: 2600, delay: i * 120, fill: 'backwards'});
    });
}

export function baesj(kuler: SVGUseElement, hale: SVGUseElement) {
    if (animasjonerErAv() || kuler.getAnimations().length > 0) return;
    const varighet = 2200;
    hale.animate([
        {grader: 0, offset: 0},
        {grader: 40, offset: .1},
        {grader: 40, offset: .85},
        {grader: 0, offset: 1}
    ].map(({grader, offset}) => ({
        transform: `translate(-49px, 14px) rotate(${grader}deg) translate(49px, -14px)`,
        offset,
        easing: 'ease-in-out'
    })), {duration: varighet});
    kuler.animate([
        {transform: 'translate(0, 0)', opacity: 0, offset: 0},
        {transform: 'translate(0, 0)', opacity: 1, offset: .1, easing: 'ease-in'},
        {transform: 'translate(-12px, 62px)', opacity: 1, offset: .45, easing: 'ease-out'},
        {transform: 'translate(-15px, 54px)', opacity: 1, offset: .55, easing: 'ease-in'},
        {transform: 'translate(-18px, 62px)', opacity: 1, offset: .65},
        {transform: 'translate(-18px, 62px)', opacity: 1, offset: .85},
        {transform: 'translate(-18px, 62px)', opacity: 0, offset: 1}
    ], {duration: varighet});
}

export function vuggJulegave(gave: SVGUseElement) {
    if (animasjonerErAv()) return;
    gave.animate([
        {transform: 'translate(0, 0) rotate(0deg)'},
        {transform: 'translate(-5px, -4px) rotate(-12deg)'},
        {transform: 'translate(0, 0) rotate(0deg)'}
    ], {duration: 1600, iterations: Infinity, easing: 'ease-in-out'});
}

export function kastApensJulegave(gave: SVGUseElement) {
    if (animasjonerErAv()) return;
    for (const animasjon of gave.getAnimations()) animasjon.cancel();
    const kast = gave.animate([
        {transform: 'translate(0, 0) rotate(0deg)', opacity: 1, offset: 0},
        {transform: 'translate(65px, -95px) rotate(150deg)', opacity: 1, offset: .4},
        {transform: 'translate(160px, 30px) rotate(330deg)', opacity: 0, offset: .85},
        {transform: 'translate(0, 0) rotate(0deg)', opacity: 0, offset: .86},
        {transform: 'translate(0, 0) rotate(0deg)', opacity: 1, offset: 1}
    ], {duration: 1200, easing: 'linear'});
    kast.onfinish = () => {
        if (gave.isConnected) vuggJulegave(gave);
    };
}

export function loftSnabel(snabel: SVGUseElement) {
    if (animasjonerErAv()) return;
    for (const animasjon of snabel.getAnimations()) animasjon.cancel();
    snabel.animate([
        {transform: 'rotate(0deg)', offset: 0},
        {transform: 'rotate(-130deg)', offset: .3},
        {transform: 'rotate(-130deg)', offset: .65},
        {transform: 'rotate(0deg)', offset: 1}
    ], {duration: 1300, easing: 'ease-in-out'});
}

export function kastJulegave(gave: SVGUseElement) {
    if (animasjonerErAv()) return;
    for (const animasjon of gave.getAnimations()) animasjon.cancel();
    gave.animate([
        {transform: 'translate(0, 0) rotate(0deg)', opacity: 1, offset: 0, easing: 'ease-out'},
        {transform: 'translate(-10px, -100px) rotate(-20deg)', opacity: 1, offset: .25},
        {transform: 'translate(-90px, -210px) rotate(-160deg)', opacity: 1, offset: .5, easing: 'ease-in'},
        {transform: 'translate(-210px, 0) rotate(-340deg)', opacity: 1, offset: .9},
        {transform: 'translate(-230px, 35px) rotate(-380deg)', opacity: 0, offset: 1}
    ], {duration: 1200, easing: 'linear'});
}

export function hopp(bilde: HTMLElement) {
    if (animasjonerErAv()) return;
    bilde.animate([
        {transform: 'translateY(0) scale(1.08, .88)', offset: 0},
        {transform: 'translateY(-110px) scale(.94, 1.1) rotate(-6deg)', offset: .4, easing: 'ease-in'},
        {transform: 'translateY(0) scale(1.08, .88)', offset: .8},
        {transform: 'translateY(0) scale(1)', offset: 1}
    ], {duration: 800, easing: 'ease-out'});
}
