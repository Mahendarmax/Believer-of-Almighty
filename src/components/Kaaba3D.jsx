import React, { useEffect, useRef, useState, memo } from 'react'
import './Kaaba3D.css'

/* ------------------------------------------------------------------
   A 3D scene of the Kaaba and the courtyard around it, built entirely
   from CSS 3D planes — no photographs and no 3D library. The whole
   place turns slowly and can be dragged to look around it.
   ------------------------------------------------------------------ */

// Face normals as an angle around the vertical axis (0 = the door wall).
const SIDES = [
  { key: 'front', angle: 0 },
  { key: 'right', angle: 90 },
  { key: 'back', angle: 180 },
  { key: 'left', angle: 270 },
]

// Verses embroidered on the real band (hizam) speak of the House itself.
// Text is the Uthmani script exactly as served by api.quran.com.
const VERSE_3_96 = 'إِنَّ أَوَّلَ بَيْتٍ وُضِعَ لِلنَّاسِ لَلَّذِى بِبَكَّةَ مُبَارَكًا وَهُدًى لِّلْعَـٰلَمِينَ'
const VERSE_2_127 = 'وَإِذْ يَرْفَعُ إِبْرَٰهِـۧمُ ٱلْقَوَاعِدَ مِنَ ٱلْبَيْتِ وَإِسْمَـٰعِيلُ رَبَّنَا تَقَبَّلْ مِنَّآ ۖ إِنَّكَ أَنتَ ٱلسَّمِيعُ ٱلْعَلِيمُ'
const BAND = {
  front: { text: VERSE_3_96, w: 387 },
  back: { text: VERSE_3_96, w: 387 },
  right: { text: VERSE_2_127, w: 333 },
  left: { text: VERSE_2_127, w: 333 },
}

const AUTO_SPEED = 7      // degrees per second while idle
const RESUME_AFTER = 2500 // ms of rest after the last touch before it turns again
const TILT_MIN = -26
const TILT_MAX = -3

