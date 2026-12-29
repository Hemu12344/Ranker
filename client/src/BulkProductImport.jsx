import {useState} from 'react'
import api from './src/services/api'

const header='sku,name,category,price,stock,variantGroup,variantLabel'
const sample=header+'\nRICE-1KG,Rice,Grains,149,20,Rice,1 kg\nRICE-2KG,Rice,Grains,279,10,Rice,2 kg'
function csvRows(text){
 const rows=[];let row=[],value='',quoted=false
 for(let i=0;i<text.length;i++){
  const char=text[i]
  if(char==='"'){
   if(quoted&&text[i+1]==='"'){value+='"';i++}
   else quoted=!quoted
  }else if(!quoted&&char===','){row.push(value);value=''}
  else if(!quoted&&(char==='\n'||char==='\r')){
   if(char==='\r'&&text[i+1]==='\n')i++
   row.push(value);if(row.some(v=>v.trim()))rows.push(row);row=[];value=''
  }else value+=char
 }
 if(quoted)throw Error('Unclosed quotation mark in CSV.')
 row.push(value);if(row.some(v=>v.trim()))rows.push(row)
 return rows
}
function parse(text){
 const [columns,...rows]=csvRows(text.replace(/^\uFEFF/,''))
 if(columns?.map(v=>v.trim()).join(',')!==header)throw Error('Use the column headings from the sample.')
 if(!rows.length||rows.length>100)throw Error('Import between 1 and 100 products per file.')
 const products=rows.map((cells,i)=>{
  const [sku,name,category,price,stock,variantGroup,variantLabel]=cells.map(v=>v.trim())
  const priceMinor=Math.round(Number(price)*100),quantity=Number(stock)
  if(cells.length!==7||!sku||sku.length>80||!name||name.length>150||category.length>80||!price||!stock||!Number.isSafeInteger(priceMinor)||priceMinor<0||priceMinor>100000000||!Number.isSafeInteger(quantity)||quantity<0||quantity>1000000||variantGroup.length>120||variantLabel.length>80||Boolean(variantGroup)!==Boolean(variantLabel))throw Error('Check values on row '+(i+2)+'.')
  return {sku,name,category,description:'',priceMinor,stock:quantity,variantGroup,variantLabel,active:false}
 })
 if(new Set(products.map(p=>p.sku)).size!==products.length)throw Error('The file contains duplicate SKUs.')
 return products
}
export default function BulkProductImport({path,onImported}){
 const [text,setText]=useState(''),[preview,setPreview]=useState(null),[busy,setBusy]=useState(false),[note,setNote]=useState('')
 function change(value){setText(value);setPreview(null);setNote('')}
 async function read(e){
  const file=e.target.files?.[0];e.target.value=''
  if(!file)return
  if(file.size>128000){setNote('Choose a CSV smaller than 128 KB.');return}
  try{change(await file.text())}catch{setNote('Could not read this CSV.')}
 }
 function prepare(){try{setPreview(parse(text));setNote('Review the products below. They will be inactive until you enable them.')}catch(e){setPreview(null);setNote(e.message)}}
 async function save(){
  if(!preview||busy)return
  setBusy(true);setNote('')
  try{const {data}=await api.post(path+'/products/bulk',{products:preview});setText('');setPreview(null);setNote(data.data.created+' products imported. Enable them when ready.');onImported()}
  catch(e){setNote(e.response?.data?.message||'Import failed. No partial import is accepted.')}
  finally{setBusy(false)}
 }
 return <details className="store-pricing-settings"><summary>Bulk product import (CSV)</summary>
  <p>Upload a CSV or paste rows from your spreadsheet. Each SKU must be new; imported products stay inactive until reviewed.</p>
  <label>CSV file<input type="file" accept=".csv,text/csv" disabled={busy} onChange={read}/></label>
  <button type="button" disabled={busy} onClick={()=>change(sample)}>Use sample CSV</button>
  <label>CSV contents<textarea rows={5} value={text} disabled={busy} onChange={e=>change(e.target.value)} placeholder={header}/></label>
  <button type="button" disabled={busy||!text.trim()} onClick={prepare}>Preview import</button>
  {preview&&<><div className="store-grid">{preview.map(p=><article key={p.sku}><strong>{p.name} {p.variantLabel}</strong><small>{p.sku} · {p.category}</small><span>₹{p.priceMinor/100} · {p.stock} in stock</span></article>)}</div><button type="button" disabled={busy} className="store-primary" onClick={save}>{busy?'Importing…':'Import '+preview.length+' products'}</button></>}
  <p role="status">{note}</p>
 </details>
}
