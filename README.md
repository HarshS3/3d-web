# Cubics Festival - Interactive 3D Website

A Mood Indigo-style interactive 3D festival website built with React, Three.js, and React Three Fiber.

## 🎮 Features

- **Third-person character movement** (WASD controls)
- **Smooth camera follow** system
- **Animation system** (Idle/Walk based on movement)
- **Event interactions** (press E near events)
- **Interactive UI** overlay with modals
- **Low-poly optimized** for web performance

## 📁 Project Structure

```
cubics-festival-website/
├── public/
│   └── cubics-world-with-player.glb  ← Your Blender export goes here
├── src/
│   ├── components/
│   │   ├── Scene.jsx                  ← Main 3D scene container
│   │   ├── World.jsx                  ← Loads and renders GLB
│   │   ├── PlayerController.jsx       ← WASD movement & animations
│   │   ├── CameraController.jsx       ← Third-person camera follow
│   │   ├── EventInteraction.jsx       ← Event proximity detection
│   │   ├── UI.jsx                     ← UI overlay (instructions, modals)
│   │   └── UI.css                     ← UI styles
│   ├── App.jsx                        ← Main app component
│   ├── App.css                        ← App styles
│   └── main.jsx                       ← React entry point
├── index.html                         ← HTML template
├── vite.config.js                     ← Vite configuration
└── package.json                       ← Dependencies
```

## 🚀 Getting Started

### Prerequisites

- Node.js 16+ installed
- Your Blender-exported GLB file

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Place your GLB file:**
   - Copy `cubics-world-with-player.glb` to the `public/` folder
   - OR rename `basecsi.glb` to `cubics-world-with-player.glb` and move it to `public/`

3. **Start development server:**
```bash
npm run dev
```

The app will open at http://localhost:3000

### Sketchfab Embed Page

- A standalone embed page is available at: http://localhost:3000/pokemon.html
- It lives in [public/pokemon.html](public/pokemon.html) and can be deployed statically.

### Build for Production

```bash
npm run build
```

The production build will be in the `dist/` folder.

## 🎯 Controls

- **W** - Move forward
- **S** - Move backward
- **A** - Rotate left
- **D** - Rotate right
- **E** - Interact with events (when near)

## 📦 Dependencies

- **React 18** - UI library
- **Three.js 0.160** - 3D graphics library
- **@react-three/fiber 8.15** - React renderer for Three.js
- **@react-three/drei 9.92** - Helpers for React Three Fiber
- **Vite 5** - Build tool and dev server

## 🏗️ Architecture Overview

### Component Hierarchy

```
App
  └── Scene (main container)
      ├── Canvas (Three.js rendering)
      │   ├── World (loads GLB)
      │   ├── PlayerController (movement & animations)
      │   ├── CameraController (camera follow)
      │   └── EventInteraction (proximity detection)
      └── UI (React DOM overlay)
```

### How It Works

1. **World.jsx** loads the GLB file once and extracts:
   - Player_Armature (with Player mesh child)
   - Ground mesh
   - Event_1, Event_2, Event_3, Event_4 meshes
   - Animations (Anim_Idle, Anim_Walk)

2. **PlayerController.jsx** handles:
   - WASD keyboard input
   - Moving the Player_Armature (NOT the mesh directly)
   - Switching between Anim_Walk (moving) and Anim_Idle (stopped)
   - Emits position/rotation updates for camera/events

3. **CameraController.jsx**:
   - Follows player smoothly using lerp
   - Positions camera behind and above player
   - Looks at player (prevents clipping through ground)

4. **EventInteraction.jsx**:
   - Calculates distance between player and each Event
   - Shows "Press E to Enter" when within range (3 units)
   - Opens modal when E is pressed

5. **UI.jsx**:
   - Instructions panel (top-left)
   - Interaction prompt (center-bottom)
   - Event modals (full-screen overlay)

## 📝 GLB File Requirements

Your `cubics-world-with-player.glb` file should contain:

- **Ground** mesh (named exactly "Ground")
- **Event_1, Event_2, Event_3, Event_4** meshes (exact names)
- **Player_Armature** (armature) with **Player** (mesh) as child
- **Anim_Idle** animation (100 frames, loopable)
- **Anim_Walk** animation (32 frames, loopable, no root motion)

## 🐛 Troubleshooting

### GLB not loading
- Ensure file is in `public/` folder
- File must be named `cubics-world-with-player.glb`
- Check browser console for errors

### Player not moving
- Ensure Player_Armature exists in GLB
- Check that Player mesh is child of Player_Armature
- Verify animations are named correctly

### Camera not following
- Check player position updates are being emitted
- Verify CameraController is receiving position updates

### Events not interacting
- Ensure Event objects are named exactly: Event_1, Event_2, Event_3, Event_4
- Check that objects exist in the loaded scene
- Verify interaction distance (default: 3 units)

## 📚 Key Concepts Explained

### React Three Fiber (R3F)
R3F is a React renderer for Three.js. Instead of manually creating 3D objects with JavaScript, you use React components:

```jsx
<mesh position={[0, 0, 0]}>
  <boxGeometry args={[1, 1, 1]} />
  <meshStandardMaterial color="red" />
</mesh>
```

### useFrame Hook
`useFrame` runs every frame (60fps), allowing smooth animations:

```jsx
useFrame((state, delta) => {
  // This runs 60 times per second
  object.rotation.y += delta
})
```

### useGLTF Hook
`useGLTF` loads GLB/GLTF files and provides the scene, nodes, materials, and animations:

```jsx
const { scene, animations } = useGLTF('/model.glb')
```

### useAnimations Hook
`useAnimations` creates animation actions from GLB animations:

```jsx
const { actions, mixer } = useAnimations(animations, targetObject)
actions.Anim_Idle.play()
```

## 🎨 Customization

### Change Movement Speed
In `PlayerController.jsx`, modify `moveSpeed`:

```jsx
const moveSpeed = 3 // Change this value
```

### Change Interaction Distance
In `EventInteraction.jsx`, modify `interactionDistance`:

```jsx
const interactionDistance = 3 // Change this value
```

### Change Camera Distance
In `CameraController.jsx`, modify `cameraOffset`:

```jsx
const cameraOffset = new THREE.Vector3(0, 3, 8) // x, y, z
```

### Customize Event Names
In `EventInteraction.jsx`, modify `eventNames`:

```jsx
const eventNames = {
  Event_1: 'CP Battle',
  Event_2: 'Algo Wars',
  // ... customize names
}
```

## 📄 License

This project is for educational purposes.

## 🙏 Credits

Built following Mood Indigo IIT Bombay interactive website style.

---

**Ready to explore!** Place your GLB file in `public/` and run `npm run dev` to start your interactive 3D festival world!
