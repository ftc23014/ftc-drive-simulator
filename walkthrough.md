# FTC Drive Simulator - Walkthrough

Your custom web-based FTC simulator is ready! It features a direct port of your Java `SimpleMecanum` physics, "High Score" game mode, and custom camera views.

## 🚀 How to Run

1.  Open a terminal in the project folder: `C:\Users\abhis\Drive_Sim`
2.  Run the development server:
    ```bash
    npm run dev
    ```
3.  Open the link shown (usually `http://localhost:5173`) in your browser.
4.  **Connect your Gamepad** and press a button to wake it up.

## 🎮 Controls

The controls are mapped to match your `MainTeleOp.java`:

-   **Left Stick**: Drive (Forward/Strafe)
-   **Right Stick X**: Turn
-   **Y Button (Hold)**: Slow Mode (40% speed)
-   **X Button**: Toggle Field Oriented Drive
-   **RT (Right Trigger)**: Intake (Collect balls)
-   **A Button**: Shoot (Only works when in "Shoot Zone" > 1.0m X)

## 🔧 Physics Tuning

A tuning panel is available in the top right corner. You can adjust these values live to match the "feel" of your real robot:
-   `DRIVE_GAIN`, `STRAFE_GAIN`, `ROTATION_GAIN`
-   `Smoothing` (Filter Alpha)
-   `Slew Rate`

## 📏 Sizing & Reference

-   **Reference Box**: A white wireframe box (17"x17"x18") is displayed at the position you requested.
-   **Robot Sizing**: Use the "Robot Size" folder in the tuning panel to adjust the robot's dimensions (Width, Height, Depth) in inches.
-   **Position**: The robot now starts at the position shown in your screenshot.

## 📦 Importing Your CAD

Currently, the simulator uses a Red Box for the robot and a Grid for the field. To use your real CAD:

1.  **Export** your Robot and Field models as **.glb** or **.gltf** files (e.g., from Fusion 360 or Blender).
2.  **Name them**: `robot.glb` and `field.glb`.
3.  **Place them** in the `public/assets/` folder.
4.  **Reload** the page. The simulator will automatically load them instead of the placeholders.

## 🎥 Camera

-   **Default View**: Left side of the field, 1 meter back, 1 meter up (as requested).
-   **Orbit**: Use your mouse (Left Click + Drag) to rotate the view around.

## ✅ Verification

Here is a recording of the new features in action:

![Verification of Sizing and Box](/C:/Users/abhis/.gemini/antigravity/brain/d893f0ff-66b8-4bb7-b7e3-cf00878f6666/verify_sizing_and_box_1764067407244.webp)
