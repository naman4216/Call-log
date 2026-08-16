const { withAndroidManifest, AndroidConfig } = require('@expo/config-plugins');

module.exports = function withCallMonitor(config) {
  return withAndroidManifest(config, async (config) => {
    const androidManifest = config.modResults;
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);

    // Add service inside <application>
    if (!mainApplication.service) {
      mainApplication.service = [];
    }

    const serviceName = 'expo.modules.callmonitor.CallLogService';
    const hasService = mainApplication.service.some(
      (s) => s.$['android:name'] === serviceName
    );

    if (!hasService) {
      mainApplication.service.push({
        $: {
          'android:name': serviceName,
          'android:exported': 'false',
          'android:foregroundServiceType': 'dataSync'
        }
      });
    }

    // Add receiver inside <application>
    if (!mainApplication.receiver) {
      mainApplication.receiver = [];
    }

    const receiverName = 'expo.modules.callmonitor.CallStateReceiver';
    const hasReceiver = mainApplication.receiver.some(
      (r) => r.$['android:name'] === receiverName
    );

    if (!hasReceiver) {
      mainApplication.receiver.push({
        $: {
          'android:name': receiverName,
          'android:exported': 'true'
        },
        'intent-filter': [
          {
            action: [
              {
                $: {
                  'android:name': 'android.intent.action.PHONE_STATE'
                }
              }
            ]
          }
        ]
      });
    }

    return config;
  });
};
