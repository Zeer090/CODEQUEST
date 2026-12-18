import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || String(error) };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full min-h-screen bg-[#0b0910] text-[#f6efe2] flex items-center justify-center p-4 text-center">
          <div className="rpg-panel max-w-md w-full p-5 space-y-3">
            <div className="text-sm font-pixel font-bold text-[#fde047]">
              ⚠️ TERJADI KESALAHAN TAMPILAN
            </div>
            <p className="text-xs font-mono text-rose-300 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rpg-btn rpg-btn-gold px-4 py-2 text-xs font-bold"
            >
              🔄 MUAT ULANG
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)
