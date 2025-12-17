let isObservedTargetElement = false;

function observeTargetElement() {
    console.log("waiting for element...");
    const callback = (mutationsList, observer) => {
        for (const mutation of mutationsList) {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === 1) { 
                        if (node.matches('.leading-actions-wrapper')) {
                            insertButtonAndCamera(node);
                            observer.disconnect(); 
                            return;
                        }
                        const foundElements = node.querySelectorAll('.leading-actions-wrapper');
                        if (foundElements.length > 0) {
                            foundElements.forEach(element => {
                                insertButtonAndCamera(element);
                            });
                            observer.disconnect();
                            return;
                        }
                    }
                });
            }
        }
    };

    const observer = new MutationObserver(callback);
    const config = { 
        childList: true,
        subtree: true
    };

    observer.observe(document.body, config);
}

function insertButtonAndCamera(targetParent) {
    if(isObservedTargetElement) return;
    isObservedTargetElement = true;

    console.log("element found!");

    const imageUrl = chrome.runtime.getURL("images/photo_camera_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24.png");
    
    if (getComputedStyle(targetParent).position === 'static') {
        targetParent.style.position = 'relative';
    }

    targetParent.style.visibility = 'hidden';

    const styleId = "my-extension-style";
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            #ext-wrapper {
                display: inline-flex; width: 42px; height: 42px;
                justify-content: center; align-items: center;
                margin: 0; padding: 0; vertical-align: middle;
                opacity: 0;
                transition: opacity 0.8s ease;
            }
            .my-extension-btn {
                height: 42px; width: 42px; 
                display: flex; justify-content: center; align-items: center;
                background: none; border: none; padding: 0; cursor: pointer; outline: none;
                position: relative; border-radius: 50%; overflow: hidden;
                flex-shrink: 0; 
            }
            .my-extension-btn::before {
                content: ""; position: absolute; top: 0; left: 0; width: 100%; height: 100%;
                background-color: #2B2C2D; border-radius: 50%; z-index: 0;
                opacity: 0; transform: scale(0.6); transition: all 0s ease-out;
            }
            .my-extension-btn:hover::before { opacity: 1; transform: scale(1); }
            .my-extension-btn img { width: 24px; position: relative; z-index: 1; }
            
            #ext-camera-container {
                position: absolute; top: 15px; left: 0; right: 0; margin: auto; padding-bottom:15px;
                display: none; flex-direction: column; align-items: center; gap: 10px;
                width: 100%; z-index: 100; pointer-events: auto; border-bottom: solid 1px #393939ff;
                opacity: 0; transition: opacity 0.3s ease;
            }
            
            #ext-preview-box {
                width: 100%; height: 350px; 
                position: relative; 
                border-radius: 8px; 
                overflow: hidden;
                background: #000;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
                user-select: none;
                transition: border-radius 0.3s;
            }

            #ext-video-preview, #ext-photo-result {
                width: 100%; height: 100%; 
                object-fit: cover;
                position: absolute; top: 0; left: 0;
            }
            #ext-photo-result { display: none; z-index: 1; }
            #ext-video-preview { z-index: 0; }

            #ext-flash-overlay {
                position: absolute; top: 0; left: 0; width: 100%; height: 100%;
                background: #e0e0e0ff;
                z-index: 50;
                pointer-events: none;
                opacity: 0;
            }

            #ext-countdown-overlay {
                position: absolute; top: 0; left: 0; width: 100%; height: 100%;
                display: flex; justify-content: center; align-items: center;
                z-index: 40;
                pointer-events: none;
                font-family: sans-serif;
                font-size: 100px;
                font-weight: bold;
                color: white;
                text-shadow: 0 4px 10px rgba(0,0,0,0.5);
                opacity: 0;
            }
            .animate-count {
                animation: countFade 1s linear forwards;
            }
            @keyframes countFade {
                0% { opacity: 1; transform: scale(1); }
                70% { opacity: 0; transform: scale(1.3); }
                100% { opacity: 0; transform: scale(1.3); }
            }

            #ext-crop-box {
                position: absolute;
                box-sizing: border-box; 
                border: 1px solid #fff;
                box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5);
                z-index: 10;
                display: none;
                cursor: move;
                min-width: 25px; min-height: 25px;
            }

            .ext-crop-handle {
                position: absolute;
                width: 36px; height: 36px; 
                background: transparent;
                z-index: 11;
                display: flex; 
            }
            
            .ext-crop-handle::after {
                content: "";
                display: block;
                width: 16px; height: 16px;
                background-color: white;
                border-radius: 50%; 
            }

            .handle-nw { top: 0; left: 0; cursor: nw-resize; justify-content: flex-start; align-items: flex-start; }
            .handle-nw::after { border-top-left-radius: 0; margin: 2px; }
            .handle-ne { top: 0; right: 0; cursor: ne-resize; justify-content: flex-end; align-items: flex-start; }
            .handle-ne::after { border-top-right-radius: 0; margin: 2px; }
            .handle-sw { bottom: 0; left: 0; cursor: sw-resize; justify-content: flex-start; align-items: flex-end; }
            .handle-sw::after { border-bottom-left-radius: 0; margin: 2px; }
            .handle-se { bottom: 0; right: 0; cursor: se-resize; justify-content: flex-end; align-items: flex-end; }
            .handle-se::after { border-bottom-right-radius: 0; margin: 2px; }

            #ext-controls {
                display: flex; gap: 10px; width: 100%; justify-content: center;
            }
            .ext-action-btn {
                padding: 8px 16px; border: none; border-radius: 1000px; 
                cursor: pointer; font-size: 14px; color: white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                transition: background 0.2s;
                min-width: 80px; 
            }
            #ext-snap-btn { background: #AAC8F8; color: #234883; }
            #ext-snap-btn:hover { background: #8aa1c8ff; }
            
            #ext-timer-btn { background: #E0E0E0; color: #234883; }
            #ext-timer-btn:hover { background: #D0D0D0; }

            #ext-retake-btn { background: #1e1f20; border: solid 1px #8E918F; color: #AAC8F8; display: none; }
            #ext-retake-btn:hover { background: #26282aff; }
            #ext-send-btn { background: #AAC8F8; color: #234883; display: none; }
            #ext-send-btn:hover { background: #8aa1c8ff; }
        `;
        document.head.appendChild(style);
    }

    const uiDOM = `
        <div id="ext-wrapper">
            <button id="ext-toggle-btn" class="my-extension-btn">
                <img src="${imageUrl}" alt="Camera Icon">
            </button>

            <div id="ext-camera-container">
                <div id="ext-preview-box">
                    <video id="ext-video-preview" autoplay playsinline></video>
                    <img id="ext-photo-result" alt="撮影結果">
                    
                    <div id="ext-countdown-overlay"></div>
                    <div id="ext-flash-overlay"></div>

                    <div id="ext-crop-box">
                        <div class="ext-crop-handle handle-nw" data-dir="nw"></div>
                        <div class="ext-crop-handle handle-ne" data-dir="ne"></div>
                        <div class="ext-crop-handle handle-sw" data-dir="sw"></div>
                        <div class="ext-crop-handle handle-se" data-dir="se"></div>
                    </div>
                </div>

                <div id="ext-controls">
                    <button id="ext-snap-btn" class="ext-action-btn">撮影</button>
                    <button id="ext-timer-btn" class="ext-action-btn">タイマー</button>
                    
                    <button id="ext-retake-btn" class="ext-action-btn">再撮影</button>
                    <button id="ext-send-btn" class="ext-action-btn">添付</button>
                </div>
                
                <canvas id="ext-canvas" style="display:none;"></canvas>
            </div>
        </div>
    `;

    targetParent.insertAdjacentHTML('afterbegin', uiDOM); 

    const wrapper = document.getElementById('ext-wrapper');
    if (wrapper) {
        setTimeout(() => {
            wrapper.style.opacity = "1";
        }, 100);
    }

    targetParent.style.opacity = 0;
    targetParent.style.visibility = 'visible';
    setTimeout(() => {
        targetParent.style.transition = "opacity 0.15s ease-in-out";
        targetParent.style.opacity = 1;
    }, 500);

    const toggleButton = document.getElementById('ext-toggle-btn');
    const cameraContainer = document.getElementById('ext-camera-container');
    const previewBox = document.getElementById('ext-preview-box');
    const video = document.getElementById('ext-video-preview');
    const photo = document.getElementById('ext-photo-result');
    const cropBox = document.getElementById('ext-crop-box');
    const canvas = document.getElementById('ext-canvas');
    
    const flashOverlay = document.getElementById('ext-flash-overlay');
    const countdownOverlay = document.getElementById('ext-countdown-overlay');

    const snapButton = document.getElementById('ext-snap-btn');
    const timerButton = document.getElementById('ext-timer-btn'); 
    const retakeButton = document.getElementById('ext-retake-btn');
    const sendButton = document.getElementById('ext-send-btn');

    let isExpanded = false;
    let initialHeight = null;
    let localStream = null;

    let isDraggingBox = false;
    let isResizing = false;
    let resizeDir = "";
    let startX, startY;
    let startLeft, startTop, startW, startH;

    cropBox.addEventListener('mousedown', (e) => {
        if (e.target.classList.contains('ext-crop-handle')) {
            isResizing = true;
            resizeDir = e.target.dataset.dir;
        } else {
            isDraggingBox = true;
        }

        startX = e.clientX; startY = e.clientY;
        startLeft = cropBox.offsetLeft; startTop = cropBox.offsetTop;
        startW = cropBox.offsetWidth; startH = cropBox.offsetHeight;
        e.preventDefault(); e.stopPropagation();
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDraggingBox && !isResizing) return;
        const deltaX = e.clientX - startX; const deltaY = e.clientY - startY;
        const parentW = previewBox.offsetWidth; const parentH = previewBox.offsetHeight;

        if (isDraggingBox) {
            let newLeft = startLeft + deltaX; let newTop = startTop + deltaY;
            if (newLeft < 0) newLeft = 0; if (newTop < 0) newTop = 0;
            if (newLeft + startW > parentW) newLeft = parentW - startW;
            if (newTop + startH > parentH) newTop = parentH - startH;
            cropBox.style.left = newLeft + "px"; cropBox.style.top = newTop + "px";
        } 
        else if (isResizing) {
            let newW = startW; let newH = startH; let newL = startLeft; let newT = startTop;
            if (resizeDir.includes('e')) newW = startW + deltaX;
            if (resizeDir.includes('s')) newH = startH + deltaY;
            if (resizeDir.includes('w')) { newW = startW - deltaX; newL = startLeft + deltaX; }
            if (resizeDir.includes('n')) { newH = startH - deltaY; newT = startTop + deltaY; }
            if (newW < 50) { if (resizeDir.includes('w')) newL = startLeft + (startW - 50); newW = 50; }
            if (newH < 50) { if (resizeDir.includes('n')) newT = startTop + (startH - 50); newH = 50; }
            if (newL < 0) { newW += newL; newL = 0; } if (newT < 0) { newH += newT; newT = 0; }
            if (newL + newW > parentW) newW = parentW - newL;
            if (newT + newH > parentH) newH = parentH - newT;
            cropBox.style.width = newW + "px"; cropBox.style.height = newH + "px";
            cropBox.style.left = newL + "px"; cropBox.style.top = newT + "px";
        }
    });

    document.addEventListener('mouseup', () => { isDraggingBox = false; isResizing = false; });

    const startCamera = () => {
        video.style.display = "block";
        photo.style.display = "none";
        cropBox.style.display = "none";
        previewBox.style.borderRadius = "8px";
        
        snapButton.style.display = "block";
        timerButton.style.display = "block";
        retakeButton.style.display = "none";
        sendButton.style.display = "none";
        
        flashOverlay.style.opacity = 0;
        countdownOverlay.textContent = "";

        const originalBtnText = snapButton.textContent;
        snapButton.textContent = "起動中";
        snapButton.disabled = true;
        timerButton.disabled = true;

        let attemptCount = 0;
        const maxAttempts = 10;

        const tryGetUserMedia = () => {
            navigator.mediaDevices.getUserMedia({ video: true })
            .then(stream => {
                localStream = stream;
                video.srcObject = stream;
            
                snapButton.textContent = originalBtnText;
                snapButton.disabled = false;
                timerButton.disabled = false;
            })
            .catch(err => {
                if (attemptCount < maxAttempts) {
                    attemptCount++;
                    setTimeout(tryGetUserMedia, 1000);
                } else {
                    snapButton.textContent = originalBtnText;
                    snapButton.disabled = false;
                    timerButton.disabled = false;
                }
            });
        };

        navigator.mediaDevices.enumerateDevices()
            .then(() => tryGetUserMedia())
            .catch(() => tryGetUserMedia());
    };

    const stopCamera = () => {
        if (localStream) {
            localStream.getTracks().forEach(track => track.stop());
            localStream = null;
        }
        video.srcObject = null;
    };

    const takePicture = () => {
        if (!localStream) return;
        
        flashOverlay.style.transition = 'none';
        flashOverlay.style.opacity = '1';

        const context = canvas.getContext('2d');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        photo.src = canvas.toDataURL('image/png');
        
        video.style.display = "none";
        photo.style.display = "block";
        cropBox.style.display = "block";
        cropBox.style.width = "100%"; cropBox.style.height = "100%";
        cropBox.style.left = "0"; cropBox.style.top = "0";
        previewBox.style.borderRadius = "0px";
        snapButton.style.display = "none";
        timerButton.style.display = "none"; 
        retakeButton.style.display = "inline-block";
        sendButton.style.display = "inline-block";

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                flashOverlay.style.transition = 'opacity 0.3s ease-out';
                flashOverlay.style.opacity = '0';
            });
        });
    };

    if (toggleButton) {
        toggleButton.addEventListener('click', () => {
            if (initialHeight === null) initialHeight = targetParent.offsetHeight;
            targetParent.style.transition = "height 0.3s ease-in-out";

            if (isExpanded) {
                targetParent.style.height = initialHeight + "px";
                cameraContainer.style.opacity = "0";
                setTimeout(() => {
                    cameraContainer.style.display = "none";
                    stopCamera();
                }, 500);
                isExpanded = false;
            } else {
                if (targetParent.style.height === "" || targetParent.style.height === "auto") {
                    targetParent.style.height = initialHeight + "px";
                    targetParent.offsetHeight; 
                }
                targetParent.style.height = "480px"; 
                cameraContainer.style.display = "flex";
                setTimeout(() => {
                    cameraContainer.style.opacity = "1";
                    startCamera();
                }, 200);
                isExpanded = true;
            }
        });
    }

    if (snapButton) {
        snapButton.addEventListener('click', () => {
            takePicture();
        });
    }

    if (timerButton) {
        timerButton.addEventListener('click', () => {
            let count = 5;
            const originalText = timerButton.textContent;
            
            timerButton.disabled = true;
            snapButton.disabled = true;
            
            const runCountdown = (n) => {
                if (n > 0) {
                    countdownOverlay.textContent = n;
                    countdownOverlay.classList.remove('animate-count');
                    void countdownOverlay.offsetWidth;
                    countdownOverlay.classList.add('animate-count');

                    setTimeout(() => {
                        runCountdown(n - 1);
                    }, 1000);
                } else {
                    countdownOverlay.textContent = "";
                    timerButton.textContent = originalText;
                    timerButton.disabled = false;
                    snapButton.disabled = false;
                    
                    takePicture();
                }
            };

            runCountdown(count);
        });
    }

    if (retakeButton) {
        retakeButton.addEventListener('click', () => {
            photo.style.display = "none";
            cropBox.style.display = "none"; 
            video.style.display = "block";
            previewBox.style.borderRadius = "8px";
            
            flashOverlay.style.opacity = 0;
            countdownOverlay.textContent = "";

            snapButton.style.display = "block";
            timerButton.style.display = "block";
            retakeButton.style.display = "none";
            sendButton.style.display = "none";
        });
    }

    if (sendButton) {
        sendButton.addEventListener('click', () => {
            const imgW = canvas.width;
            const imgH = canvas.height;
            const boxW = previewBox.clientWidth;
            const boxH = previewBox.clientHeight;
            const imgRatio = imgW / imgH;
            const boxRatio = boxW / boxH;

            let renderW, renderH, offsetX, offsetY;

            if (boxRatio > imgRatio) {
                renderW = boxW;
                renderH = boxW / imgRatio;
                offsetX = 0;
                offsetY = (boxH - renderH) / 2; 
            } else {
                renderH = boxH;
                renderW = boxH * imgRatio;
                offsetY = 0;
                offsetX = (boxW - renderW) / 2;
            }

            const scale = renderW / imgW;
            const cropLeft = cropBox.offsetLeft;
            const cropTop = cropBox.offsetTop;
            const cropW = cropBox.offsetWidth;
            const cropH = cropBox.offsetHeight;

            let sourceX = (cropLeft - offsetX) / scale;
            let sourceY = (cropTop - offsetY) / scale;
            let sourceW = cropW / scale;
            let sourceH = cropH / scale;

            const cropCanvas = document.createElement('canvas');
            cropCanvas.width = sourceW;
            cropCanvas.height = sourceH;
            const cropCtx = cropCanvas.getContext('2d');

            cropCtx.drawImage(canvas, sourceX, sourceY, sourceW, sourceH, 0, 0, sourceW, sourceH);

            cropCanvas.toBlob(blob => {
                if (!blob) return;
                const item = new ClipboardItem({ "image/png": blob });
                navigator.clipboard.write([item]).catch(e => console.log(e));
                pasteBlobToInput(blob); 

                targetParent.style.height = initialHeight + "px";
                cameraContainer.style.opacity = "0";
                setTimeout(() => {
                    cameraContainer.style.display = "none";
                    stopCamera();
                }, 500);
                isExpanded = false;
            }, 'image/png');
        });
    }

    function pasteBlobToInput(blob) {
        const inputSelector = 'div[contenteditable="true"], textarea'; 
        const targetInput = document.querySelector(inputSelector);
        if (!targetInput) return;

        const hex = (Math.random() * 0x10000000000000).toString(16);
        const pngUUID = hex.padEnd(8, '0').substring(0, 8);
        
        const file = new File([blob], `${pngUUID}.png`, { type: "image/png" });
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        const pasteEvent = new ClipboardEvent('paste', {
            bubbles: true, cancelable: true, clipboardData: dataTransfer
        });
        targetInput.focus();
        targetInput.dispatchEvent(pasteEvent);
    }
}

console.log("extention ready.");

if (document.readyState === 'complete') {
    observeTargetElement();
} else {
    window.addEventListener('load', observeTargetElement);
}