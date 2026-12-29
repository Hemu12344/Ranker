import StorePaymentSettings from './StorePaymentSettings'
import './websiteCommerce.css'
const defaults={mode:'enquiry',supportEmail:'',delivery:'',refund:'',terms:'',privacy:''}
const choices=[['enquiry','Enquiries only','Customers contact you. No cart or payment setup.'],['manual','Orders without online payment','Customers use a cart; you arrange collection, delivery and payment.'],['online','Accept online payments','Customers pay directly into your own merchant account after approval.']]
export default function WebsiteCommerceSetup({p,edit,path,published}){
 const c={...defaults,...p.website?.commerce}
 if(!p.website?.enabled)return <StorePaymentSettings path={path} mode="enquiry" published={published}/>
 function field(key,value){edit({website:{...p.website,commerce:{...c,[key]:value}}})}
 return <section className="commerce-setup">
 <h2>How should customers buy?</h2><p>Choose what works for your business. You can change this later and publish again.</p>
 <div className="commerce-choices">{choices.map(([mode,title,desc])=><label className={'commerce-choice'+(c.mode===mode?' selected':'')} key={mode}><input type="radio" name="commerce-mode" checked={c.mode===mode} onChange={()=>field('mode',mode)}/><span><strong>{title}</strong><small>{desc}</small></span></label>)}</div>
 {c.mode!=='enquiry'&&<><h3>Public business policies</h3><p>{c.mode==='online'?'Required before publishing online checkout.':'Optional for manual orders; recommended before sharing your store.'} These are shown on your website. Enter your actual policies, not sample promises.</p>
 <label>Customer support email<input type="email" maxLength={254} value={c.supportEmail} onChange={e=>field('supportEmail',e.target.value)}/></label>
 {[['delivery','Delivery and fulfilment',1200],['refund','Cancellation, returns and refunds',1200],['terms','Terms and conditions',1800],['privacy','Privacy policy',1800]].map(([key,label,max])=><label key={key}>{label}<textarea rows={3} maxLength={max} value={c[key]} onChange={e=>field(key,e.target.value)}/></label>)}
 </>}
 <StorePaymentSettings path={path} mode={c.mode} published={published}/>
 </section>
}
