import {useState} from 'react'
import api from './src/services/api'

function cell(value){
 const raw=String(value??'')
 const safe=/^[\s\u0000-\u001f]*[=+@-]/.test(raw)?"'"+raw:raw
 return '"'+safe.replaceAll('"','""')+'"'
}

export default function InventoryHistory({path}){
 const [rows,setRows]=useState(null)
 const [more,setMore]=useState(false)
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 async function history(before){
  setBusy(true)
  setMessage('')
  try{
   const {data}=await api.get(path+'/stock-history',{params:{before}})
   setRows(previous=>before?[...previous,...data.data]:data.data)
   setMore(data.more)
  }catch{setMessage('Could not load stock changes. Try again.')}
  finally{setBusy(false)}
 }
 async function download(){
  setBusy(true)
  setMessage('')
  try{
   const lines=['sku,name,category,price,stock,variantGroup,variantLabel']
   let after
   do{
    const {data}=await api.get(path+'/catalogue-export',{params:{after}})
    for(const item of data.data){
     lines.push([item.sku,item.name,item.category,(item.priceMinor/100).toFixed(2),item.stock,item.variantGroup,item.variantLabel].map(cell).join(','))
    }
    after=data.more?data.data.at(-1)._id:null
   }while(after)
   const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}))
   const link=document.createElement('a')
   link.href=url
   link.download='inventory.csv'
   link.click()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
   setMessage('CSV prepared for '+(lines.length-1)+' products, including inactive items.')
  }catch{setMessage('Export failed. Please try again.')}
  finally{setBusy(false)}
 }
 return <section aria-label="Stock tools">
  <div className="store-actions">
   <button type="button" disabled={busy} onClick={()=>history()}>{rows?'Refresh history':'Stock history'}</button>
   <button type="button" disabled={busy} onClick={download}>Export inventory CSV</button>
  </div>
  <p role="status">{busy?'Loading inventory…':message}</p>
  {rows&&<div>
   <button type="button" onClick={()=>setRows(null)}>Hide history</button>
   {!rows.length&&<p>No stock changes recorded yet.</p>}
   {rows.map(row=><div className="store-order-line" key={row._id}>
    <span style={{overflowWrap:'anywhere'}}>{row.sku} · {row.event}<br/><small>{new Date(row.createdAt).toLocaleString('en-IN')}</small></span>
    <strong>{row.delta>0?'+':''}{row.delta} · {row.balance} left</strong>
   </div>)}
   {more&&<button type="button" disabled={busy} onClick={()=>history(rows.at(-1)._id)}>Show older changes</button>}
  </div>}
 </section>
}
