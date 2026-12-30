import './light.css'
import {SiteProvider} from './src/Site.jsx'
import './release.css'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import App from './App.jsx'
import ReleaseErrorBoundary from './ReleaseErrorBoundary.jsx'
import { AuthProvider } from './src/context/AuthContext.jsx'
import './index.css'
import './mobileWorkspace.css'

const preferredTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
document.documentElement.dataset.theme = localStorage.getItem('rank-theme') || preferredTheme
ReactDOM.createRoot(document.getElementById('root')).render(
<React.StrictMode>
<ReleaseErrorBoundary>
<BrowserRouter>
<AuthProvider>
<SiteProvider><App /></SiteProvider>
</AuthProvider>
</BrowserRouter>
</ReleaseErrorBoundary>
</React.StrictMode>,
)