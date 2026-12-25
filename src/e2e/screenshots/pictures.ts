/** Drawn stand-ins for photos, keyed by the model names of the seed tool's bicycle and gadget lists. */
function picture(background: string, drawing: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <rect width="800" height="600" fill="${background}"/>
  <ellipse cx="400" cy="490" rx="300" ry="22" fill="#000" opacity="0.3"/>
  <g fill="none" stroke="#cfd8e8" stroke-width="18" stroke-linecap="round" stroke-linejoin="round">${drawing}</g>
</svg>`
}

function bicycle(background: string, frame: string, extra = ''): string {
  return picture(
    background,
    `<circle cx="220" cy="370" r="115"/><circle cx="580" cy="370" r="115"/>
    <path stroke="${frame}" d="M220 370L330 230H530L400 370ZM400 370L310 190M530 230L580 370M530 230L515 180"/>
    <path d="M275 185H345M515 180H565Q585 195 565 215"/><circle cx="400" cy="370" r="30"/>${extra}`,
  )
}

export const bikePictures: Record<string, string> = {
  Ultimate: bicycle('#16294a', '#4da3ff'),
  Diverge: bicycle('#1c2a26', '#d7a98c'),
  Chamonix: bicycle('#2a2620', '#66d17a', '<path d="M135 285Q220 225 300 290M150 260H285"/>'),
  Domane: bicycle('#222a3a', '#9fb4c7'),
  Addict: bicycle('#2d1f33', '#ff6b6b'),
}

export const gadgetPictures: Record<string, string> = {
  'Edge bike computer': picture(
    '#16294a',
    '<rect x="285" y="120" width="230" height="340" rx="36"/><path stroke="#4da3ff" d="M330 350L380 280L425 310L470 210"/><path d="M360 420H440"/>',
  ),
  'Heart-rate strap': picture(
    '#2d1f33',
    '<path d="M110 300Q400 190 690 300"/><rect x="290" y="240" width="220" height="130" rx="60" fill="#2d1f33"/><path stroke="#ff6b6b" d="M330 305H370L390 270L415 340L435 305H470"/>',
  ),
  Helmet: picture(
    '#1c2a26',
    '<path fill="#3f9e55" d="M170 370Q190 170 410 160Q610 170 640 370Q410 320 170 370Z"/><path stroke="#fff" d="M290 230L350 200M370 270L470 225M490 290L560 260"/><path d="M260 360L330 460L390 345"/>',
  ),
  'Light set': picture(
    '#2a2620',
    '<rect x="190" y="220" width="220" height="160" rx="40"/><circle cx="380" cy="300" r="55" fill="#ffca28"/><rect x="500" y="240" width="110" height="120" rx="30" fill="#ff6b6b"/><path stroke="#ffca28" d="M450 250L480 230M455 300H485M450 350L480 370"/>',
  ),
  'Power-meter pedals': picture(
    '#222a3a',
    '<rect x="150" y="230" width="220" height="140" rx="28"/><rect x="430" y="230" width="220" height="140" rx="28"/><path d="M370 300H400M650 300H690M200 300H320M480 300H600"/>',
  ),
}
