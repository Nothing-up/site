// The site's overlays, mounted once by the layout (and the page's agent bridge, lib/consoleAgent.ts):
//   - The site-wide confirm question (lib/ask.ts) as a ui-sdk Alert Dialog
//   - The shared notification ToastRegion (lib/toast.ts) with ToastProgress + pauseOnHover/pauseOnWindowBlur
import { useEffect } from 'react';
import { SharedOverlays } from '@nothingup/web-core/components/ui/overlays';
import { pageAgent } from '@/lib/consoleAgent';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Overlays() {
  // the page's agent bridge, made once at load so it sees every ui-sdk control from the start
  useEffect(() => { pageAgent(); }, []);
  return <SharedOverlays />;
}

export default withErrorBoundary(Overlays, 'Overlays');
