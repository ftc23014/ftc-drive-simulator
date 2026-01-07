export class PreloaderUI {
    constructor(assetUrls, onComplete) {
        this.MODEL_URLS = assetUrls;
        this.assetUrls = Object.values(assetUrls);
        this.onComplete = onComplete;

        this.overlay = document.getElementById('preloader');
        this.statusText = document.getElementById('loader-status');
        this.progressBar = document.getElementById('loader-bar');
        this.downloadBtn = document.getElementById('btn-download-assets');

        this.cacheName = 'drive-sim-models-v1';
        this.assetsToCache = this.assetUrls;

        // Internal mapping for manual imports (Case-insensitive keyword matching)
        this.filenameMap = {
            'robot': this.MODEL_URLS.robot,
            'field': this.MODEL_URLS.field,
            'artifact': this.MODEL_URLS.artifact
        };

        this.setupFileInput();
    }

    setupFileInput() {
        this.fileInput = document.createElement('input');
        this.fileInput.type = 'file';
        this.fileInput.multiple = true;
        this.fileInput.accept = '.glb,.gltf';
        this.fileInput.style.display = 'none';
        this.fileInput.onchange = (e) => this.handleFileSelect(e.target.files);
        document.body.appendChild(this.fileInput);
    }

    async init() {
        const isCached = await this.checkCache();

        if (isCached) {
            this.statusText.innerText = 'Assets detected locally. Starting...';
            this.updateProgress(100);
            setTimeout(() => this.finish(), 800);
        } else {
            this.showSetupUI();
        }
    }

    showSetupUI() {
        this.statusText.innerHTML = `
            <div style="font-size: 18px; margin-bottom: 20px; color: #fff; font-weight: bold;">Asset Setup (850MB)</div>
            
            <div style="background: rgba(33, 150, 243, 0.1); border: 1px solid #2196F3; padding: 20px; border-radius: 8px; margin-bottom: 20px; max-width: 400px; margin: 0 auto 20px;">
                <div style="color: #2196F3; margin-bottom: 10px; font-weight: bold;">Option A: Auto-Setup (Fastest)</div>
                <div style="font-size: 13px; color: #aaa; margin-bottom: 15px;">Downloads Robot & Field into your browser storage once.</div>
                <button id="btn-auto-setup" style="background: #2196F3; padding: 12px 24px; border: none; border-radius: 4px; color: white; cursor: pointer; font-weight: bold; width: 100%;">START ONE-TIME DOWNLOAD</button>
            </div>

            <div style="font-size: 12px; color: #666; margin-bottom: 20px;">— OR —</div>

            <div style="background: rgba(76, 175, 80, 0.1); border: 1px solid #4CAF50; padding: 20px; border-radius: 8px; max-width: 400px; margin: 0 auto;">
                <div style="color: #4CAF50; margin-bottom: 10px; font-weight: bold;">Option B: Manual Import</div>
                <div style="font-size: 13px; color: #aaa; margin-bottom: 15px;">If download fails, select your local files here.</div>
                <button id="btn-local-import" style="background: #4CAF50; padding: 12px 24px; border: none; border-radius: 4px; color: white; cursor: pointer; font-weight: bold; width: 100%;">SELECT LOCAL FILES</button>
            </div>
        `;

        this.downloadBtn.style.display = 'none';

        document.getElementById('btn-auto-setup').onclick = () => this.startAutomatedDownload();
        document.getElementById('btn-local-import').onclick = () => this.fileInput.click();
    }

    async startAutomatedDownload() {
        this.statusText.innerHTML = `
            <div style="color: #2196F3; font-weight: bold; margin-bottom: 10px;">Syncing with Hugging Face...</div>
            <div id="setup-log" style="font-size: 12px; color: #888; margin-bottom: 10px;">Verifying connection...</div>
        `;
        const log = document.getElementById('setup-log');
        let successCount = 0;

        try {
            const cache = await caches.open(this.cacheName);
            const items = [
                { url: this.MODEL_URLS.robot, name: 'Robot (678MB)' },
                { url: this.MODEL_URLS.field, name: 'Field (165MB)' },
                { url: this.MODEL_URLS.artifact, name: 'Artifact (5MB)' }
            ];

            for (const item of items) {
                log.innerText = `Downloading ${item.name}... Please wait.`;

                // CRITICAL: Use cache: 'no-store' to bypass any broken service worker/interceptor caches
                const response = await fetch(item.url, {
                    cache: 'no-store',
                    mode: 'cors'
                });

                if (!response.ok) {
                    throw new Error(`Server returned ${response.status}. Naming might be incorrect.`);
                }

                // Store in our persistent Cache Storage
                await cache.put(item.url, response.clone());
                successCount++;
                this.updateProgress((successCount / 3) * 100);
            }

            log.innerText = 'Success! Assets are now persistent. Starting sim...';
            setTimeout(() => this.finish(), 1200);

        } catch (e) {
            console.error('Download Error:', e);
            this.statusText.innerHTML = `
                <div style="color: #ff5252; margin-bottom: 10px; font-weight: bold;">ERROR: ${e.message}</div>
                <div style="font-size: 13px; color: #fff; margin-bottom: 15px;">Hugging Face is returning 404 or blocking the fetch.</div>
                <button id="btn-back-to-setup" style="background: #4CAF50; padding: 12px 24px; border: none; border-radius: 4px; color: white; cursor: pointer; font-weight: bold;">USE MANUAL OPTION B</button>
                <div style="font-size: 11px; color:#aaa; margin-top:10px;">Tip: Clear browser cache or use files on your disk.</div>
            `;
            document.getElementById('btn-back-to-setup').onclick = () => this.showSetupUI();
        }
    }

    async handleFileSelect(files) {
        if (!files || files.length === 0) return;
        this.statusText.innerText = 'Processing local files...';

        let savedCount = 0;
        const totalToSave = 3;
        const alreadySaved = new Set();

        try {
            const cache = await caches.open(this.cacheName);
            for (const file of files) {
                const fileName = file.name.toLowerCase();
                let urlMatch = null;

                if (fileName.includes('robot') && !alreadySaved.has('robot')) {
                    urlMatch = 'robot';
                } else if (fileName.includes('field') && !alreadySaved.has('field')) {
                    urlMatch = 'field';
                } else if (fileName.includes('artifact') && !alreadySaved.has('artifact')) {
                    urlMatch = 'artifact';
                }

                if (urlMatch) {
                    const targetUrl = this.filenameMap[urlMatch];
                    const response = new Response(file);
                    await cache.put(targetUrl, response);
                    alreadySaved.add(urlMatch);
                    savedCount++;
                    this.updateProgress((savedCount / totalToSave) * 100);
                }
            }

            if (savedCount >= totalToSave) {
                this.statusText.innerText = `Success! All files saved. Starting...`;
                setTimeout(() => this.finish(), 1000);
            } else {
                this.statusText.innerHTML = `
                    <div style="color: #FFC107;">Imported ${savedCount}/${totalToSave} assets.</div>
                    <button id="btn-retry-import" style="background: #4CAF50; padding: 12px 24px; border: none; border-radius: 4px; color: white; cursor: pointer; margin-top:10px; font-weight:bold;">Select Remaining Files</button>
                    <div style="font-size: 11px; color:#888; margin-top:10px;">Missing: ${['robot', 'field', 'artifact'].filter(x => !alreadySaved.has(x)).join(', ')}</div>
                `;
                document.getElementById('btn-retry-import').onclick = () => this.fileInput.click();
            }
        } catch (e) {
            this.statusText.innerText = 'Error processing files.';
        }
    }

    async checkCache() {
        try {
            const cache = await caches.open(this.cacheName);
            for (const url of this.assetsToCache) {
                const response = await cache.match(url);
                if (!response) return false;
            }
            return true;
        } catch (e) { return false; }
    }

    updateProgress(percent) {
        this.progressBar.style.width = `${Math.min(percent, 100)}%`;
    }

    finish() {
        this.overlay.style.transition = 'opacity 0.5s ease';
        this.overlay.style.opacity = '0';
        setTimeout(() => {
            this.overlay.style.display = 'none';
            if (this.onComplete) this.onComplete();
        }, 500);
    }
}
