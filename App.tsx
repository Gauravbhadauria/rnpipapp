import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Video from 'react-native-video'; // ← no VideoRef type import

const VIDEO_SOURCE =
  Platform.OS === 'ios'
    ? {
        uri: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_ts/master.m3u8',
        type: 'm3u8',
      }
    : {
        uri: 'https://raw.githubusercontent.com/bower-media-samples/big-buck-bunny-1080p-60fps-30s/master/video.mp4',
        type: 'mp4',
      };

function App() {
  const videoRef = useRef(null); // ← no generic type
  const loadedRef = useRef(false);
  const pendingPipRef = useRef(false);
  const pipTimeoutsRef = useRef([]); // ← no generic type

  const [paused, setPaused] = useState(true);
  const [pipActive, setPipActive] = useState(false);
  const [status, setStatus] = useState('Ready');

  const clearPipTimeouts = useCallback(() => {
    pipTimeoutsRef.current.forEach(clearTimeout);
    pipTimeoutsRef.current = [];
  }, []);

  const requestPip = useCallback(() => {
    pendingPipRef.current = false;
    clearPipTimeouts();
    setStatus('Starting PiP...');
    const delays = Platform.OS === 'ios' ? [250, 700, 1200, 1800] : [400];
    pipTimeoutsRef.current = delays.map(delay =>
      setTimeout(() => {
        videoRef.current?.enterPictureInPicture();
      }, delay),
    );
  }, [clearPipTimeouts]);

  const tryStartPip = useCallback(() => {
    if (pendingPipRef.current && loadedRef.current) requestPip();
  }, [requestPip]);

  const startPipOneClick = () => {
    pendingPipRef.current = true;
    setPaused(false);
    setStatus('Playing video...');
    tryStartPip();
  };

  useEffect(() => clearPipTimeouts, [clearPipTimeouts]);

  return (
    <View style={styles.container}>
      <Video
        ref={videoRef}
        source={VIDEO_SOURCE}
        style={styles.video}
        resizeMode="contain"
        paused={paused}
        controls
        playInBackground
        playWhenInactive
        enterPictureInPictureOnLeave
        ignoreSilentSwitch="ignore"
        onLoad={() => {
          loadedRef.current = true;
          tryStartPip();
        }}
        onReadyForDisplay={() => {
          loadedRef.current = true;
          tryStartPip();
        }}
        onProgress={tryStartPip}
        onPictureInPictureStatusChanged={({ isActive }) => {
          setPipActive(isActive);
          setStatus(isActive ? 'PiP active' : 'Inline playback');
          if (isActive) clearPipTimeouts();
        }}
        onRestoreUserInterfaceForPictureInPictureStop={() => {
          videoRef.current?.restoreUserInterfaceForPictureInPictureStopCompleted(
            true,
          );
        }}
        onError={error => {
          pendingPipRef.current = false;
          clearPipTimeouts();
          setPaused(true);
          setStatus(
            error?.error?.localizedDescription ||
              error?.error?.errorString ||
              'Video error',
          );
        }}
      />

      <Pressable style={styles.button} onPress={startPipOneClick}>
        <Text style={styles.buttonText}>
          {pipActive ? 'PiP Active' : 'Start PiP'}
        </Text>
      </Pressable>
      <Text style={styles.status}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  video: { backgroundColor: '#000', height: 240, width: '100%' },
  button: {
    alignItems: 'center',
    backgroundColor: '#0a7cff',
    borderRadius: 6,
    marginTop: 20,
    padding: 14,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  status: { marginTop: 12, textAlign: 'center' },
});

export default App;