// ---- Drawn textures (inline SVG, so nothing is downloaded) ----
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`

// The mosque around the courtyard is built in layers so it has real depth:
// an open two-storey arcade at the front, the lamp-lit gallery seen through
// its arches, and a set-back upper storey behind the roof terrace.
const ARCADE = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 140 144'>
<defs>
<linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fbf8ef'/><stop offset='1' stop-color='#ddd5c1'/></linearGradient>
<linearGradient id='c' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#8d949a'/><stop offset='.45' stop-color='#f1f3f2'/><stop offset='1' stop-color='#7b8288'/></linearGradient>
</defs>
<path fill-rule='evenodd' fill='url(#s)' d='M0 0H140V144H0zM11 72V30A24 24 0 0 1 59 30V72zM81 72V30A24 24 0 0 1 129 30V72zM11 144V102A24 24 0 0 1 59 102V144zM81 144V102A24 24 0 0 1 129 102V144z'/>
<path d='M0 2.500h140M0 73h140' stroke='#b9ae94' stroke-width='5'/>
<path d='M0 5.500h140M0 76h140' stroke='#fffdf6' stroke-width='1.200'/>
<path d='M0 .8h140' stroke='#d9b84a' stroke-width='1.200'/>
<g fill='none' stroke='#c9a53c' stroke-width='1'><circle cx='70' cy='16' r='4.500'/><circle cx='0' cy='16' r='4.500'/><circle cx='140' cy='16' r='4.500'/><circle cx='70' cy='88' r='4.500'/><circle cx='0' cy='88' r='4.500'/><circle cx='140' cy='88' r='4.500'/></g>
<path d='M11 30A24 24 0 0 1 59 30' fill='none' stroke='#fbf8f0' stroke-width='6'/><path d='M11 30A24 24 0 0 1 59 30' fill='none' stroke='#8e969b' stroke-width='6' stroke-dasharray='4.2 4.2'/><path d='M14 30A21 21 0 0 1 56 30' fill='none' stroke='#c9a53c' stroke-width='.9'/><rect x='7' y='30' width='5' height='42' fill='url(#c)'/><rect x='58' y='30' width='5' height='42' fill='url(#c)'/><rect x='6' y='27' width='7' height='4' fill='#d9b84a'/><rect x='57' y='27' width='7' height='4' fill='#d9b84a'/><rect x='6' y='67' width='7' height='5' fill='#9aa0a0'/><rect x='57' y='67' width='7' height='5' fill='#9aa0a0'/><path d='M35 6v13' stroke='#8f6a12' stroke-width='.8'/><circle cx='35' cy='22' r='8' fill='#ffe9a8' opacity='.28'/><circle cx='35' cy='22' r='2.6' fill='#fff6d6'/><path d='M81 30A24 24 0 0 1 129 30' fill='none' stroke='#fbf8f0' stroke-width='6'/><path d='M81 30A24 24 0 0 1 129 30' fill='none' stroke='#8e969b' stroke-width='6' stroke-dasharray='4.2 4.2'/><path d='M84 30A21 21 0 0 1 126 30' fill='none' stroke='#c9a53c' stroke-width='.9'/><rect x='77' y='30' width='5' height='42' fill='url(#c)'/><rect x='128' y='30' width='5' height='42' fill='url(#c)'/><rect x='76' y='27' width='7' height='4' fill='#d9b84a'/><rect x='127' y='27' width='7' height='4' fill='#d9b84a'/><rect x='76' y='67' width='7' height='5' fill='#9aa0a0'/><rect x='127' y='67' width='7' height='5' fill='#9aa0a0'/><path d='M105 6v13' stroke='#8f6a12' stroke-width='.8'/><circle cx='105' cy='22' r='8' fill='#ffe9a8' opacity='.28'/><circle cx='105' cy='22' r='2.6' fill='#fff6d6'/><path d='M11 102A24 24 0 0 1 59 102' fill='none' stroke='#fbf8f0' stroke-width='6'/><path d='M11 102A24 24 0 0 1 59 102' fill='none' stroke='#8e969b' stroke-width='6' stroke-dasharray='4.2 4.2'/><path d='M14 102A21 21 0 0 1 56 102' fill='none' stroke='#c9a53c' stroke-width='.9'/><rect x='7' y='102' width='5' height='42' fill='url(#c)'/><rect x='58' y='102' width='5' height='42' fill='url(#c)'/><rect x='6' y='99' width='7' height='4' fill='#d9b84a'/><rect x='57' y='99' width='7' height='4' fill='#d9b84a'/><rect x='6' y='139' width='7' height='5' fill='#9aa0a0'/><rect x='57' y='139' width='7' height='5' fill='#9aa0a0'/><path d='M35 78v13' stroke='#8f6a12' stroke-width='.8'/><circle cx='35' cy='94' r='8' fill='#ffe9a8' opacity='.28'/><circle cx='35' cy='94' r='2.6' fill='#fff6d6'/><path d='M81 102A24 24 0 0 1 129 102' fill='none' stroke='#fbf8f0' stroke-width='6'/><path d='M81 102A24 24 0 0 1 129 102' fill='none' stroke='#8e969b' stroke-width='6' stroke-dasharray='4.2 4.2'/><path d='M84 102A21 21 0 0 1 126 102' fill='none' stroke='#c9a53c' stroke-width='.9'/><rect x='77' y='102' width='5' height='42' fill='url(#c)'/><rect x='128' y='102' width='5' height='42' fill='url(#c)'/><rect x='76' y='99' width='7' height='4' fill='#d9b84a'/><rect x='127' y='99' width='7' height='4' fill='#d9b84a'/><rect x='76' y='139' width='7' height='5' fill='#9aa0a0'/><rect x='127' y='139' width='7' height='5' fill='#9aa0a0'/><path d='M105 78v13' stroke='#8f6a12' stroke-width='.8'/><circle cx='105' cy='94' r='8' fill='#ffe9a8' opacity='.28'/><circle cx='105' cy='94' r='2.6' fill='#fff6d6'/>
<g><rect x='11' y='59' width='48' height='13' fill='#f1ecdf'/><rect x='81' y='59' width='48' height='13' fill='#f1ecdf'/>
<path d='M11 65.500h48M81 65.500h48' stroke='#b3a88e' stroke-width='9' stroke-dasharray='1.400 3'/>
<path d='M11 59h48M81 59h48' stroke='#c9a53c' stroke-width='1.300'/></g>
</svg>`)

