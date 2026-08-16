import { registerWebModule, NativeModule } from 'expo';

class CallMonitorModule extends NativeModule<{}> {}

export default registerWebModule(CallMonitorModule, 'CallMonitorModule');
