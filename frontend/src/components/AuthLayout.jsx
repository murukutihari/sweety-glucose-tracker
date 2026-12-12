import Brand from './Brand.jsx'

export default function AuthLayout({ children }) {
  return (
    <main className="auth-layout">
      <aside className="auth-illustration" aria-label="Sweety blood glucose tracker">
        <Brand />
        <div className="illustration-copy">
          <p>Personal health dashboard</p>
          <h2>Blood glucose tracker</h2>
        </div>
        <div className="illustration-graphic" aria-hidden="true">
          <div className="orbit orbit-inner" />
          <div className="orbit orbit-outer" />
          <div className="glucose-symbol"><span /></div>
          <div className="illustration-dot dot-one" />
          <div className="illustration-dot dot-two" />
          <div className="illustration-dot dot-three" />
        </div>
      </aside>
      <section className="auth-panel">{children}</section>
    </main>
  )
}
