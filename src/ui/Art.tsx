import {
  Shirt,
  Spool,
  Wheat as GrainIcon,
  Grape,
  Wine,
  Droplet,
  Landmark,
  Bean,
  Ham,
  Amphora,
  Swords,
  Gem,
  Blocks,
  Anvil,
} from 'lucide-react'
export function Emblem() {
  return (
    <svg viewBox="0 0 60 60" width="48" height="48" fill="#eac279" aria-hidden="true">
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(30 30) scale(${s} 1)`}>
          <path d="M-5 25Q29 19 20 -13" stroke="#eac279" strokeWidth="1.5" fill="none" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              transform={`rotate(${i * 15 - 11})`}
              d="M21 -4 Q18 -11 23 -18 Q26 -11 21 -4 M21 0Q15 -4 15 -11Q21 -8 21 0"
            />
          ))}
        </g>
      ))}
      <path d="M28 46L28 30L18 21L28 26L30 12L33 24L43 17L33 30L33 46Z" />
      <path d="M13 21Q10 10 20 11Q22 4 28 7Q34 1 40 10Q48 9 47 19L41 16L36 18L31 12L24 19L20 16Z" />
    </svg>
  )
}
function Coin() {
  return (
    <>
      <ellipse cx="17" cy="19" rx="13" ry="13" fill="#9c500e" />
      <circle cx="16" cy="16" r="13" fill="#ffbe30" stroke="#ffe792" strokeWidth="2" />
      <circle cx="16" cy="16" r="10" fill="#e59417" stroke="#b8690b" />
      <path fill="#ffe17b" d="M10 24L14 19Q8 10 16 8Q22 7 22 14L24 17L21 18L21 21H18L19 24Z" />
    </>
  )
}
function Logs() {
  return (
    <>
      {[
        [2, 18],
        [13, 21],
        [8, 12],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(-31)`}>
          <rect x="0" y="-5" width="18" height="11" rx="3" fill="#8b4522" stroke="#482114" />
          <path d="M2 -3H16" stroke="#e7994b" strokeWidth="3" />
          <ellipse rx="4" ry="5.6" fill="#ffcc84" stroke="#663217" />
          <ellipse rx="2" ry="3" fill="#bf7232" />
        </g>
      ))}
    </>
  )
}
function Wheat() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`rotate(${i * 27 - 23} 15 31) translate(0 ${i === 1 ? 0 : 4})`}>
          <path d="M15 31V6" stroke="#e69a29" strokeWidth="2" />
          <path d="M15 9Q11 4 15 0Q19 4 15 9" fill="#ffdd69" />
          {[0, 5, 10].map((y) => (
            <g transform={`translate(0 ${y})`} key={y}>
              <path d="M15 13Q9 12 9 6Q15 7 15 13" fill="#ffce47" />
              <path d="M15 13Q15 7 21 5Q21 12 15 13" fill="#e5981f" />
            </g>
          ))}
        </g>
      ))}
    </>
  )
}
const symbols = {
  bread: GrainIcon,
  grapes: Grape,
  wine: Wine,
  oil: Droplet,
  statues: Landmark,
  olives: Bean,
  wool: Spool,
  cloth: Shirt,
  pigs: Ham,
  pork: Ham,
  clay: Blocks,
  metal: Anvil,
  weapons: Swords,
  jewels: Gem,
  pottery: Amphora,
}
export function Icon({ id }: { id: string }) {
  const Mark = symbols[id as keyof typeof symbols]
  if (Mark) return <Mark className="resource" color="#f0c687" />
  return (
    <svg className="resource" viewBox="0 0 34 34" aria-hidden="true">
      {id === 'gold' ? (
        <Coin />
      ) : id === 'wood' ? (
        <Logs />
      ) : id === 'grain' ? (
        <Wheat />
      ) : id === 'furniture' ? (
        <g fill="#e1a962" stroke="#7d4626" strokeWidth="1.5">
          <rect x="7" y="4" width="20" height="13" rx="3" />
          <path d="M7 16h20l4 6H3zM5 22h4v8H5zM25 22h4v8h-4z" />
        </g>
      ) : id === 'stone' ? (
        <>
          <path fill="#a2a19d" d="M1 22L5 12L16 5L25 9L32 24L21 30L5 28Z" />
          <path fill="#e8e4d6" d="M5 12L16 5L25 9L17 16Z" />
          <path fill="#737374" d="M17 16L25 9L32 24L21 30L15 25Z" />
          <path fill="#c3c0b3" d="M2 25L8 19L17 22L20 30L7 29Z" />
        </>
      ) : (
        <>
          {[7, 26, 16].map((x, i) => (
            <g
              key={x}
              transform={`translate(${x} ${i === 2 ? 10 : 13}) scale(${i === 2 ? 1 : 0.75})`}
              fill={i === 2 ? '#ffcd94' : '#c38755'}
            >
              <circle r="6" />
              <path d="M-10 18Q-9 7 0 7Q9 7 10 18Z" />
            </g>
          ))}
        </>
      )}
    </svg>
  )
}
