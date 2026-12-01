import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
    const disposable = vscode.commands.registerCommand('my-extension.asciiVideo', () => {
        const panel = vscode.window.createWebviewPanel(
            'asciiVideoPlayer',
            'ASCII Video Player',
            vscode.ViewColumn.One,
            {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')]
            }
        );

        const scriptUri = panel.webview.asWebviewUri(
            vscode.Uri.joinPath(context.extensionUri, 'media', 'main.js')
        );

        panel.webview.html = getWebviewContent(panel.webview, scriptUri);
    });

    context.subscriptions.push(disposable);
}

function getWebviewContent(webview: vscode.Webview, scriptUri: vscode.Uri): string {
    const csp = [
        `default-src 'none'`,
        `script-src ${webview.cspSource}`,
        `style-src ${webview.cspSource} 'unsafe-inline'`,
        `img-src ${webview.cspSource} data: blob:`,
        `media-src ${webview.cspSource} blob: data:`,
        `font-src ${webview.cspSource}`
    ].join('; ');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ASCII Video Player</title>
  <style>
    body { background:#000; color:#ccc; font-family:sans-serif; margin:0; padding:8px; }
    #controls { display:flex; gap:8px; align-items:center; margin-bottom:8px; }
    #video { position: fixed; left: -10000px; top: 0; width: 2px; height: 2px; opacity: 0; pointer-events: none; }
    #asciiCanvas { display: block; background: #000; image-rendering: pixelated; }
  </style>
</head>
<body>
  <div id="controls">
    <input type="file" id="videoFile" accept="video/*">
    <button id="playBtn">Play</button>
    <button id="pauseBtn">Pause</button>
  </div>
  <video id="video" playsinline></video>
  <canvas id="asciiCanvas"></canvas>
  <pre id="asciiPre"></pre>
  <script src="${scriptUri}"></script>
</body>
</html>`;
}