import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import {installUiScale} from './utils/uiScale.ts'

// 화면 크기 배율(루트 글꼴 크기)은 첫 렌더 전에 맞춘다.
installUiScale()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