const ARCADE_IN = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 154 144'>
<defs>
<linearGradient id='i' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#6a4a1a'/><stop offset='.4' stop-color='#d9aa55'/><stop offset='.8' stop-color='#f3d894'/><stop offset='1' stop-color='#a8823c'/></linearGradient>
<radialGradient id='l'><stop offset='0' stop-color='#fffbe6' stop-opacity='.95'/><stop offset='.25' stop-color='#ffe9a8' stop-opacity='.6'/><stop offset='1' stop-color='#ffe9a8' stop-opacity='0'/></radialGradient>
</defs>
<rect width='154' height='72' fill='url(#i)'/><rect y='72' width='154' height='72' fill='url(#i)'/>
<rect x='3' y='22' width='5' height='50' fill='#f3ead2' opacity='.8'/><path d='M8 26a14.500 14.500 0 0 1 29 0' fill='none' stroke='#f7efd9' stroke-width='3' opacity='.75'/><rect x='37' y='22' width='5' height='50' fill='#f3ead2' opacity='.8'/><path d='M42 26a14.500 14.500 0 0 1 29 0' fill='none' stroke='#f7efd9' stroke-width='3' opacity='.75'/><rect x='71' y='22' width='5' height='50' fill='#f3ead2' opacity='.8'/><path d='M76 26a14.500 14.500 0 0 1 29 0' fill='none' stroke='#f7efd9' stroke-width='3' opacity='.75'/><rect x='105' y='22' width='5' height='50' fill='#f3ead2' opacity='.8'/><path d='M110 26a14.500 14.500 0 0 1 29 0' fill='none' stroke='#f7efd9' stroke-width='3' opacity='.75'/><rect x='139' y='22' width='5' height='50' fill='#f3ead2' opacity='.8'/><path d='M144 26a14.500 14.500 0 0 1 29 0' fill='none' stroke='#f7efd9' stroke-width='3' opacity='.75'/><rect x='3' y='94' width='5' height='50' fill='#f3ead2' opacity='.8'/><path d='M8 98a14.500 14.500 0 0 1 29 0' fill='none' stroke='#f7efd9' stroke-width='3' opacity='.75'/><rect x='37' y='94' width='5' height='50' fill='#f3ead2' opacity='.8'/><path d='M42 98a14.500 14.500 0 0 1 29 0' fill='none' stroke='#f7efd9' stroke-width='3' opacity='.75'/><rect x='71' y='94' width='5' height='50' fill='#f3ead2' opacity='.8'/><path d='M76 98a14.500 14.500 0 0 1 29 0' fill='none' stroke='#f7efd9' stroke-width='3' opacity='.75'/><rect x='105' y='94' width='5' height='50' fill='#f3ead2' opacity='.8'/><path d='M110 98a14.500 14.500 0 0 1 29 0' fill='none' stroke='#f7efd9' stroke-width='3' opacity='.75'/><rect x='139' y='94' width='5' height='50' fill='#f3ead2' opacity='.8'/><path d='M144 98a14.500 14.500 0 0 1 29 0' fill='none' stroke='#f7efd9' stroke-width='3' opacity='.75'/><circle cx='22' cy='20' r='15' fill='url(#l)'/><circle cx='56' cy='20' r='15' fill='url(#l)'/><circle cx='90' cy='20' r='15' fill='url(#l)'/><circle cx='124' cy='20' r='15' fill='url(#l)'/><circle cx='22' cy='92' r='15' fill='url(#l)'/><circle cx='56' cy='92' r='15' fill='url(#l)'/><circle cx='90' cy='92' r='15' fill='url(#l)'/><circle cx='124' cy='92' r='15' fill='url(#l)'/>
<rect y='69' width='154' height='6' fill='#cfc6b0'/><rect width='154' height='3' fill='#5a4016'/>
</svg>`)

const ARCADE_UP = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 154 104'>
<defs>
<linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f6f2e6'/><stop offset='1' stop-color='#d5cdb8'/></linearGradient>
<linearGradient id='w' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#4a3513'/><stop offset='.6' stop-color='#c79a45'/><stop offset='1' stop-color='#f6d98e'/></linearGradient>
</defs>
<rect y='12' width='154' height='92' fill='url(#s)'/>
<path d='M1 12V4h6l3-4 3 4h6v8zM23 12V4h6l3-4 3 4h6v8zM45 12V4h6l3-4 3 4h6v8zM67 12V4h6l3-4 3 4h6v8zM89 12V4h6l3-4 3 4h6v8zM111 12V4h6l3-4 3 4h6v8zM133 12V4h6l3-4 3 4h6v8z' fill='#efe9da' stroke='#b9ae94' stroke-width='.8'/>
<path d='M0 14h154M0 100h154' stroke='#b9ae94' stroke-width='4'/><path d='M0 17h154' stroke='#fffdf6' stroke-width='1.200'/>
<path d='M0 24h154' stroke='#d9b84a' stroke-width='1.400' stroke-dasharray='2 5'/>
<path d='M9.25 96V52a10 10 0 0 1 20 0v44z' fill='url(#w)' stroke='#b3a88e' stroke-width='1.200'/><path d='M9.25 52a10 10 0 0 1 20 0' fill='none' stroke='#8e969b' stroke-width='3' stroke-dasharray='3 3'/><path d='M19.25 44v52M9.25 70h20' stroke='#7a5a1c' stroke-width='.9' opacity='.6'/><path d='M47.75 96V52a10 10 0 0 1 20 0v44z' fill='url(#w)' stroke='#b3a88e' stroke-width='1.200'/><path d='M47.75 52a10 10 0 0 1 20 0' fill='none' stroke='#8e969b' stroke-width='3' stroke-dasharray='3 3'/><path d='M57.75 44v52M47.75 70h20' stroke='#7a5a1c' stroke-width='.9' opacity='.6'/><path d='M86.25 96V52a10 10 0 0 1 20 0v44z' fill='url(#w)' stroke='#b3a88e' stroke-width='1.200'/><path d='M86.25 52a10 10 0 0 1 20 0' fill='none' stroke='#8e969b' stroke-width='3' stroke-dasharray='3 3'/><path d='M96.25 44v52M86.25 70h20' stroke='#7a5a1c' stroke-width='.9' opacity='.6'/><path d='M124.75 96V52a10 10 0 0 1 20 0v44z' fill='url(#w)' stroke='#b3a88e' stroke-width='1.200'/><path d='M124.75 52a10 10 0 0 1 20 0' fill='none' stroke='#8e969b' stroke-width='3' stroke-dasharray='3 3'/><path d='M134.75 44v52M124.75 70h20' stroke='#7a5a1c' stroke-width='.9' opacity='.6'/>
<path d='M38.500 30v68M77 30v68M115.500 30v68M0 30v68M154 30v68' stroke='#c2b9a2' stroke-width='3'/>
</svg>`)

