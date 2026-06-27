import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * This file is web-only and used to configure the root HTML for every web page during static rendering.
 * The contents of this function only run in Node.js environments and do not have access to the DOM or browser APIs.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />

        {/*
          Disable body scrolling on web. This makes ScrollView components work closer to how they do on native.
          However, body scrolling is often nice to have for mobile web. If you want to enable it, remove this line.
        */}
        <ScrollViewStyleReset />

        {/* Inject CanvasKit globally BEFORE React and Metro load to avoid Emscripten Metro Polyfill conflicts */}
        <script src="/canvaskit.js"></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                if (typeof CanvasKitInit !== 'undefined') {
                  CanvasKitInit({
                    locateFile: function(file) {
                      return '/' + file;
                    }
                  }).then(function(CK) {
                    window.CanvasKit = CK;
                    console.log('[CutterPro] CanvasKit loaded via global script!');
                  }).catch(function(err) {
                    console.error('[CutterPro] Global CanvasKit load error:', err);
                  });
                } else {
                  console.error('[CutterPro] CanvasKitInit is not defined');
                }
              })();
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
