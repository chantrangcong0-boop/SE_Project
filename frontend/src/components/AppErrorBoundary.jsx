import { Component } from 'react'

export class AppErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="page-container">
        <section className="content-card" role="alert">
          <h1>Không thể hiển thị trang</h1>
          <p>Vui lòng tải lại ứng dụng để tiếp tục.</p>
          <button className="button button--primary" type="button" onClick={() => window.location.reload()}>Tải lại</button>
        </section>
      </main>
    )
  }
}
