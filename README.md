# FTC Drive Simulator

A realistic drive simulator for the FIRST Tech Challenge DECODE game, designed for driver practice.

## Features

- **Realistic Mecanum Drive Physics**: Accurate simulation of FTC robot movement
- **Auto-Intake System**: Manual intake control with left trigger
- **Cycle Timing**: Track and optimize your cycle times
- **Gamepad Support**: Full DualSense/Xbox controller support
- **Scoring System**: Realistic scoring mechanics with 3-ball cycles

## Setup

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

## Controls

- **Left Stick**: Strafe (X/Y movement)
- **Right Stick X**: Rotation
- **Left Trigger (LT)**: Intake balls
- **Right Trigger (RT)**: Shoot balls (when in zone)

## Deployment

This project is optimized for Vercel deployment:

1. Push to GitHub
2. Import project in Vercel
3. Deploy automatically

## Tech Stack

- Three.js for 3D rendering
- Cannon-es for physics
- Vite for bundling
