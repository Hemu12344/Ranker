import {useId} from 'react'

// Vector objects use the business palette. An owner photo can replace the entire scene.
export default function BusinessArt({kind}){
 const id=useId().replaceAll(':','')
 const paint=(key)=>'url(#'+id+key+')'
 const stem=(x,y,r)=><g transform={'translate('+x+' '+y+') rotate('+r+')'}>
  <path d="M0 0Q13-80-32-162" stroke="#365643" strokeWidth="2" fill="none"/>
  {[-40,-71,-104,-134].map((y,i)=><g key={i} transform={'translate('+(-i*i*2)+' '+y+') rotate('+(-i*8)+')'}>
   <path d="M0 0Q-48-8-51-47Q-8-43 0 0" fill="#365543"/>
   <path d="M0-10Q41-12 47-60Q9-49 0-10" fill="#62806a"/>
  </g>)}
 </g>
 return <svg className="ds-art bv-object" viewBox="0 0 430 390" aria-hidden="true">
  <defs>
   <linearGradient id={id+'gold'}><stop stopColor="#6e4624"/><stop offset=".23" stopColor="#fcd58c"/><stop offset=".42" stopColor="#fff3d0"/><stop offset=".76" stopColor="#bf8447"/><stop offset="1" stopColor="#805634"/></linearGradient>
   <linearGradient id={id+'glass'}><stop stopColor="#843e36"/><stop offset=".18" stopColor="#dda188"/><stop offset=".38" stopColor="#fcc7b3"/><stop offset=".9" stopColor="#b0635d"/><stop offset="1" stopColor="#843e36"/></linearGradient>
   <linearGradient id={id+'ivory'}><stop stopColor="#d3b39a"/><stop offset=".32" stopColor="#fff9e8"/><stop offset=".86" stopColor="#e8d1b6"/><stop offset="1" stopColor="#bf9c87"/></linearGradient>
   <radialGradient id={id+'shadow'}><stop stopColor="#2b1912" stopOpacity=".45"/><stop offset="1" stopColor="#2b1912" stopOpacity="0"/></radialGradient>
  </defs>
  <ellipse cx="216" cy="332" rx="196" ry="30" fill={paint('shadow')}/>
  <g>
  {kind==='beauty'?<>
   {stem(268,292,28)}
   <path d="M54 275h306v41c0 38-306 38-306 0Z" fill={paint('ivory')}/>
   <ellipse cx="207" cy="275" rx="153" ry="22" fill="#fff2df"/>
   <ellipse cx="175" cy="270" rx="80" ry="13" fill={paint('shadow')}/>
   <rect x="134" y="58" width="56" height="85" rx="27" fill="#3b1d29"/>
   <rect x="127" y="103" width="70" height="44" rx="5" fill={paint('gold')}/>
   <rect x="101" y="144" width="122" height="130" rx="28" fill={paint('glass')}/>
   <rect x="116" y="174" width="92" height="73" rx="3" fill="#fff0da"/>
   <path d="m161 185 5 12 13 4-13 5-5 13-5-13-13-5 13-4zM139 229h45" fill="#723541" stroke="#723541"/>
   <rect x="234" y="207" width="110" height="79" rx="18" fill={paint('ivory')}/>
   <rect x="232" y="202" width="115" height="26" rx="6" fill={paint('gold')}/>
   <ellipse cx="289" cy="203" rx="56" ry="4" fill="#f6d69d"/>
   <path d="M262 249h54M273 256h32" stroke="#996b4a" strokeWidth="2"/>
   {[0,1,2,3,4,5].map(n=><ellipse key={n} transform={'rotate('+n*60+' 96 286)'} cx="96" cy="262" rx="15" ry="28" fill={n%2?'#fff2db':'#fffaf0'}/>)}
   <circle cx="96" cy="286" r="9" fill={paint('gold')}/>
  </>:kind==='learn'?<>
   {[0,1,2].map((n)=><g key={n} transform={'translate('+(n%2?99:81)+' '+(282-n*54)+')'}>
    <path d="M240 0H24a26 26 0 0 0 0 52H240V0" fill={['#224456','#bf5632','#2c705b'][n]}/>
    <path d="M240 6H59a20 20 0 0 0 0 40h181q-17-20 0-40" fill={paint('ivory')}/>
    <path d="M25 3v46m6-46v46" stroke="#f4d5a6" strokeWidth="2"/>
   </g>)}
   <path d="M234 203h30v67l-15-14-15 14" fill="#e79531"/>
   <path d="M135 98v56q68 56 136 0V98" fill="#2a4257"/>
   <path d="m77 99 129-51 130 51-130 46z" fill="#153047"/>
   <path d="m204 98 103 16v44l-6 27h12l-6-27" fill="none" stroke="#ebb34c" strokeWidth="5"/>
  </>:kind==='care'?<>
   {stem(142,318,-9)}
   <rect x="180" y="98" width="97" height="69" rx="17" fill="none" stroke="#315464" strokeWidth="15"/>
   <rect x="111" y="129" width="245" height="188" rx="30" fill={paint('ivory')}/>
   <rect x="95" y="129" width="236" height="188" rx="30" fill="#fff9eb"/>
   <path d="M95 185h236" stroke="#e1d6c8" strokeWidth="3"/>
   <path d="M213 191v85M170 233h86" stroke="#176257" strokeWidth="27" strokeLinecap="round"/>
   <path d="M65 175c0 71 85 72 85 0m-42 55v48c0 80 186 97 209-10" fill="none" stroke="#426583" strokeWidth="10"/>
   <circle cx="318" cy="263" r="28" fill="#37536a"/><circle cx="318" cy="263" r="19" fill="#e4e9e5"/>
  </>:kind==='fitness'?<>
   <g transform="rotate(-27 208 200)">
    <rect x="74" y="180" width="300" height="40" rx="8" fill={paint('gold')}/>
    {[74,128,250,304].map((x,i)=><rect key={x} x={x} y={i%3?99:128} width="53" height={i%3?202:144} rx="13" fill={i%3?'#152835':'#324554'} stroke="#759299" strokeWidth="3"/>)}
   </g>
   <path d="M294 276a46 46 0 1 1 92 0v25H294Z" fill="none" stroke="#df8541" strokeWidth="19"/>
   <rect x="270" y="263" width="137" height="79" rx="39" fill="#cf6d28"/>
  </>:<>
   <path d="M76 195 216 71l140 124v122H76Z" fill="#fcf2dc"/>
   <path d="m46 203 170-151 170 151-24 24-146-128L70 227Z" fill="#c26138"/>
   <path d="M106 218h72v99h-72z" fill="#355a58"/>
   <path d="M220 197h91v81h-91Z" fill="#b6d5de"/>
   <path d="M265 197v81M220 237h91" stroke="#fff" strokeWidth="6"/>
   <path d="M259 324 350 233Q336 189 380 166l-9 41 21 14 28-28q7 52-44 60L288 347q-26 13-29-23" fill="#415363"/>
   <circle cx="281" cy="326" r="7" fill="#ffefbd"/>
  </>}
  </g>
 </svg>
}