const MINARET = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 68 800'>
<defs>
<linearGradient id='m' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#8f8771'/><stop offset='.26' stop-color='#fffdf5'/><stop offset='.58' stop-color='#ebe4d1'/><stop offset='1' stop-color='#746c59'/></linearGradient>
<linearGradient id='u' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#ffd27a' stop-opacity='.8'/><stop offset='1' stop-color='#ffd27a' stop-opacity='0'/></linearGradient>
<linearGradient id='g' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#8f6a12'/><stop offset='.38' stop-color='#fbeeb0'/><stop offset='1' stop-color='#8f6a12'/></linearGradient>
</defs>
<g stroke='#6f6753' stroke-width='.6' stroke-linejoin='round'>
<path d='M34 8v40' stroke='url(#g)' stroke-width='2.200'/>
<circle cx='34' cy='30' r='3' fill='url(#g)'/><circle cx='34' cy='39' r='4' fill='url(#g)'/>
<path d='M34 2a7 7 0 1 0 6.300 10A5.600 5.600 0 1 1 34 2z' fill='#f6dc7a' stroke='#8f6a12'/>
<path d='M25.500 80C21 64 29 52 34 44c5 8 13 20 8.500 36z' fill='url(#m)'/>
<rect x='24' y='79' width='20' height='4' fill='url(#g)'/>
<rect x='26' y='83' width='16' height='50' fill='url(#m)'/>
<path d='M27.500 130v-34a2 2 0 0 1 4 0v34zM32 130v-34a2 2 0 0 1 4 0v34zM36.500 130v-34a2 2 0 0 1 4 0v34z' fill='#c4f7df' stroke='#3f8f73'/>
<rect x='17' y='126' width='34' height='9' fill='#f6f1e4' stroke='#6f6753' stroke-width='.7'/><path d='M18 130.5h32' stroke='#8a826c' stroke-width='6' stroke-dasharray='1 2.400'/>
<rect x='15' y='135' width='38' height='3.500' fill='#e9e2cf'/>
<path d='M22 152l-7-14h38l-7 14z' fill='url(#m)'/>
<path d='M19 142h30M21 147h26' stroke='#8a826c' stroke-width='.7' fill='none'/>
<rect x='24.500' y='152' width='19' height='178' fill='url(#m)'/>
<rect x='24.500' y='152' width='19' height='70' fill='url(#u)' stroke='none'/>
<path d='M28 152V328' stroke='#8a826c' stroke-width='.7' opacity='.55'/><path d='M31 152V328' stroke='#8a826c' stroke-width='.7' opacity='.55'/><path d='M34 152V328' stroke='#8a826c' stroke-width='.7' opacity='.55'/><path d='M37 152V328' stroke='#8a826c' stroke-width='.7' opacity='.55'/><path d='M40 152V328' stroke='#8a826c' stroke-width='.7' opacity='.55'/>
<rect x='23.500' y='236' width='21' height='5' fill='url(#g)'/>
<path d='M31.500 216v-20a2.500 2.500 0 0 1 5 0v20zM31.500 300v-20a2.500 2.500 0 0 1 5 0v20z' fill='#5b4a22'/>
<rect x='11' y='321' width='46' height='11' fill='#f6f1e4' stroke='#6f6753' stroke-width='.7'/><path d='M12 326.5h44' stroke='#8a826c' stroke-width='8' stroke-dasharray='1 2.400'/>
<rect x='9' y='332' width='50' height='4' fill='#e9e2cf'/>
<path d='M20 356l-11-20h50l-11 20z' fill='url(#m)'/>
<path d='M13 342h42M16 348h36' stroke='#8a826c' stroke-width='.7' fill='none'/>
<rect x='21' y='356' width='26' height='206' fill='url(#m)'/>
<rect x='21' y='356' width='26' height='90' fill='url(#u)' stroke='none'/>
<path d='M28.500 356v206M39.500 356v206' stroke='#8a826c' stroke-width='.7' opacity='.7' fill='none'/>
<path d='M30.500 440v-52a3.500 3.500 0 0 1 7 0v52zM30.500 540v-52a3.500 3.500 0 0 1 7 0v52z' fill='#cfc6b0'/>
<rect x='20' y='456' width='28' height='5' fill='url(#g)'/>
<rect x='16' y='562' width='36' height='9' fill='#f1ecdf'/>
<rect x='18' y='571' width='32' height='229' fill='url(#m)'/>
<rect x='17' y='578' width='34' height='5' fill='url(#g)'/>
<path d='M24 792V612a10 10 0 0 1 20 0v180z' fill='#d9d1bc'/>
<path d='M28 792V618a6 6 0 0 1 12 0v174z' fill='#5b4a22' opacity='.5'/>
<path d='M24 700h20' stroke='#8a826c' stroke-width='.8' fill='none'/>
</g>
</svg>`)

// The clock tower that stands over the mosque's southern side.
const TOWER = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 150 620'>
<defs>
<linearGradient id='t' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#6f6753'/><stop offset='.4' stop-color='#b9ad8d'/><stop offset='1' stop-color='#5d5645'/></linearGradient>
<linearGradient id='f' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#03241c' stop-opacity='0'/><stop offset='1' stop-color='#03241c' stop-opacity='.55'/></linearGradient>
<pattern id='w' width='9' height='12' patternUnits='userSpaceOnUse'><rect x='2.500' y='3.500' width='4' height='5.500' fill='#ffe29a' opacity='.8'/></pattern>
<radialGradient id='k'><stop offset='.7' stop-color='#2fd398' stop-opacity='.7'/><stop offset='1' stop-color='#2fd398' stop-opacity='0'/></radialGradient>
</defs>
<path d='M75 4v40' stroke='#e8c95a' stroke-width='2'/><path d='M75 0a8 8 0 1 0 7.200 11.500A6.400 6.400 0 1 1 75 0z' fill='#f2d56c'/>
<path d='M69 96L75 38l6 58z' fill='#d9b84a'/>
<path d='M44 132l18-38h26l18 38z' fill='url(#t)'/><path d='M62 94h26v5H62z' fill='#d9b84a'/>
<rect x='30' y='130' width='90' height='92' fill='url(#t)'/>
<circle cx='75' cy='176' r='48' fill='url(#k)'/>
<circle cx='75' cy='176' r='35' fill='#f5f8ee' stroke='#14906a' stroke-width='4'/>
<circle cx='75' cy='176' r='29' fill='none' stroke='#0c2b22' stroke-width='4' stroke-dasharray='1.600 13.580'/>
<path d='M75 176V154M75 176l14 9' stroke='#0c2b22' stroke-width='2.600' stroke-linecap='round'/>
<rect x='30' y='222' width='90' height='8' fill='#d9b84a' opacity='.8'/>
<rect x='36' y='230' width='78' height='110' fill='url(#t)'/><rect x='36' y='230' width='78' height='110' fill='url(#w)'/>
<rect x='22' y='340' width='106' height='280' fill='url(#t)'/><rect x='22' y='340' width='106' height='280' fill='url(#w)'/>
<rect x='2' y='430' width='22' height='190' fill='url(#t)'/><rect x='126' y='430' width='22' height='190' fill='url(#t)'/>
<rect x='2' y='430' width='22' height='190' fill='url(#w)'/><rect x='126' y='430' width='22' height='190' fill='url(#w)'/>
<rect y='300' width='150' height='320' fill='url(#f)'/>
</svg>`)

