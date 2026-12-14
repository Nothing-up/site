// ECharts lazy loader (canonical source in @nothingup/web-core/lib/echarts),
// wired with site's accessible chartText summary hook.
import { setChartOptionHook } from '@nothingup/web-core/lib/echarts';
import { chartText } from './chartText';

setChartOptionHook(chartText);

export * from '@nothingup/web-core/lib/echarts';
