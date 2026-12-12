import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { Dashboard } from '../shared/Dashboard'
import { demo } from './source'
createRoot(document.getElementById('root')!).render(createElement(Dashboard, { source: demo }))
