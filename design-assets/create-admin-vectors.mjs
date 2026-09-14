// Original code-drawn vector fashion figures. No external images or traced artwork.
import { writeFile, mkdir } from "node:fs/promises";
const directory = new URL("../public/admin-art/", import.meta.url);
await mkdir(directory, { recursive: true });
const women = [
  {name:"hero",skin:["#f9d1b0","#cb8768","#8b4c3d"],hair:["#f5e9ce","#b8a68c","#63576a"],jacket:["#efffa9","#d9f36c","#8da138"],lip:"#b94d4c",style:"long",ear:"#d9f36c",prop:"tablet"},
  {name:"approvals",skin:["#f8d7c0","#d79772","#9b5545"],hair:["#f8a264","#a6432a","#4e2530"],jacket:["#fff8e7","#e8dfc6","#928775"],lip:"#b14848",style:"bob",ear:"#2446eb",prop:"clipboard"},
  {name:"security",skin:["#d19a7b","#975d4f","#4c2b32"],hair:["#776d91","#242438","#10121d"],jacket:["#8298ff","#2446eb","#132771"],lip:"#6f2c45",style:"pony",ear:"#d9f36c",prop:"shield"},
  {name:"messages",skin:["#ffe1c7","#dca986","#a16a57"],hair:["#e6d3ff","#bba8f0","#655780"],jacket:["#ffac79","#e8452b","#983730"],lip:"#c34f65",style:"waves",ear:"#fff3ba",prop:"phone"},
  {name:"empty",skin:["#e9be9b","#b88062","#6d4239"],hair:["#8d8b68","#434c3e","#202c2e"],jacket:["#e2d4ff","#bba8f0","#756393"],lip:"#aa5860",style:"bob",ear:"#d9f36c",prop:"star"},
];
for (const c of women) {
  const backHair = c.style === "bob" ? 'M241 196Q222 98 312 72Q427 35 465 156L482 353Q445 391 407 357L259 381Q205 330 241 196Z' : c.style === "pony" ? 'M251 184Q210 100 278 88Q327 10 399 79Q497 68 474 186L426 330L267 355Z M433 87Q550 19 591 108Q532 115 540 244Q555 352 605 431Q501 399 487 280Q460 173 433 87Z' : c.style === "waves" ? 'M230 199Q207 99 290 73Q351 27 410 79Q496 105 458 204Q510 251 469 310Q487 371 434 400L253 382Q191 335 225 286Q192 252 230 199Z' : 'M239 174Q230 83 316 64Q423 30 465 129Q493 201 458 285Q451 339 515 436Q553 538 504 663L412 602Q319 646 213 578Q184 494 226 357Q194 252 239 174Z';
  const frontHair = c.style === "bob" ? 'M234 179Q221 77 331 62Q452 39 473 167L455 299L420 307L433 147Q394 140 367 110Q327 173 257 185L264 338L231 329Z' : c.style === "pony" ? 'M242 178Q223 94 322 69Q421 36 456 125L450 202L421 175L402 110Q325 165 259 159L257 244L237 219Z' : c.style === "waves" ? 'M235 185Q208 103 296 70Q393 26 448 103Q494 166 449 218Q448 149 404 124Q361 178 297 151Q274 192 250 201L257 275Q202 245 235 185Z' : 'M236 171Q227 77 321 57Q422 30 457 119Q483 176 447 225L423 165L410 111Q343 170 273 161Q263 238 228 296Q236 227 236 171Z';
  const prop = c.prop === "shield" ? '<path d="M446 539L511 520L571 545L557 624Q538 668 495 687Q451 654 438 611Z" fill="#d9f36c" stroke="#24241f" stroke-width="6"/><path d="M474 589L494 612L535 565" fill="none" stroke="#2446eb" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>' : c.prop === "phone" ? '<g transform="rotate(-13 505 530)"><rect x="474" y="444" width="77" height="137" rx="15" fill="#24241f" stroke="#fff5d9" stroke-width="5"/><rect x="482" y="463" width="61" height="93" rx="7" fill="#bba8f0"/><path d="M497 500H531M497 513H525" stroke="#2446eb" stroke-width="5" stroke-linecap="round"/></g>' : c.prop === "star" ? '<path d="M498 485L516 530L564 526L539 567L568 605L519 604L500 649L479 605L431 610L458 568L432 531L480 531Z" fill="#d9f36c" stroke="#24241f" stroke-width="5"/>' : '<g transform="rotate(-13 493 580)"><rect x="423" y="476" width="147" height="217" rx="17" fill="#24241f" stroke="#f3f0e8" stroke-width="5"/><rect x="435" y="491" width="123" height="174" rx="8" fill="#bba8f0"/><rect x="475" y="483" width="44" height="7" rx="3" fill="#24241f"/><circle cx="462" cy="523" r="10" fill="#d9f36c"/><path d="M483 518H536M483 529H522M452 556H537M452 576H526M452 595H537" stroke="#54497b" stroke-width="6" stroke-linecap="round"/><path d="M470 628L485 641L519 612" stroke="#2446eb" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="900" viewBox="0 0 720 900" fill="none">
  <title>Original adult fashion figure — ${c.name}</title>
  <defs>
    <linearGradient id="skin" x1="276" y1="154" x2="421" y2="290" gradientUnits="userSpaceOnUse"><stop stop-color="${c.skin[0]}"/><stop offset=".55" stop-color="${c.skin[1]}"/><stop offset="1" stop-color="${c.skin[2]}"/></linearGradient>
    <linearGradient id="hair" x1="247" y1="109" x2="475" y2="456" gradientUnits="userSpaceOnUse"><stop stop-color="${c.hair[0]}"/><stop offset=".4" stop-color="${c.hair[1]}"/><stop offset="1" stop-color="${c.hair[2]}"/></linearGradient>
    <linearGradient id="coat" x1="217" y1="313" x2="511" y2="603" gradientUnits="userSpaceOnUse"><stop stop-color="${c.jacket[0]}"/><stop offset=".42" stop-color="${c.jacket[1]}"/><stop offset="1" stop-color="${c.jacket[2]}"/></linearGradient>
    <linearGradient id="black" x1="271" y1="400" x2="397" y2="811" gradientUnits="userSpaceOnUse"><stop stop-color="#45475a"/><stop offset=".35" stop-color="#191d2d"/><stop offset=".75" stop-color="#353448"/><stop offset="1" stop-color="#131726"/></linearGradient>
    <linearGradient id="metal"><stop stop-color="#fff9cf"/><stop offset=".35" stop-color="#cab171"/><stop offset=".6" stop-color="#fffbed"/><stop offset="1" stop-color="#a38a59"/></linearGradient>
  </defs>
  <ellipse cx="375" cy="872" rx="177" ry="22" fill="#181726" opacity=".17"/>
  <path d="${backHair}" fill="url(#hair)" stroke="${c.hair[2]}" stroke-width="3"/>
  <path d="M297 260L291 315L257 337Q303 407 370 388L418 325L382 305L379 250Z" fill="url(#skin)" stroke="${c.skin[2]}" stroke-width="2"/>
  <path d="M298 270Q344 305 380 267L382 305Q341 327 294 303Z" fill="${c.skin[2]}" opacity=".24"/>
  <path d="M251 355Q226 428 271 507L255 579Q232 627 242 697L221 888L335 891L358 692L375 890L485 890L448 654L420 568L403 503Q441 421 412 352L365 384L310 381Z" fill="url(#black)" stroke="#171928" stroke-width="4"/>
  <path d="M280 447Q329 471 389 445M275 491Q323 508 401 489M356 667L342 548M259 590Q333 610 424 588" stroke="#75809a" stroke-width="3" opacity=".55"/>
  <path d="M264 582Q334 599 424 580L429 604Q335 623 258 607Z" fill="#171928" stroke="#94918c" stroke-width="2"/><rect x="328" y="593" width="35" height="22" rx="4" fill="url(#metal)"/><rect x="337" y="598" width="17" height="12" rx="2" fill="#24241f"/>
  <path d="M285 310L238 317Q196 327 178 371L136 518Q130 558 157 574L225 627L258 591L192 538L241 428L254 502L297 485L311 364Z" fill="url(#coat)" stroke="${c.jacket[2]}" stroke-width="3"/>
  <path d="M389 311L431 321Q472 335 483 375L520 499L537 556L492 578L452 514L417 423L431 503L391 488L370 365Z" fill="url(#coat)" stroke="${c.jacket[2]}" stroke-width="3"/>
  <path d="M282 311L249 342L271 369L255 386L297 477L310 366Z" fill="${c.jacket[0]}" stroke="${c.jacket[2]}" stroke-width="2"/>
  <path d="M390 314L426 347L400 371L419 390L391 482L371 367Z" fill="${c.jacket[0]}" stroke="${c.jacket[2]}" stroke-width="2"/>
  <path d="M214 386L178 521L211 555M443 379L482 511M162 555L193 541M497 548L522 537" stroke="${c.jacket[2]}" stroke-width="3" opacity=".55"/>
  <path d="M250 590L273 605Q290 611 295 627Q292 639 282 632L266 625Q291 649 279 654L252 638Q269 656 258 660L230 637L219 623Z" fill="url(#skin)" stroke="${c.skin[2]}" stroke-width="2"/>
  ${prop}
  <path d="M504 551Q485 551 477 568L462 595Q456 609 466 609L483 591L480 620Q481 634 490 625L504 590Q522 586 524 570Z" fill="url(#skin)" stroke="${c.skin[2]}" stroke-width="2"/>
  <path d="M268 156Q279 101 349 106Q414 105 431 163L421 232Q406 278 367 296Q332 304 302 277Q272 252 266 206Z" fill="url(#skin)" stroke="${c.skin[2]}" stroke-width="2"/>
  <path d="M270 207Q248 188 251 219Q256 245 276 242M425 202Q444 185 441 213Q437 237 420 238" fill="url(#skin)" stroke="${c.skin[2]}" stroke-width="3"/>
  <path d="M296 205Q313 190 334 202Q316 219 296 205Z" fill="#fff8e9"/><path d="M367 199Q389 182 408 198Q390 213 367 199Z" fill="#fff8e9"/>
  <ellipse cx="317" cy="202" rx="7" ry="9" fill="#444239"/><ellipse cx="388" cy="196" rx="7" ry="9" fill="#444239"/><ellipse cx="318" cy="202" rx="3.5" ry="7" fill="#191a21"/><ellipse cx="389" cy="196" rx="3.5" ry="7" fill="#191a21"/><circle cx="315" cy="199" r="2" fill="white"/><circle cx="386" cy="193" r="2" fill="white"/>
  <path d="M292 201Q311 186 334 200M367 196Q389 180 411 195L416 188" stroke="#352732" stroke-width="5" stroke-linecap="round"/><path d="M294 183Q315 173 334 183M369 177Q388 164 408 177" stroke="${c.hair[2]}" stroke-width="6" stroke-linecap="round"/>
  <path d="M353 198L346 230Q352 237 360 231" stroke="${c.skin[2]}" stroke-width="3" stroke-linecap="round" opacity=".7"/>
  <path d="M336 253Q347 244 355 248Q361 244 374 250Q357 267 336 253Z" fill="${c.lip}"/><path d="M338 253Q356 256 371 250" stroke="#6e3440" stroke-width="2"/><path d="M350 262L360 261" stroke="#ffe1c9" stroke-width="2" stroke-linecap="round" opacity=".7"/>
  <path d="M287 220Q302 231 323 222M380 218Q397 225 410 214" stroke="${c.lip}" stroke-width="10" stroke-linecap="round" opacity=".14"/>
  <path d="${frontHair}" fill="url(#hair)" stroke="${c.hair[2]}" stroke-width="2"/>
  <path d="M254 146Q277 83 340 85M270 153Q326 142 383 93M419 106Q440 133 440 164" stroke="${c.hair[0]}" stroke-width="5" stroke-linecap="round" opacity=".6"/>
  <path d="M268 236L264 273L280 282L289 264L278 237M423 233L420 264L433 273L443 255L434 231" fill="url(#metal)" stroke="#ab9362" stroke-width="2"/>
  <circle cx="275" cy="252" r="5" fill="${c.ear}"/><circle cx="430" cy="248" r="5" fill="${c.ear}"/>
  <path d="M296 323Q335 350 382 319" stroke="url(#metal)" stroke-width="5"/><path d="M336 339L347 362L357 339" fill="url(#metal)"/>
  <path d="M273 639L253 854M401 644L450 849" stroke="#8d96b0" stroke-width="4" opacity=".3"/>
  </svg>`;
  await writeFile(new URL(`admin-${c.name}.svg`, directory), svg);
  console.log(`Created original vector: admin-${c.name}.svg (${Buffer.byteLength(svg)} bytes)`);
}
