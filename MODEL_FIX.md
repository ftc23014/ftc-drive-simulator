# Quick Fix: Compress Your Models

Your models are too large for direct Vercel upload:
- `DECODE Robot.glb` = **646 MB** (Vercel limit: 100 MB)
- `DECODE Field.gltf` = **156 MB** (Vercel limit: 100 MB)

## Solution: Use External Model Hosting

### Option 1: Google Drive (Fastest)
1. Upload models to Google Drive
2. Make them publicly accessible
3. Get direct download links
4. Update `AssetLoader.js` to load from those URLs

### Option 2: Compress Models (Best)
Use glTF-Pipeline to compress:

```bash
npm install -g gltf-pipeline

# Compress Robot (will create DECODE-Robot-compressed.glb)
gltf-pipeline -i "public/DECODE Robot.glb" -o "public/DECODE-Robot-compressed.glb" -d

# Compress Field
gltf-pipeline -i "public/DECODE Field.gltf" -o "public/DECODE-Field-compressed.gltf" -d
```

Target: Get them under 100 MB each.

### Option 3: Split into Smaller Files
Break models into separate parts (body, wheels, field tiles, etc.)

**Which option do you want to try?**

If you have the original source files (Blender/CAD), I can guide you on optimizing mesh complexity.
