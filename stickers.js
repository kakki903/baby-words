/* 칭찬 스티커: 테마마다 다른 모양과 그림 (SVG, 코드로 그림)
   Each sticker = a die-cut shape (white border) + theme-colored fill + a little picture.
   All stickers live in one hidden SVG sprite; use them with <svg><use href="#st-<theme>"/></svg>. */
'use strict';

(function () {
  const star = (cx, cy, R, r, n = 5) => {
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n, rad = i % 2 ? r : R;
      p.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1));
    }
    return `<polygon points="${p.join(' ')}"/>`;
  };
  const ring = (cx, cy, dist, r, n, rot = 0) => Array.from({ length: n }, (_, i) => {
    const a = rot + (i * 2 * Math.PI) / n;
    return `<circle cx="${(cx + dist * Math.cos(a)).toFixed(1)}" cy="${(cy + dist * Math.sin(a)).toFixed(1)}" r="${r}"/>`;
  }).join('');
  const hexagon = (cx, cy, R) => `<polygon points="${Array.from({ length: 6 }, (_, i) => {
    const a = Math.PI / 6 + (i * Math.PI) / 3; return (cx + R * Math.cos(a)).toFixed(1) + ',' + (cy + R * Math.sin(a)).toFixed(1);
  }).join(' ')}"/>`;
  const T = (x, y, size, fill, txt, extra = '') =>
    `<text x="${x}" y="${y}" font-family="Jua, 'Apple SD Gothic Neo', sans-serif" font-size="${size}" fill="${fill}" text-anchor="middle" dominant-baseline="central" ${extra}>${txt}</text>`;

  const STICKERS = {
    // 동물: 동그라미 + 발바닥
    animals: {
      top: '#FFD3A3', bottom: '#FF9A45',
      shape: '<circle cx="60" cy="60" r="50"/>',
      art: `<g fill="#fff">
        <ellipse cx="60" cy="75" rx="21" ry="17"/>
        <ellipse cx="33" cy="54" rx="8.5" ry="10.5" transform="rotate(-22 33 54)"/>
        <ellipse cx="49" cy="38" rx="9" ry="11.5" transform="rotate(-8 49 38)"/>
        <ellipse cx="71" cy="38" rx="9" ry="11.5" transform="rotate(8 71 38)"/>
        <ellipse cx="87" cy="54" rx="8.5" ry="10.5" transform="rotate(22 87 54)"/></g>
        <ellipse cx="60" cy="77" rx="11" ry="8" fill="#FFC9A8"/>`,
      shine: [38, 30],
    },
    // 과일: 하트 + 딸기
    fruits: {
      top: '#FFC2D3', bottom: '#FF7FA2',
      shape: '<path d="M60 106C22 82 8 60 11 40 14 21 36 11 51 22c4 3 7 7 9 11 2-4 5-8 9-11 15-11 37-1 40 18 3 20-11 42-49 66z"/>',
      art: `<path d="M60 94C45 88 36 73 37 61c1-10 11-13 23-11 12-2 22 1 23 11 1 12-8 27-23 33z" fill="#F23A55"/>
        <path d="M60 94C45 88 36 73 37 61c1-4 3-7 6-9-1 14 6 30 17 42z" fill="#D92745" opacity=".55"/>
        <g fill="#FFE38A"><ellipse cx="50" cy="63" rx="1.8" ry="2.6"/><ellipse cx="60" cy="61" rx="1.8" ry="2.6"/><ellipse cx="70" cy="63" rx="1.8" ry="2.6"/>
        <ellipse cx="54" cy="74" rx="1.8" ry="2.6"/><ellipse cx="66" cy="74" rx="1.8" ry="2.6"/><ellipse cx="60" cy="84" rx="1.8" ry="2.6"/></g>
        <path d="M60 53 47 47l8-1-3-9 8 6 8-6-3 9 8 1z" fill="#3DB36F" stroke="#3DB36F" stroke-width="2" stroke-linejoin="round"/>
        <path d="M60 46v-9" stroke="#2E9A5B" stroke-width="3.5" stroke-linecap="round"/>
        <ellipse cx="48" cy="60" rx="3" ry="5" fill="#fff" opacity=".5" transform="rotate(25 48 60)"/>`,
      shine: [30, 32],
    },
    // 탈것: 기울어진 네모 + 자동차
    vehicles: {
      top: '#B2D9FA', bottom: '#5AA2EC',
      shape: '<rect x="13" y="15" width="94" height="90" rx="26" transform="rotate(-6 60 60)"/>',
      art: `<path d="M37 59l8-17c1-3 4-5 8-5h18c4 0 7 2 9 5l8 17z" fill="#FFD666"/>
        <path d="M45 57l6-13c1-1 2-2 3-2h5v15zM64 57V42h6c2 0 3 1 4 2l6 13z" fill="#D8F1FF"/>
        <rect x="18" y="55" width="84" height="25" rx="11" fill="#FFD666"/>
        <rect x="18" y="68" width="84" height="12" rx="6" fill="#F5B92E"/>
        <circle cx="97" cy="63" r="3.5" fill="#fff"/><rect x="18" y="61" width="7" height="5" rx="2.5" fill="#FF8F8F"/>
        <circle cx="39" cy="81" r="11" fill="#3D3440"/><circle cx="39" cy="81" r="4.5" fill="#E8E0D8"/>
        <circle cx="81" cy="81" r="11" fill="#3D3440"/><circle cx="81" cy="81" r="4.5" fill="#E8E0D8"/>`,
      shine: [34, 30],
    },
    // 공룡: 꽃잎 테두리 + 목 긴 공룡
    dinosaurs: {
      top: '#B6E8BE', bottom: '#4FB566',
      shape: `<circle cx="60" cy="60" r="44"/>${ring(60, 60, 45, 10, 14)}`,
      art: `<path d="M36 67c-10 3-18 8-25 18 11-3 19-4 28-6z" fill="#fff"/>
        <path d="M66 63c7-9 10-20 14-31l12 3c-4 11-7 25-11 36z" fill="#fff"/>
        <ellipse cx="57" cy="71" rx="27" ry="17" fill="#fff"/>
        <ellipse cx="89" cy="31" rx="12" ry="8.5" fill="#fff"/>
        <rect x="39" y="79" width="10" height="16" rx="5" fill="#fff"/><rect x="64" y="79" width="10" height="16" rx="5" fill="#fff"/>
        <g fill="#FFD666"><path d="M40 56l4-8 5 7zM51 53l4-8 5 7zM62 54l4-7 4 7z"/></g>
        <g fill="#A8DEB2"><circle cx="50" cy="69" r="4"/><circle cx="62" cy="76" r="3.2"/><circle cx="66" cy="65" r="2.6"/></g>
        <circle cx="92" cy="29" r="2.4" fill="#2F5E3A"/>
        <path d="M86 35q4 2 8 0" stroke="#2F5E3A" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <circle cx="84" cy="33" r="2.4" fill="#FFB3C7" opacity=".8"/>`,
      shine: [34, 32],
    },
    // 색깔: 구름 + 무지개
    colors: {
      top: '#DCD0FF', bottom: '#9C7DF8',
      shape: '<circle cx="38" cy="70" r="25"/><circle cx="62" cy="50" r="31"/><circle cx="87" cy="67" r="23"/><rect x="34" y="64" width="56" height="34" rx="17"/>',
      art: `<g fill="none" stroke-width="6.5">
        <path d="M27 86a33 33 0 0 1 66 0" stroke="#FF6B6B"/><path d="M33.5 86a26.5 26.5 0 0 1 53 0" stroke="#FFA94D"/>
        <path d="M40 86a20 20 0 0 1 40 0" stroke="#FFD43B"/><path d="M46.5 86a13.5 13.5 0 0 1 27 0" stroke="#69DB7C"/>
        <path d="M53 86a7 7 0 0 1 14 0" stroke="#4DABF7"/></g>
        <g fill="#fff"><circle cx="25" cy="88" r="8"/><circle cx="34" cy="90" r="7"/><circle cx="86" cy="90" r="7"/><circle cx="95" cy="88" r="8"/></g>`,
      shine: [46, 30],
    },
    // 숫자: 별 + 123
    numbers: {
      top: '#FFE89A', bottom: '#FFBE2E',
      shape: star(60, 63, 54, 27),
      art: T(60, 66, 30, '#D9740F', '123', 'letter-spacing="-1"') +
        '<circle cx="45" cy="80" r="3.5" fill="#FF9DB5" opacity=".8"/><circle cx="75" cy="80" r="3.5" fill="#FF9DB5" opacity=".8"/>',
      shine: [57, 30],
    },
    // 자음: 꽃 + ㄱㄴ
    consonants: {
      top: '#FFC4C4', bottom: '#FF7676',
      shape: `${ring(60, 60, 31, 24, 6, -Math.PI / 2)}<circle cx="60" cy="60" r="30"/>`,
      art: '<circle cx="60" cy="60" r="25" fill="#fff"/>' + T(60, 61, 28, '#F25C5C', 'ㄱㄴ', 'stroke="#F25C5C" stroke-width="1.6" stroke-linejoin="round"'),
      shine: [42, 24],
    },
    // 모음: 육각형 + ㅏ + 방울
    vowels: {
      top: '#A6E6E0', bottom: '#3DB8AD',
      shape: hexagon(60, 60, 52),
      art: T(57, 62, 52, '#fff', 'ㅏ', 'stroke="#fff" stroke-width="2.5" stroke-linejoin="round"') +
        '<g fill="#fff"><circle cx="86" cy="40" r="6" opacity=".75"/><circle cx="94" cy="56" r="3.5" opacity=".6"/><circle cx="31" cy="83" r="4.5" opacity=".6"/></g>',
      shine: [38, 34],
    },
    // 알파벳: 쌓은 블록 + ABC
    alphabet: {
      top: '#C3D3FF', bottom: '#7393F0',
      shape: '<rect x="12" y="60" width="46" height="46" rx="11"/><rect x="62" y="60" width="46" height="46" rx="11"/><rect x="37" y="13" width="46" height="46" rx="11"/>',
      art: `<rect x="42" y="18" width="36" height="36" rx="8" fill="#FF8FAE"/>
        <rect x="17" y="65" width="36" height="36" rx="8" fill="#7ED9AE"/><rect x="67" y="65" width="36" height="36" rx="8" fill="#FFD666"/>` +
        T(60, 37, 28, '#fff', 'A') + T(35, 84, 28, '#fff', 'B') + T(85, 84, 28, '#fff', 'C'),
      shine: [46, 22],
    },
  };

  const sym = (id, s) => `<symbol id="st-${id}" viewBox="-6 -6 132 132">
    <linearGradient id="stg-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2="112"><stop offset="0" stop-color="${s.top}"/><stop offset="1" stop-color="${s.bottom}"/></linearGradient>
    <g fill="#fff" stroke="#fff" stroke-width="15" stroke-linejoin="round">${s.shape}</g>
    <g fill="url(#stg-${id})" stroke="url(#stg-${id})" stroke-width="4" stroke-linejoin="round">${s.shape}</g>
    ${s.art}
    <ellipse cx="${s.shine[0]}" cy="${s.shine[1]}" rx="11" ry="5.5" fill="#fff" opacity=".45" transform="rotate(-35 ${s.shine[0]} ${s.shine[1]})"/>
  </symbol>`;

  const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(STICKERS).map(([k, s]) => sym(k, s)).join('')}</svg>`;
  document.body.insertAdjacentHTML('afterbegin', sprite);
  window.STICKER_THEMES = Object.keys(STICKERS);
  window.stickerSVG = (theme, cls = '') => `<svg class="stk ${cls}" viewBox="-6 -6 132 132" aria-hidden="true"><use href="#st-${theme}"/></svg>`;
})();
