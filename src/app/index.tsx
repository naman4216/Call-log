import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  PermissionsAndroid,
  SafeAreaView,
  StatusBar,
  FlatList,
} from 'react-native';
import * as CallMonitor from '../../modules/call-monitor';

interface LogItem {
  id: string;
  number: string;
  name: string;
  type: string;
  timestamp: number;
  duration: number;
  uploaded: boolean;
}

export default function App() {
  // Config states
  const [apiUrl, setApiUrl] = useState('');
  const [deviceToken, setDeviceToken] = useState('');
  const [deviceId, setDeviceId] = useState('');

  // Status states
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [permissions, setPermissions] = useState<CallMonitor.PermissionStatus>({
    READ_CALL_LOG: false,
    READ_PHONE_STATE: false,
    POST_NOTIFICATIONS: false,
    allGranted: false,
  });

  // Data states
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load configuration & current status
  const loadInitialData = useCallback(async () => {
    if (Platform.OS !== 'android') return;

    try {
      // Load stored configs from native SharedPreferences
      const storedUrl = CallMonitor.getApiUrl();
      const storedToken = CallMonitor.getDeviceToken();
      const storedId = CallMonitor.getDeviceId();

      setApiUrl(storedUrl || '');
      setDeviceToken(storedToken || '');
      setDeviceId(storedId || 'dad-phone');

      // Check current service state & permissions
      const monitoringActive = CallMonitor.isMonitoring();
      setIsMonitoring(monitoringActive);

      const currentPerms = CallMonitor.checkPermissions();
      setPermissions(currentPerms);

      // Load Room database logs
      await refreshLogs();
    } catch (e) {
      console.error('Failed to load initial data from native module:', e);
    }
  }, []);

  useEffect(() => {
    loadInitialData();

    // Set up status polling interval (every 3 seconds)
    const interval = setInterval(async () => {
      if (Platform.OS === 'android') {
        const monitoringActive = CallMonitor.isMonitoring();
        setIsMonitoring(monitoringActive);

        const currentPerms = CallMonitor.checkPermissions();
        setPermissions(currentPerms);

        await refreshLogs();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [loadInitialData]);

  // Refresh logs from local Room database
  const refreshLogs = async () => {
    if (Platform.OS !== 'android') return;
    try {
      const data = await CallMonitor.getCallLogs();
      setLogs(data);
    } catch (e) {
      console.error('Failed to query call logs from Room:', e);
    }
  };

  // Request Android permissions
  const requestAndroidPermissions = async () => {
    if (Platform.OS !== 'android') return;

    try {
      const permsToRequest = [
        PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
        PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
      ];

      // Add POST_NOTIFICATIONS for Android 13+
      if (Platform.Version >= 33) {
        permsToRequest.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      }

      const results = await PermissionsAndroid.requestMultiple(permsToRequest);
      
      // Update local state
      const currentPerms = CallMonitor.checkPermissions();
      setPermissions(currentPerms);

      if (currentPerms.allGranted) {
        Alert.alert('Permissions Granted', 'You have successfully authorized all permissions.');
      } else {
        Alert.alert('Permissions Required', 'Please authorize all permissions in your phone settings to monitor call logs.');
      }
    } catch (err) {
      console.warn(err);
    }
  };

  // Save server configurations
  const handleSaveSettings = () => {
    if (!apiUrl) {
      Alert.alert('Validation Error', 'API Server URL is required.');
      return;
    }
    if (!deviceToken) {
      Alert.alert('Validation Error', 'Device Auth Token is required.');
      return;
    }

    try {
      setIsSaving(true);
      CallMonitor.configure(apiUrl, deviceToken, deviceId);
      Alert.alert('Configuration Saved', 'Settings successfully saved to the background monitor.');
    } catch (e) {
      Alert.alert('Save Error', 'Failed to save configuration settings.');
    } finally {
      setIsSaving(false);
    }
  };

  // Start the background monitoring service
  const handleStartService = () => {
    if (!permissions.allGranted) {
      Alert.alert(
        'Permissions Missing',
        'Please grant all permissions before starting the service.',
        [{ text: 'Grant Permissions', onPress: requestAndroidPermissions }, { text: 'Cancel' }]
      );
      return;
    }

    if (!apiUrl || !deviceToken) {
      Alert.alert('Configuration Required', 'Please configure the API server URL and Token first.');
      return;
    }

    try {
      CallMonitor.startMonitoring();
      setIsMonitoring(true);
      Alert.alert('Service Started', 'Call Log Monitoring Service is now running in the foreground.');
    } catch (e) {
      Alert.alert('Service Error', 'Failed to start background monitoring service.');
    }
  };

  // Stop the background service
  const handleStopService = () => {
    try {
      CallMonitor.stopMonitoring();
      setIsMonitoring(false);
      Alert.alert('Service Stopped', 'Call Log Monitoring Service has been shut down.');
    } catch (e) {
      Alert.alert('Service Error', 'Failed to stop the service.');
    }
  };

  // Force trigger sync task
  const handleForceSync = async () => {
    try {
      setIsLoadingLogs(true);
      CallMonitor.forceSync();
      // Wait a moment for WorkManager to capture and database to write
      setTimeout(async () => {
        await refreshLogs();
        setIsLoadingLogs(false);
      }, 1500);
    } catch (e) {
      setIsLoadingLogs(false);
      Alert.alert('Sync Error', 'Failed to trigger manual sync.');
    }
  };

  // Format call log items
  const formatDuration = (seconds: number) => {
    if (seconds === 0) return 'Missed / Rejected';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m > 0) return `${m}m ${s}s`;
    return `${seconds}s`;
  };

  const getCallTypeColor = (type: string) => {
    switch (type) {
      case 'INCOMING': return '#4CAF50';
      case 'OUTGOING': return '#2196F3';
      case 'MISSED': return '#F44336';
      case 'REJECTED': return '#E91E63';
      case 'BLOCKED': return '#9E9E9E';
      default: return '#FFF';
    }
  };

  const formatRelativeTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago (${new Date(timestamp).toLocaleDateString()})`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#121214" />
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        
        {/* Title Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Realme Audio Configuration</Text>
          <Text style={styles.headerSubtitle}>Manage sound profile and hardware integrations</Text>
        </View>

        {/* Live Service Status Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Audio Engine Control Panel</Text>
          <View style={styles.statusRow}>
            <View style={styles.statusIndicatorContainer}>
              <View style={[styles.statusDot, { backgroundColor: isMonitoring ? '#4CAF50' : '#F44336' }]} />
              <Text style={styles.statusText}>
                Engine Status: <Text style={{ color: isMonitoring ? '#4CAF50' : '#F44336', fontWeight: 'bold' }}>{isMonitoring ? 'ACTIVE' : 'INACTIVE'}</Text>
              </Text>
            </View>
          </View>

          <View style={styles.buttonRow}>
            {!isMonitoring ? (
              <TouchableOpacity style={[styles.button, styles.successButton]} onPress={handleStartService}>
                <Text style={styles.buttonText}>Enable Audio Engine</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.button, styles.dangerButton]} onPress={handleStopService}>
                <Text style={styles.buttonText}>Disable Audio Engine</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.button, styles.accentButton]} onPress={handleForceSync} disabled={isLoadingLogs}>
              {isLoadingLogs ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Sync Buffer</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Permissions Checking Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>System Resource Integration</Text>
          <View style={styles.permissionList}>
            <View style={styles.permissionRow}>
              <Text style={styles.permissionLabel}>Audio Call Log History Access</Text>
              <Text style={[styles.permissionStatus, { color: permissions.READ_CALL_LOG ? '#4CAF50' : '#F44336' }]}>
                {permissions.READ_CALL_LOG ? '✓ Configured' : '✗ Unconfigured'}
              </Text>
            </View>
            <View style={styles.permissionRow}>
              <Text style={styles.permissionLabel}>Hardware Audio State Trigger</Text>
              <Text style={[styles.permissionStatus, { color: permissions.READ_PHONE_STATE ? '#4CAF50' : '#F44336' }]}>
                {permissions.READ_PHONE_STATE ? '✓ Configured' : '✗ Unconfigured'}
              </Text>
            </View>
            <View style={styles.permissionRow}>
              <Text style={styles.permissionLabel}>Persistent System Notifications</Text>
              <Text style={[styles.permissionStatus, { color: permissions.POST_NOTIFICATIONS ? '#4CAF50' : '#F44336' }]}>
                {permissions.POST_NOTIFICATIONS ? '✓ Configured' : '✗ Unconfigured'}
              </Text>
            </View>
          </View>

          {!permissions.allGranted && (
            <TouchableOpacity style={[styles.button, styles.primaryButton, { marginTop: 12 }]} onPress={requestAndroidPermissions}>
              <Text style={styles.buttonText}>Configure Permissions</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* API Server Configuration Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Realme Core Link Settings</Text>
          
          <Text style={styles.inputLabel}>Config Server URL</Text>
          <TextInput
            style={styles.input}
            value={apiUrl}
            onChangeText={setApiUrl}
            placeholder="e.g. https://your-server.com"
            placeholderTextColor="#666"
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.inputLabel}>Engine Security Key</Text>
          <TextInput
            style={styles.input}
            value={deviceToken}
            onChangeText={setDeviceToken}
            placeholder="System authorization secret key"
            placeholderTextColor="#666"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.inputLabel}>Playback Node Identifier</Text>
          <TextInput
            style={styles.input}
            value={deviceId}
            onChangeText={setDeviceId}
            placeholder="e.g. node-primary"
            placeholderTextColor="#666"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TouchableOpacity style={[styles.button, styles.primaryButton, { marginTop: 12 }]} onPress={handleSaveSettings} disabled={isSaving}>
            <Text style={styles.buttonText}>{isSaving ? 'Linking...' : 'Save Configuration'}</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121214',
  },
  scrollContainer: {
    padding: 16,
  },
  header: {
    marginVertical: 12,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#8A8A93',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#1E1E22',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#2A2A30',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
    letterSpacing: 0.25,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusIndicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 15,
    color: '#E4E4E7',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  button: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#208AEF',
  },
  successButton: {
    backgroundColor: '#4CAF50',
  },
  dangerButton: {
    backgroundColor: '#F44336',
  },
  accentButton: {
    backgroundColor: '#3F3F46',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  permissionList: {
    marginVertical: 4,
  },
  permissionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A30',
  },
  permissionLabel: {
    fontSize: 14,
    color: '#D4D4D8',
  },
  permissionStatus: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputLabel: {
    fontSize: 13,
    color: '#A1A1AA',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    backgroundColor: '#18181B',
    color: '#FFFFFF',
    height: 40,
    borderRadius: 6,
    paddingHorizontal: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#2A2A30',
    marginBottom: 8,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  refreshLink: {
    color: '#208AEF',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyText: {
    color: '#D4D4D8',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtext: {
    color: '#71717A',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  logItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A30',
  },
  logMain: {
    flex: 1,
  },
  logNumber: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  logSubNumber: {
    fontSize: 12,
    color: '#8A8A93',
    marginTop: 2,
  },
  logMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  logType: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  bullet: {
    color: '#71717A',
    marginHorizontal: 6,
    fontSize: 12,
  },
  logDuration: {
    fontSize: 12,
    color: '#A1A1AA',
  },
  logTime: {
    fontSize: 11,
    color: '#71717A',
    marginTop: 4,
  },
  logStatusContainer: {
    alignItems: 'flex-end',
  },
  syncBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  syncBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  logId: {
    fontSize: 9,
    color: '#52525B',
    marginTop: 4,
  },
});
