import { NavLink } from 'react-router-dom'
import { legalPages } from './content'
import './legal.css'

export default function LegalLinks({ paths, label = 'Legal and support' }) {
  const pages = paths ? legalPages.filter(page => paths.includes(page.path)) : legalPages
  return (
    <nav className="gb-legal-links" aria-label={label}>
      {pages.map(page => <NavLink key={page.path} to={page.path} end>{page.title}</NavLink>)}
    </nav>
  )
}
