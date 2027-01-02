const petals=(count,shape)=>Array.from({length:count},(_,i)=><g key={i} transform={'rotate('+i*360/count+' 32 32)'}>{shape}</g>)
const art={
 petal:petals(8,<ellipse cx="32" cy="16" rx="5.5" ry="14.5"/>),
 sun:<>{petals(16,<path d="M31 2h2l1.7 16h-5.4Z"/>)}<circle cx="32" cy="32" r="10"/></>,
 facet:<path fillRule="evenodd" d="M2 25 19 6h26l17 19-30 34Zm9 1 16 21-7-21Zm13 0 8 25 8-25Zm20 0-7 21 16-21Zm-32-5h9l5-10h-5Zm14 0h12l-6-11Zm17 0h9l-9-10h-5Z"/>,
 loop:petals(3,<ellipse cx="32" cy="24" rx="15" ry="21" stroke="currentColor" strokeWidth="3" fill="none"/>)
}
export function BrandMark({mark,color='currentColor'}){
 return <svg className="at-emblem" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" color={color} fill="currentColor">{art[mark]}</svg>
}
