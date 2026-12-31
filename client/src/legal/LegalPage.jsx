import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, TrendingUp, Mail } from 'lucide-react'
import config from '../src/config/siteConfig'
import { legalContact, supportMailto } from './content'
import LegalLinks from './LegalLinks'
import { marketingOrigin } from '../publicOrigin.mjs'

const contact = legalContact(import.meta.env, config.brand.supportEmail)

export default function LegalPage({ page, Theme }) {
  useEffect(() => {
    const previous = document.title
    document.title = page.title + ' | Growbhaya'
    window.scrollTo(0, 0)
    return () => { document.title = previous }
  }, [page.path, page.title])

  return (
    <div className="gb-legal">
      <link rel="canonical" href={marketingOrigin(window.location.origin) + page.path} />
      <header className="gb-legal-header">
        <div className="gb-legal-wrap gb-legal-header-inner">
          <Link className="gb-legal-brand" to="/"><TrendingUp size={26} aria-hidden="true" /> Growbhaya</Link>
          <div className="gb-legal-header-actions"><Link to="/"><ArrowLeft size={16} aria-hidden="true" /> Home</Link><Theme /></div>
        </div>
      </header>
      <div className="gb-legal-wrap gb-legal-layout">
        <aside className="gb-legal-sidebar"><LegalLinks /></aside>
        <main className="gb-legal-main">
          <h1>{page.title}</h1>
          <p className="gb-legal-intro">{page.intro}</p>
          {!contact.confirmed && <p className="gb-legal-notice">Policy preview: the operator identity, business address and support mailbox must be confirmed before official publication.</p>}
          <div className="gb-legal-article">
            {page.sections.map(([heading, body]) => (
              <section key={heading}><h2>{heading}</h2><p>{body}</p></section>
            ))}
            <section className="gb-legal-contact">
              <h2>Contact Growbhaya</h2>
              {contact.operator && <p>Operator: {contact.operator}</p>}
              {contact.address && <p>Business address: {contact.address}</p>}
              {contact.email ? <><a className="gb-legal-mail" href={supportMailto(contact.email, page.subject)}><Mail size={18} aria-hidden="true" /> {contact.email}</a>
                {!contact.confirmed && <p>Existing configured contact address; mailbox availability has not been confirmed.</p>}</> : <p>Support email has not been configured.</p>}
            </section>
            <section><h2>Related information</h2><LegalLinks paths={page.related} label="Related information" /></section>
          </div>
        </main>
      </div>
      <footer className="gb-legal-wrap gb-legal-footer"><span>© {new Date().getFullYear()} Growbhaya</span><LegalLinks /></footer>
    </div>
  )
}
