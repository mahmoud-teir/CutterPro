<div align="center">

# <img src="https://readme-typing-svg.herokuapp.com?font=Inter&weight=700&size=45&pause=1000&color=3B82F6&center=true&vCenter=true&width=600&lines=Welcome+to+CutterPro;Precision+Vinyl+Cutting;Advanced+Skia+Canvas;Cross-Platform+App" alt="Typing SVG" />

<p align="center">
  <a href="#about-the-project"><img src="https://img.shields.io/badge/About-0A0E17?style=for-the-badge&logo=info&logoColor=white"/></a>
  <a href="#tools-and-tech-stuff-"><img src="https://img.shields.io/badge/Tech_Stack-0A0E17?style=for-the-badge&logo=react&logoColor=white"/></a>
  <a href="#quick-start"><img src="https://img.shields.io/badge/Quick_Start-0A0E17?style=for-the-badge&logo=rocket&logoColor=white"/></a>
</p>

<img src="https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExMjRwdHhoMWtveGdtZ2ZweTBweHpyaWMycnZhNm1yODRwdG5qcXQ3ZSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/qgQUggAC3Pfv687qPC/giphy.gif" width="400" alt="Aesthetic Tech GIF" />

</div>

---

## 1. About the Project 👨‍💻

CutterPro is a high-performance vinyl cutter and plotter application designed to deliver absolute precision for shape and line creation. It eliminates coordinate jitter and enables seamless freehand drawing through a state-of-the-art canvas rendering engine.

```yaml
project:
  name: "CutterPro"
  version: "1.0.0"
  core_engine: "React Native Skia"
  primary_goal: "Zero-latency precision coordinate tracking for plotting."
  
platforms:
  - Windows & macOS (via Electron)
  - iOS & Android (via Expo)
  - Web (via Metro)

hardware_support:
  - Bluetooth Plotters
  - WiFi Connected Vinyl Cutters

current_focus:
  - Stabilizing Canvas Coordinate Precision
  - Perfecting Dark/Light Theme UI Modes
  - Enhancing Freehand Path Anchoring
```

---

## 2. Tools and Tech Stuff 🧰

The infrastructure of CutterPro is built on a cutting-edge 2026 tech stack, prioritizing performance, type-safety, and rendering capabilities.

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg" width="50" height="50" alt="React" />
  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/typescript/typescript-original.svg" width="50" height="50" alt="TypeScript" />
  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/electron/electron-original.svg" width="50" height="50" alt="Electron" />
  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/sqlite/sqlite-original.svg" width="50" height="50" alt="SQLite" />
  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nodejs/nodejs-original.svg" width="50" height="50" alt="Node.js" />
  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/android/android-original.svg" width="50" height="50" alt="Android" />
  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/apple/apple-original.svg" width="50" height="50" alt="iOS" />
</p>

### The Stack:
* **Framework:** Expo (v56), React Native (0.85), React 19.2
* **Desktop Environment:** Electron (v42) 
* **Graphics Engine:** `@shopify/react-native-skia` (for 60fps rendering)
* **State Management:** Zustand
* **Icons:** Lucide React Native

---

## 3. Quick Start & Workflow 🚀

To maintain the clean, code-like aesthetic, here is the setup process in executable format:

```yaml
installation:
  1_install_dependencies: "npm install"
  2_start_mobile: "npm run start"
  3_start_desktop: "npm run desktop"

build_commands:
  desktop_dist: "npm run desktop:build"
  web_dist: "npm run web"

# Ensure to run desktop commands in a split terminal for the Electron wrapper to pick up the Metro bundler.
```

---

## 4. Hardware Integrations 📡

CutterPro requires native permissions to interact directly with Plotters. 
- **Bluetooth:** `BLUETOOTH_CONNECT`, `BLUETOOTH_SCAN` 
- **Local Network:** Used for WiFi enabled cutters.

> **Note:** When building for iOS, ensure `infoPlist` descriptions for `NSBluetoothAlwaysUsageDescription` are properly maintained.

<br/>
<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0A0E17&height=100&section=footer" />
</div>
