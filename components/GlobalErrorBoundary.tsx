"use client";

import React from "react";

export default class GlobalErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', background: '#000', color: '#ff4444', fontFamily: 'monospace', minHeight: '100vh', zIndex: 9999, position: 'relative' }}>
          <h2 style={{ fontSize: '24px', marginBottom: '20px' }}>Something crashed the React application:</h2>
          <div style={{ background: '#111', padding: '20px', borderRadius: '8px', overflowX: 'auto' }}>
            <p style={{ fontWeight: 'bold', marginBottom: '10px' }}>{this.state.error?.name}: {this.state.error?.message}</p>
            <pre style={{ whiteSpace: 'pre-wrap', fontSize: '14px', lineHeight: '1.5' }}>{this.state.error?.stack}</pre>
          </div>
          <p style={{ marginTop: '20px', color: '#888' }}>Please copy this error and provide it so it can be fixed.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
