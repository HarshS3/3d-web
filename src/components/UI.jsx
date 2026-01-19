import React from 'react'
import './UI.css'

/**
 * UI Component - Overlay UI layer
 * 
 * This component provides:
 * - Instructions (WASD + Mouse)
 * - "Press E to Enter" message when near events
 * - Event modal when interacting with events
 * 
 * This is a normal React DOM component (NOT 3D), overlaying the Canvas.
 * 
 * Props:
 * - nearbyEvent: Event name if player is near an event (null otherwise)
 * - activeModal: Currently open event modal (null if none)
 * - onCloseModal: Callback to close modal
 */
function UI({ nearbyEvent, activeModal, onCloseModal }) {
  return (
    <div className="ui-overlay">
      {/* Background HUD effects (visual only) */}
      <div className="ui-bg" />

      {/* Top bar */}
      <header className="ui-topbar">
        <div className="ui-brand">
          <div className="ui-logo" aria-hidden="true" />
          <div>
            <div className="ui-title">Cubics Festival</div>
            <div className="ui-subtitle">Neon world · interactive events</div>
          </div>
        </div>

        <nav className="ui-nav">
          <button className="ui-nav-btn" type="button">Events</button>
          <button className="ui-nav-btn" type="button">Schedule</button>
          <button className="ui-nav-btn ui-nav-cta" type="button">Register</button>
        </nav>
      </header>

      {/* Controls dock */}
      <aside className="ui-dock">
        <div className="ui-panel">
          <div className="ui-panel-title">Controls</div>
          <div className="ui-panel-note">Left click: lock mouse · Esc: unlock</div>

          <div className="ui-controls">
            <div className="ui-control">
              <span className="key">W</span>
              <span>Forward</span>
            </div>
            <div className="ui-control">
              <span className="key">S</span>
              <span>Back</span>
            </div>
            <div className="ui-control">
              <span className="key">A</span>
              <span>Strafe Left</span>
            </div>
            <div className="ui-control">
              <span className="key">D</span>
              <span>Strafe Right</span>
            </div>
            <div className="ui-control">
              <span className="key">Mouse</span>
              <span>Look</span>
            </div>
            <div className="ui-control">
              <span className="key">Right Click</span>
              <span>Move To</span>
            </div>
            <div className="ui-control">
              <span className="key">E</span>
              <span>Enter Event</span>
            </div>
          </div>
        </div>

        <div className="ui-panel ui-panel-compact">
          <div className="ui-panel-title">Status</div>
          <div className="ui-status-row">
            <span className="ui-status-pill">Bloom</span>
            <span className="ui-status-pill ui-status-pill-alt">Portals</span>
            {nearbyEvent ? (
              <span className="ui-status-pill ui-status-pill-live">Near: {nearbyEvent}</span>
            ) : (
              <span className="ui-status-pill">Explore</span>
            )}
          </div>
        </div>
      </aside>
      
      {/* "Press E to Enter" message - shows when near an event */}
      {nearbyEvent && (
        <div className="interaction-prompt">
          <span className="interaction-glow" aria-hidden="true" />
          <div className="interaction-text">
            <span className="interaction-verb">Enter</span>
            <span className="interaction-name">{nearbyEvent}</span>
          </div>
          <div className="interaction-key">
            <span className="interaction-label">Press</span>
            <span className="key">E</span>
          </div>
        </div>
      )}
      
      {/* Event Modal - shows when player interacts with event */}
      {activeModal && (
        <div className="modal-overlay" onClick={onCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={onCloseModal}>×</button>
            <div className="modal-head">
              <div className="modal-eyebrow">Event Portal</div>
              <h2>{activeModal}</h2>
              <div className="modal-sub">Step in, explore the details, and register.</div>
            </div>

            <div className="modal-body">
              <div className="modal-grid">
                <div className="modal-card">
                  <div className="modal-card-title">About</div>
                  <div className="modal-card-text">
                    This is a placeholder section for {activeModal}. Add rules, team size,
                    rounds, prizes, and timing here.
                  </div>
                </div>

                <div className="modal-card">
                  <div className="modal-card-title">Quick Actions</div>
                  <div className="modal-actions">
                    <button className="modal-button modal-button-primary" type="button">Register</button>
                    <button className="modal-button" type="button">View Schedule</button>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="modal-link" type="button" onClick={onCloseModal}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default UI
