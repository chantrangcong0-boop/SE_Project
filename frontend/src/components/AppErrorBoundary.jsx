import { Component } from 'react'
import { ErrorState } from './AsyncState.jsx'

export class AppErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    if (this.props.page) {
      return <ErrorState title="Không thể hiển thị trang"
        message="Bạn có thể thử lại hoặc chọn trang khác trong menu."
        onRetry={() => this.setState({ failed: false })} />
    }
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
