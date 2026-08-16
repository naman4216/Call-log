import { NativeModule, requireNativeModule } from 'expo';

declare class CallMonitorModule extends NativeModule<{}> {}

export default requireNativeModule<CallMonitorModule>('CallMonitor');
