import { Link, Route, Routes } from 'react-router-dom'

function Home() {
  return (
    <main className="container">
      <nav className="nav">
        <Link className="brand" to="/">inkwell<span>.</span></Link>
        <div className="nav-links">
          <Link to="/login">Log in</Link>
          <Link className="button" to="/register">Get started</Link>
        </div>
      </nav>
      <section className="hero">
        <p className="eyebrow">A PLACE FOR IDEAS</p>
        <h1>Stories worth<br /><em>sharing.</em></h1>
        <p className="intro">A thoughtful space to write, discover, and share ideas. Your blog platform starts here.</p>
        <Link className="button" to="/register">Start writing <span aria-hidden="true">→</span></Link>
      </section>
      <footer>INKWELL · YOUR WORDS, YOUR SPACE</footer>
    </main>
  )
}

function Placeholder({ title }) {
  return (
    <main className="container simple-page">
      <Link className="brand" to="/">inkwell<span>.</span></Link>
      <h1>{title}</h1>
      <p>This page will be implemented in the next development stage.</p>
      <Link to="/">← Back home</Link>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Placeholder title="Welcome back." />} />
      <Route path="/register" element={<Placeholder title="Join Inkwell." />} />
      <Route path="*" element={<Placeholder title="Page not found." />} />
    </Routes>
  )
}
