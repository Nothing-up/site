// The site's overlays, mounted once by the layout:
//   - The site-wide confirm question (lib/ask.ts) as a ui-sdk Alert Dialog
//   - The shared notification ToastRegion (lib/toast.ts) with ToastProgress + pauseOnHover/pauseOnWindowBlur
// Note: the page agent bridge (lib/consoleAgent.ts) is lazily booted by ChatConsole once chat opens,
// keeping @ui-sdk/react/agent out of every static page's eager bundle.
import { SharedOverlays } from '@nothingup/web-core/components/ui/overlays';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Overlays() {
  return <SharedOverlays />;
}

export default withErrorBoundary(Overlays, 'Overlays');