// Maqam Ibrahim — the small gold-and-glass enclosure facing the door.
const MAQAM = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 76'>
<defs><linearGradient id='q' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#f6e59c'/><stop offset='.5' stop-color='#d4af37'/><stop offset='1' stop-color='#8f6a12'/></linearGradient></defs>
<path d='M20 2v8' stroke='#d4af37' stroke-width='1.6'/><circle cx='20' cy='3.500' r='2.200' fill='#e8c95a'/>
<path d='M9 26c0-9 5-16 11-16s11 7 11 16z' fill='url(#q)'/>
<rect x='8' y='26' width='24' height='34' rx='2' fill='#12312a' stroke='url(#q)' stroke-width='2.200'/>
<path d='M14 27v32M20 27v32M26 27v32M9 37h22M9 48h22' stroke='#d4af37' stroke-width='.9' opacity='.8'/>
<rect x='5' y='60' width='30' height='5' fill='url(#q)'/>
<rect x='3' y='65' width='34' height='11' rx='1' fill='#e9e2d0'/>
</svg>`)

// Tone-on-tone chevron weave of the kiswah silk.
// The kiswah's weave: plain chevron bands, black on black. No lettering.
const WEAVE = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 64'><g fill='none' stroke='#fff' stroke-opacity='.085' stroke-width='1.1'><path d='M0 14L60-14 120 14M0 46L60 18 120 46M0 78L60 50 120 78'/></g></svg>`)

