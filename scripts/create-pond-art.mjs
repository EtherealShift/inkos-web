import { mkdirSync, writeFileSync } from 'node:fs'

// Original vector artwork. Separate transparent plates share a 1000 × 800 artboard.
const defs = `<defs>
<radialGradient id="leaf"><stop stop-color="#506758" stop-opacity=".86"/><stop offset=".65" stop-color="#415c4c" stop-opacity=".89"/><stop offset="1" stop-color="#243b34" stop-opacity=".95"/></radialGradient>
<linearGradient id="petal" x1="0" y1="1" x2=".7" y2="0"><stop stop-color="#dad7c5"/><stop offset=".55" stop-color="#f3efe4"/><stop offset="1" stop-color="#bc857c"/></linearGradient>
<filter id="bleed" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence baseFrequency=".026" numOctaves="3" seed="14"/><feDisplacementMap in="SourceGraphic" scale="5" result="edge"/><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="3" seed="8" result="grain"/><feColorMatrix in="grain" type="saturate" values="0"/><feComposite in2="edge" operator="in"/><feBlend in2="edge" mode="soft-light"/></filter>
<linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="white"/><stop offset=".53" stop-color="white"/><stop offset=".7" stop-color="black"/></linearGradient><mask id="distance-wash"><rect width="1000" height="800" fill="url(#wash)"/></mask>
</defs>`
function leaf(x,y,s,r=0,opacity=1) {
  let veins = ''
  for(let i=0;i<20;i++) { const a=i*Math.PI/10; veins += `<path d="M 5 7 Q ${Math.cos(a)*65} ${Math.sin(a)*40} ${Math.cos(a)*135} ${Math.sin(a)*83}"/>` }
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" opacity="${opacity}"><path d="M 0 10 C -6 115 28 185 17 290" fill="none" stroke="#4b6050" stroke-width="2.3"/><path d="M 5 7 L 51 -82 C 14 -115 -25 -86 -51 -88 C -81 -96 -111 -59 -135 -40 C -165 -15 -140 16 -137 35 C -138 66 -92 66 -70 84 C -48 108 -17 85 10 95 C 45 107 65 76 96 71 C 126 75 128 40 147 23 C 172 -8 134 -42 117 -55 C 102 -79 69 -80 51 -82 Z" fill="url(#leaf)" filter="url(#bleed)"/><g fill="none" stroke="#c2c7aa" stroke-width=".65" opacity=".25">${veins}</g><path d="M 5 7 L 51 -82" fill="none" stroke="#233b32" stroke-width="2"/></g>`
}
function lotus(x,y,s,r=0) {
  let petals=''
  for(const [angle,size] of [[-65,.83],[65,.8],[-42,1.05],[42,1],[-22,1.1],[22,1.08],[0,1.25],[-72,.63],[72,.63],[-32,.72],[32,.72],[0,.8]]) {
    petals += `<g transform="rotate(${angle}) scale(${size})"><path d="M 0 9 C -36 -9 -34 -57 0 -104 C 32 -65 39 -12 0 9 Z" fill="url(#petal)" stroke="#8f7f6d" stroke-width=".8"/><path d="M 0 5 Q -7 -50 0 -96 M -4 -3 Q -19 -45 -5 -77 M 4 -3 Q 18 -43 7 -76" fill="none" stroke="#ae8d80" stroke-width=".55" opacity=".55"/></g>`
  }
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M 0 0 C -20 150 28 223 -5 350" fill="none" stroke="#506348" stroke-width="3"/>${petals}<path d="M -13 9 Q 0 22 13 9" fill="none" stroke="#77814e" stroke-width="5"/></g>`
}
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="800" viewBox="0 0 1000 800">${defs}${body}</svg>`
mkdirSync('public/art', {recursive:true})
writeFileSync('public/art/lotus-back.svg',svg(`${leaf(660,430,1.15,-15,.48)}${leaf(825,535,.75,14,.45)}${lotus(740,320,.6,9)}<g fill="none" stroke="#607561" opacity=".45"><path d="M 270 725 Q 335 492 320 396 M 286 737 Q 269 577 246 533" stroke-width="2"/><path d="M 319 402 Q 288 363 320 356 Q 341 375 319 402" fill="#7d8b6b"/></g>`))
writeFileSync('public/art/lotus-front.svg',svg(`${leaf(360,552,1.18,-14,.96)}${lotus(520,292,.96,-8)}${leaf(690,665,1.48,12,.94)}${lotus(788,562,.62,17)}${leaf(165,720,.66,-22,.66)}<g fill="none" stroke="#58664e" stroke-width="2"><path d="M 490 796 Q 455 646 468 496"/><path d="M 468 501 Q 444 465 469 446 Q 493 470 468 501" fill="#90916d"/></g>`))
writeFileSync('public/art/pond-distance.svg',svg(`<g fill="#798e83" opacity=".13" filter="url(#bleed)" mask="url(#distance-wash)"><path d="M 0 405 Q 68 384 143 323 Q 205 265 236 310 Q 275 336 308 316 Q 385 236 426 264 Q 490 294 540 235 Q 586 174 618 194 Q 696 277 741 280 Q 811 242 859 287 Q 926 351 1000 334 L 1000 510 L 0 510 Z"/><path d="M 0 464 Q 186 387 280 413 Q 400 333 503 390 Q 581 408 669 329 Q 780 296 1000 441 L 1000 550 L 0 550 Z"/></g><g fill="none" stroke="#6c8375" opacity=".18"><path d="M 55 596 Q 255 568 451 593 M 505 651 Q 736 622 933 645 M 18 706 Q 190 688 378 710"/><ellipse cx="530" cy="685" rx="181" ry="15"/><ellipse cx="798" cy="728" rx="109" ry="9"/></g>`))
writeFileSync('public/favicon.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="3" y="3" width="58" height="58" rx="4" fill="#a44735"/><rect x="7" y="7" width="50" height="50" rx="2" fill="none" stroke="#f4f0e7"/><text x="32" y="44" text-anchor="middle" font-family="serif" font-size="38" fill="#f4f0e7">砚</text></svg>`)


