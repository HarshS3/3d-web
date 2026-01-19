import React from 'react'
import Scene from './components/Scene'
import './App.css'

/**
 * App Component - Main application component
 * 
 * This is the root component of our React app.
 * It renders the Scene component which contains our 3D world.
 */
function App() {
  return (
    <div className="app">
      <Scene />
    </div>
  )
}

export default App