// Gold embroidery lattice for the door curtain.
const LATTICE = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#d9b84a' stroke-width='1.2'><path d='M12 1l11 11-11 11L1 12z'/><circle cx='12' cy='12' r='3.200'/><path d='M0 0l4 4M24 0l-4 4M0 24l4-4M24 24l-4-4'/></svg>`)

const SCENE_VARS = {
  '--tx-arcade': ARCADE,
  '--tx-arcade-in': ARCADE_IN,
  '--tx-arcade-up': ARCADE_UP,
  '--tx-tower': TOWER,
  '--tx-minaret': MINARET,
  '--tx-maqam': MAQAM,
  '--tx-weave': WEAVE,
  '--tx-lattice': LATTICE,
}

// ---- Geometry (all in em; see Kaaba3D.css for the matching variables) ----
const KW = 11.6
const KH = 12

// Mosque arcade ring
const RING_R = 31
const RING_N = 28
const RING_H = 7.2 // the open two-storey arcade
const RING_W = 2 * RING_R * Math.tan(Math.PI / RING_N) + 0.04
const RING = Array.from({ length: RING_N }, (_, i) => (360 / RING_N) * i)
// Gallery wall and set-back upper storey behind the arcade
const BACK_R = 34.4
const BACK_W = 2 * BACK_R * Math.tan(Math.PI / RING_N) + 0.04
const UPPER_H = 5.2

// Minarets stand in pairs over the gates
const MINARETS = [10, 26, 100, 116, 190, 206, 280, 296]
const MINARET_R = 36.5
const MINARET_H = 40

const TOWER_A = 152
const TOWER_R = 45
const TOWER_W = 15
const TOWER_H = 62

// Hijr Ismail — the low semicircular wall on the north-west side
const HIJR_CX = KW / 2 + 0.85
const HIJR_OUT = 4.3
const HIJR_IN = 3.7
const HIJR_H = 1.15
const HIJR_STEP = 18
const HIJR = Array.from({ length: 10 }, (_, i) => -81 + HIJR_STEP * i)
const chord = (r) => 2 * r * Math.tan((HIJR_STEP / 2) * (Math.PI / 180)) + 0.03
const apothem = (r) => r * Math.cos((HIJR_STEP / 2) * (Math.PI / 180))

const em = (n) => `${n.toFixed(3)}em`

