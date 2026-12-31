import {useId} from 'react'

// A decorative still life for a maker without a cover photo. Each preview
// owns its SVG paint servers, including when nine variants share the page.
export default function Ceramics({style}){
  const id=useId()
  const paint=name=>'url(#'+id+name+')'
  return <svg aria-hidden="true" className="ds-art ds-clay" viewBox="0 0 380 330" fill="none">
    <defs>
      <linearGradient id={id+'wall'} x2=".65" y2="1">
        <stop stopColor="#fff1d2"/><stop offset="1" stopColor="#c78766"/>
      </linearGradient>
      <linearGradient id={id+'salt'}>
        <stop stopColor="#c09c77"/><stop offset=".16" stopColor="#fff3d8"/><stop offset=".44" stopColor="#ffedd0"/>
        <stop offset=".88" stopColor="#b68a60"/><stop offset="1" stopColor="#96623d"/>
      </linearGradient>
      <linearGradient id={id+'earth'}>
        <stop stopColor="#9a3c24"/><stop offset=".24" stopColor="#f19965"/><stop offset=".7" stopColor="#b74a2c"/>
        <stop offset="1" stopColor="#702f20"/>
      </linearGradient>
      <linearGradient id={id+'glaze'}>
        <stop stopColor="#0d3734"/><stop offset=".24" stopColor="#598781"/><stop offset=".7" stopColor="#1d4c49"/>
        <stop offset="1" stopColor="#142e32"/>
      </linearGradient>
      <radialGradient id={id+'shade'}>
        <stop stopColor="#36180e" stopOpacity=".72"/><stop offset="1" stopColor="#38190d" stopOpacity="0"/>
      </radialGradient>
      <pattern id={id+'flecks'} width="19" height="23" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="7" r=".7" fill="#702e1b"/><circle cx="16" cy="18" r=".55" fill="#4c2319"/>
        <circle cx="10" cy="4" r=".75" fill="#fff3e3"/>
      </pattern>
      <path id={id+'vase'} d="M124 100L124 141C124 161 69 165 69 206Q69 246 105 261Q145 270 183 261C222 243 229 188 188 164Q162 151 162 141L162 100Z"/>
    </defs>
    {style==='Editorial'?<rect x="72" y="31" width="238" height="256" rx="119" fill={paint('wall')}/>:
      style==='Elegant'?<circle cx="191" cy="163" r="129" fill={paint('wall')}/>:
      <path d="M41 268V84H177V31H331V268Z" fill={paint('wall')}/>}
    <path d="M42 271H341M64 277H315" stroke="var(--sun)" opacity=".7"/>
    <ellipse cx="190" cy="274" rx="181" ry="21" fill={paint('shade')}/>
    <ellipse cx="143" cy="101" rx="19" ry="4" fill="#643925" stroke="#ffedca" strokeWidth="3"/>
    <g stroke="#394639" strokeWidth="2">
      <path d="M149 103Q198 60 211 15M142 103Q126 58 66 20M139 102Q141 48 109 9"/>
    </g>
    <g fill="#40513e">
      <path d="M189 62Q177 24 198 14Q207 33 189 62M198 46Q219 18 248 28Q242 41 198 46M177 75Q191 45 235 58Q211 79 177 75"/>
      <path d="M106 51Q81 19 49 23Q69 48 106 51M134 81Q112 49 78 63Q101 80 134 81M129 44Q119 9 140 2Q149 25 129 44"/>
    </g>
    <g fill="#798461">
      <path d="M169 84Q153 61 172 28Q181 64 169 84M130 72Q137 39 164 35Q157 59 130 72M118 63Q92 39 60 50Q90 65 118 63"/>
    </g>
    <use href={'#'+id+'vase'} fill={paint('salt')}/>
    <use href={'#'+id+'vase'} fill={paint('flecks')} opacity=".48"/>
    <path d="M124 105Q143 110 162 105M124 112Q143 117 162 112M76 184Q123 203 202 185M72 193Q131 212 205 193" stroke="#773d28" strokeWidth="2" opacity=".8"/>
    <path d="M256 172C323 104 338 222 281 220" stroke="#9b432c" strokeWidth="13"/>
    <path d="M217 126V163C217 178 185 190 185 214Q183 243 211 264Q245 273 274 264Q310 219 283 187L262 163V126Z" fill={paint('earth')}/>
    <ellipse cx="239.5" cy="126" rx="22.5" ry="4" fill="#62281c" stroke="#f9af7b" strokeWidth="2"/>
    <path d="M188 205Q239 219 292 205M187 211Q239 225 294 211M187 217Q239 231 294 217" stroke="#ffcb94" strokeWidth="2"/>
    <ellipse cx="148" cy="291" rx="99" ry="11" fill={paint('shade')}/>
    <path d="M71 245Q78 278 120 285V291Q147 296 176 291V285Q216 280 224 245Z" fill={paint('glaze')}/>
    <ellipse cx="147" cy="245" rx="76" ry="10" fill="#173935" stroke="#e7c393" strokeWidth="3"/>
    <path d="M79 262Q145 277 216 262M84 267Q139 281 211 267" stroke="#e5cc9d" strokeWidth="1.5"/>
  </svg>
}
