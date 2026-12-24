# Jeevotham Pai K — Interactive 3D Portfolio

An interactive Three.js & Vite portfolio website built for **Jeevotham Pai K** (AIML Engineer · Bangalore Institute of Technology), featuring a 3D point-cloud portrait intro, alternating dark/light wireframe rooms, custom 3D project dioramas, interactive 3D letter physics, and a theme-matched CV modal.

## Features

- **Dotted Name → Blast → 3D Portrait Intro**: Opens with `"JEEVOTHAM PAI K"` rendered in 3D particles above the pedestal, explodes outward into a particle cloud, and coalesces into a 3D stippled portrait with continuous **Particle Wave** motion.
- **Halftone Dot Wipe & Cipher Text Decode**: Transitions between timeline stops with a sweeping halftone dot-grid curtain, directional 3D turntable rotation, and cipher-style character decoding.
- **Interactive 3D Pedestal Letter Physics**: Hover over any 3D pedestal letter to trigger multi-axis wave motion; grab, drag, lift, and flick/throw letters across the stage onto the pedestal or floor with gravity, bounce, and tumbling rest—and click **`Reset letters`** to fly them back in reverse parabolic arcs.
- **Project Timeline & Custom 3D Dioramas**: Chronological GitHub project showcase ordered by upload date (`UNIXproject`, `wildfireprediction-`, `crowdfunding-`, `Text-to-SQL-`, `smart_KA_nyaya`, `reactjsassignment`, `Take-Home-Assignment-The-Untested-API`), each paired with a bespoke 3D point-cloud sculpture and floating 3D microchip tech tags.
- **Skills & Contact**: Dedicated `Skills` view grouped by domain (**AI / ML & NLP**, **Frontend & UI**, **Backend & Databases**, **Blockchain, Systems & Testing**) and `Now Contact` view featuring `JEEVOTHAMP@GMAIL.COM` on the pedestal with freely floating 3D banners (`GitHub`, `LinkedIn`, `Email`, `AIML`, `BIT`).
- **Theme-Matched CV Pop-Out**: Interactive Curriculum Vitae modal adapting automatically between dark and light room themes, complete with **Print / Save PDF** support.

## Tech Stack

- **3D / WebGL**: [Three.js](https://threejs.org/) (`WebGLRenderer`, custom `BufferGeometry` point clouds, extruded 3D typography, `Raycaster`)
- **Frontend**: Vanilla ES Modules, HTML5, CSS3 (`mix-blend-mode: difference` HUD, `JetBrains Mono`)
- **Build Tool**: [Vite](https://vitejs.dev/)

## Project Structure

```text
├── index.html                   # App shell, HUD, timeline rail & CV modal
├── public/
│   └── portrait-bust.png        # Isolated monochrome portrait for 3D point-cloud bust
└── src/
    ├── data/
    │   └── portfolio.js         # Profile, GitHub projects, upload dates, skills & CV data
    ├── scene/
    │   ├── CurvedText3D.js      # Procedural 3D extruded curved pedestal lettering
    │   ├── Dioramas.js          # Per-project 3D point-cloud sculptures & microchip tags
    │   ├── PointCloudBust.js    # Text-to-portrait blast & Particle Wave point-cloud bust
    │   └── PortfolioScene.js    # Three.js stage, lighting, physics & letter interactions
    ├── styles/
    │   └── main.css             # Responsive styling, themes, transitions & CV modal
    └── main.js                  # Timeline controller, halftone wipe, cipher decode & CV modal
```

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Connect

- **GitHub**: [github.com/jeevotham14](https://github.com/jeevotham14)
- **LinkedIn**: [linkedin.com/in/jeevotham-pai-k-9a5471297](https://www.linkedin.com/in/jeevotham-pai-k-9a5471297/)
- **Email**: [jeevothamp@gmail.com](mailto:jeevothamp@gmail.com)