const Kaaba3D = memo(function Kaaba3D({ label, hint, views = [] }) {
  const startRef = useRef(null)
  const sceneRef = useRef(null)
  const rigRef = useRef(null)
  const spinRef = useRef(null)
  const faceRefs = useRef({})
  const s = useRef({ ry: -38, rx: -9, vy: 0, dragging: false, x: 0, y: 0, t: 0, resumeAt: 0 })
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    const scene = sceneRef.current
    const rig = rigRef.current
    const spin = spinRef.current
    if (!scene || !rig || !spin) return

    let raf = 0
    let last = 0
    let onScreen = true

    const bays = spin.querySelectorAll('.k-bay')
    const tall = spin.querySelectorAll('.k-minaret, .k-tower')

    const paint = () => {
      const { ry, rx } = s.current
      rig.style.transform = `rotateX(${rx.toFixed(2)}deg)`
      spin.style.transform = `rotateY(${ry.toFixed(2)}deg)`
      // Lighting: a lamp in front and to the left of the viewer. Each wall is
      // lit by how directly it faces that lamp, so walls shade as they turn.
      for (const side of SIDES) {
        const el = faceRefs.current[side.key]
        if (!el) continue
        const lit = Math.max(0, Math.cos(((side.angle + ry + 32) * Math.PI) / 180))
        el.style.setProperty('--lit', lit.toFixed(3))
      }
      // Each bay of the mosque is shaded by how it faces the same lamp.
      for (const el of bays) {
        const lit = 0.5 + 0.5 * Math.cos(((Number(el.dataset.a) + ry - 38) * Math.PI) / 180)
        el.style.setProperty('--lit', lit.toFixed(3))
      }
      // Minarets and the tower on the viewer's side of the courtyard would
      // stand between the camera and the Kaaba, so they fade out as they come
      // round to the front.
      for (const el of tall) {
        const depth = Math.cos(((Number(el.dataset.a) + ry) * Math.PI) / 180)
        const o = Math.max(0, Math.min(1, (depth - 0.14) / 0.2))
        el.style.opacity = o.toFixed(2)
        el.style.visibility = o === 0 ? 'hidden' : 'visible'
        // They are round, so one flat drawing turned to face the viewer reads
        // as a solid tower and stays sharp from every side.
        const a = Number(el.dataset.a)
        el.style.transform = `rotateY(${a}deg) translateZ(${el.dataset.r}em) rotateY(${(-(a + ry)).toFixed(2)}deg)`
      }
    }

    const tick = (now) => {
      raf = 0
      const dt = Math.min(0.05, (now - last) / 1000 || 0)
      last = now
      const st = s.current
      let moving = false
      if (st.dragging) {
        moving = true
      } else if (st.target != null) {
        // Glide round to a chosen view by the shortest way
        const diff = ((((st.target - st.ry) % 360) + 540) % 360) - 180
        if (Math.abs(diff) < 0.4) {
          st.target = null
          st.resumeAt = now + 6000
        } else {
          st.ry += diff * Math.min(1, dt * 4.2)
        }
        st.vy = 0
        moving = true
      } else if (Math.abs(st.vy) > 2) {
        st.ry += st.vy * dt
        st.vy *= Math.pow(0.93, dt * 60)
        moving = true
      } else {
        st.vy = 0
        if (now >= st.resumeAt) st.ry += AUTO_SPEED * dt
        moving = true
      }
      paint()
      if (moving && onScreen && !document.hidden) raf = requestAnimationFrame(tick)
    }

    const start = () => {
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
    }

    const down = (e) => {
      const st = s.current
      st.dragging = true
      st.target = null
      st.x = e.clientX; st.y = e.clientY; st.t = performance.now(); st.vy = 0
      try { scene.setPointerCapture(e.pointerId) } catch { /* not capturable */ }
      scene.classList.add('is-dragging')
      setTouched(true)
      start()
    }
    const move = (e) => {
      const st = s.current
      if (!st.dragging) return
      const now = performance.now()
      const dx = e.clientX - st.x
      const dy = e.clientY - st.y
      const dt = Math.max(1, now - st.t) / 1000
      st.ry += dx * 0.4
      st.vy = (dx * 0.4) / dt
      // Vertical drags scroll the page on touch screens; only a mouse tilts.
      if (e.pointerType === 'mouse') st.rx = Math.max(TILT_MIN, Math.min(TILT_MAX, st.rx - dy * 0.2))
      st.x = e.clientX; st.y = e.clientY; st.t = now
    }
    const up = () => {
      const st = s.current
      if (!st.dragging) return
      st.dragging = false
      st.vy = Math.max(-420, Math.min(420, st.vy))
      st.resumeAt = performance.now() + RESUME_AFTER
      scene.classList.remove('is-dragging')
      start()
    }
    const key = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      const st = s.current
      st.vy = e.key === 'ArrowLeft' ? -160 : 160
      st.resumeAt = performance.now() + RESUME_AFTER
      setTouched(true)
      start()
    }

    scene.addEventListener('pointerdown', down)
    scene.addEventListener('pointermove', move)
    scene.addEventListener('pointerup', up)
    scene.addEventListener('pointercancel', up)
    scene.addEventListener('keydown', key)

    // Don't spend frames while the hero is scrolled away or the tab is hidden.
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen) start()
    })
    io.observe(scene)
    const vis = () => { if (!document.hidden) start() }
    document.addEventListener('visibilitychange', vis)

    startRef.current = start
    paint()
    start()

    return () => {
      if (raf) cancelAnimationFrame(raf)
      io.disconnect()
      document.removeEventListener('visibilitychange', vis)
      scene.removeEventListener('pointerdown', down)
      scene.removeEventListener('pointermove', move)
      scene.removeEventListener('pointerup', up)
      scene.removeEventListener('pointercancel', up)
      scene.removeEventListener('keydown', key)
    }
  }, [])

  const wall = (side, children) => {
    const band = BAND[side]
    return (
      <div
        key={side}
        className={`kf kf-wall kf-${side}`}
        ref={(el) => { faceRefs.current[side] = el }}
      >
        <span className="k-band">
          <svg viewBox={`0 6 ${band.w} 30`} aria-hidden="true">
            <text
              className="k-verse"
              x={band.w / 2}
              y="27.5"
              textAnchor="middle"
              direction="rtl"
              textLength={band.w - 30}
              lengthAdjust="spacingAndGlyphs"
            >{band.text}</text>
          </svg>
        </span>
        <span className="k-motifs" />
        <span className="k-hem" />
        {children}
      </div>
    )
  }

  return (
    <div className="kaaba-wrap">
      <div
        className="kaaba-scene"
        ref={sceneRef}
        role="img"
        tabIndex={0}
        aria-label={label}
        style={SCENE_VARS}
      >
        <div className="kaaba-rig" ref={rigRef}>
          {/* Mataf — the white marble floor, with the shadow the lamp casts */}
          <div className="k-floor" />

          <div className="kaaba-spin" ref={spinRef}>
            {/* The mosque around the courtyard */}
            {RING.map((a) => (
              <div key={`r${a}`} className="k-bay" data-a={a} style={{ transform: `rotateY(${a}deg)` }}>
                <div
                  className="k-arc k-arc-in"
                  style={{
                    width: em(BACK_W), height: em(RING_H), left: em(-BACK_W / 2), top: em(KH / 2 - RING_H),
                    transform: `translateZ(${em(-BACK_R)})`,
                  }}
                />
                <div
                  className="k-arc k-arc-up"
                  style={{
                    width: em(BACK_W), height: em(UPPER_H), left: em(-BACK_W / 2), top: em(KH / 2 - RING_H - UPPER_H),
                    transform: `translateZ(${em(-BACK_R)})`,
                  }}
                />
                <div
                  className="k-arc k-arc-front"
                  style={{
                    width: em(RING_W), height: em(RING_H), left: em(-RING_W / 2), top: em(KH / 2 - RING_H),
                    transform: `translateZ(${em(-RING_R)})`,
                  }}
                />
              </div>
            ))}
            {/* Roof terrace between the arcade and the upper storey */}
            <div
              className="k-roof"
              style={{
                width: em(BACK_R * 2), height: em(BACK_R * 2), left: em(-BACK_R), top: em(-BACK_R),
                transform: `translateY(${em(KH / 2 - RING_H)}) rotateX(90deg)`,
              }}
            />
            {MINARETS.map((a) => (
              <div
                key={`m${a}`}
                className="k-minaret"
                data-a={a}
                data-r={-MINARET_R}
                style={{
                  top: em(KH / 2 - MINARET_H),
                  height: em(MINARET_H),
                  transform: `rotateY(${a}deg) translateZ(${em(-MINARET_R)})`,
                }}
              >
                <span />
              </div>
            ))}
            <div className="k-contact" />

            {/* Hijr Ismail */}
            {HIJR.map((t) => [HIJR_OUT, HIJR_IN].map((r) => (
              <div
                key={`h${t}-${r}`}
                className="k-hijr-seg"
                style={{
                  width: em(chord(r)),
                  height: em(HIJR_H),
                  left: em(-chord(r) / 2),
                  top: em(KH / 2 - HIJR_H),
                  transform: `translateX(${em(HIJR_CX)}) rotateY(${90 + t}deg) translateZ(${em(apothem(r))})`,
                }}
              />
            )))}
            <div
              className="k-hijr-cap"
              style={{
                left: em(HIJR_CX),
                top: em(-HIJR_OUT),
                width: em(HIJR_OUT),
                height: em(HIJR_OUT * 2),
                borderWidth: em(HIJR_OUT - HIJR_IN),
                borderRadius: `0 ${em(HIJR_OUT)} ${em(HIJR_OUT)} 0`,
                transform: `translateY(${em(KH / 2 - HIJR_H)}) rotateX(90deg)`,
              }}
            />

            {/* Maqam Ibrahim */}
            <div className="k-maqam"><span /><span /></div>

            {/* Shadharwan — the marble base */}
            <div className="kb kb-top" />
            <div className="kb kb-side kb-front" />
            <div className="kb kb-side kb-back" />
            <div className="kb kb-side kb-right" />
            <div className="kb kb-side kb-left" />

            {/* Walls draped in the kiswah */}
            {wall('front', (
              <>
                <span className="k-sitara" />
                <span className="k-door" />
                <span className="k-stone k-stone-a" />
              </>
            ))}
            {wall('right')}
            {wall('back')}
            {wall('left', <span className="k-stone k-stone-b" />)}

            <div className="kf kf-top" />
            <div className="k-mizab" />
          </div>
        </div>
      </div>
      {hint && !touched && <p className="kaaba-hint" aria-hidden="true">{hint}</p>}
      {/* Jump to a view; dragging anywhere also turns the scene */}
      {views.length > 0 && <div className="kaaba-views">
        {views.map((v) => (
          <button
            key={v.label}
            type="button"
            className="kaaba-view"
            onClick={() => {
              s.current.target = v.angle
              s.current.vy = 0
              setTouched(true)
              startRef.current?.()
            }}
          >
            {v.label}
          </button>
        ))}
      </div>}
    </div>
  )
})

export default Kaaba3D
