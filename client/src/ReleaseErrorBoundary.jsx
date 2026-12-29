import { Component } from 'react'

export default class ReleaseErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main role="alert" style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,background:'#111827',color:'#f9fafb'}}>
        <section style={{maxWidth:460,width:'100%',padding:28,borderRadius:16,background:'#1f2937',textAlign:'center'}}>
          <h1 style={{fontSize:24,marginBottom:12}}>This page could not load</h1>
          <p style={{lineHeight:1.6,marginBottom:20}}>Growbhaya may have been updated or your connection interrupted. Reload the page to try again. Check your order history before repeating a purchase.</p>
          <button type="button" onClick={()=>window.location.reload()} style={{background:'#7c3aed',color:'#fff',border:0,borderRadius:10,padding:'12px 22px',cursor:'pointer'}}>Reload page</button>
        </section>
      </main>
    )
  }
}
