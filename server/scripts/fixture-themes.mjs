// Test transport only. No customer endpoint serves these designs.
export function sampleThemes(rows,fresh=false){
 return [...rows,...rows].map((row,i)=>({
  ...row,invitation:row.invitation||'Explore the collection',
  direction:{...row.direction,composition:['panorama','split','poster','overlap','gallery','masthead'][i],
    paper:fresh?'#6b4839':'#eeeae0',face:['serif','italic','sans'][i%3],image:row.direction?.image||'graphic',crop:'center'}
 }))
}
