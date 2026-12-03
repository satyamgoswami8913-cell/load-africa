import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Navigation, RefreshCw, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { authService } from '../../services/authService';

const LiveLocationTracker = () => {
  const [user, setUser] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const watchIdRef = useRef(null);
  const lastUpdateRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    const fetchUser = () => {
      if (isMountedRef.current) {
        setUser(authService.getCurrentUser());
      }
    };
    fetchUser();
    window.addEventListener('user-updated', fetchUser);
    return () => {
      isMountedRef.current = false;
      window.removeEventListener('user-updated', fetchUser);
    };
  }, []);

  const sendLocationToServer = async (lat, lng) => {
    if (lat === null || lat === undefined || lng === null || lng === undefined) return;
    try {
      await api.post('/driver/location', { latitude: lat, longitude: lng });
      if (isMountedRef.current) {
        setErrorMsg(null);
      }
    } catch (err) {
      // The backend returns 403 if the driver is OFFLINE, which is normal.
      if (err.response?.status !== 403) {
        console.warn('[LiveLocationTracker] Could not sync location with backend:', err.message);
      }
    }
  };

  const handleSuccess = useCallback((position) => {
    if (!position?.coords) return;
    const { latitude, longitude } = position.coords;
    if (latitude !== null && latitude !== undefined && longitude !== null && longitude !== undefined) {
      if (isMountedRef.current) {
        setErrorMsg(null);
        setIsRetrying(false);
      }
      const now = Date.now();
      // First update immediately (now - 0 > 15000), subsequent updates every 15s
      if (now - lastUpdateRef.current > 15000) {
        lastUpdateRef.current = now;
        sendLocationToServer(latitude, longitude);
      }
    }
  }, []);

  const requestLocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setErrorMsg('Geolocation is not supported by your browser.');
      return;
    }

    setIsRetrying(true);

    const startContinuousWatcher = () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }

      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          handleSuccess(pos);
        },
        (error) => {
          console.warn('[LiveLocationTracker] watchPosition error:', error.code, error.message);
          // Only show error if permission is strictly denied
          if (error.code === error.PERMISSION_DENIED) {
            if (isMountedRef.current) {
              setErrorMsg('Location access is required to receive nearby loads. Please enable GPS in your browser settings.');
            }
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 5000
        }
      );
    };

    // Step 1: Immediate single shot query to capture initial position without waiting for watch interval
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handleSuccess(pos);
        startContinuousWatcher();
      },
      (error) => {
        console.warn('[LiveLocationTracker] Initial getCurrentPosition failed, falling back to standard accuracy:', error.code);
        
        // If high accuracy failed due to timeout or unavailability on desktop/laptop without GPS chip, retry with low accuracy
        if (error.code === error.TIMEOUT || error.code === error.POSITION_UNAVAILABLE) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              handleSuccess(pos);
              startContinuousWatcher();
            },
            (fallbackErr) => {
              if (!isMountedRef.current) return;
              setIsRetrying(false);
              if (fallbackErr.code === fallbackErr.PERMISSION_DENIED) {
                setErrorMsg('Location access is required to receive nearby loads. Please enable GPS in your browser settings.');
              } else if (fallbackErr.code === fallbackErr.TIMEOUT) {
                setErrorMsg('Location request timed out. Please click Retry Location.');
              } else {
                setErrorMsg('Location is currently unavailable. Please verify GPS settings and click Retry Location.');
              }
            },
            { enableHighAccuracy: false, timeout: 20000, maximumAge: 10000 }
          );
          return;
        }

        if (!isMountedRef.current) return;
        setIsRetrying(false);
        if (error.code === error.PERMISSION_DENIED) {
          setErrorMsg('Location access is required to receive nearby loads. Please enable GPS in your browser settings.');
        } else {
          setErrorMsg('Location request timed out. Please click Retry Location.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000
      }
    );
  }, [handleSuccess]);

  // Monitor Permissions API for automatic recovery when user allows GPS
  useEffect(() => {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' })
        .then((result) => {
          if (result.state === 'granted') {
            setErrorMsg(null);
            requestLocation();
          }
          result.onchange = () => {
            if (result.state === 'granted') {
              setErrorMsg(null);
              requestLocation();
            } else if (result.state === 'denied') {
              setErrorMsg('Location access is required to receive nearby loads. Please enable GPS in your browser settings.');
            }
          };
        })
        .catch(() => {
          // Permissions API query not supported in all browsers; silent fallback
        });
    }
  }, [requestLocation]);

  useEffect(() => {
    if (!user || user.role !== 'DRIVER') return;
    requestLocation();

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [user, requestLocation]);

  // If there's an error (e.g. permission denied), show the interactive banner with retry button
  if (errorMsg) {
    return (
      <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 mb-4 rounded-xl shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-in fade-in duration-200">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold uppercase tracking-wider text-red-800 text-[11px]">Location Access Required</p>
            <p className="font-medium text-slate-700 mt-0.5">{errorMsg}</p>
          </div>
        </div>
        <button
          onClick={() => {
            setErrorMsg(null);
            requestLocation();
          }}
          disabled={isRetrying}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-black text-xs rounded-xl uppercase tracking-wider transition-colors shadow-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          {isRetrying ? (
            <><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Checking GPS...</>
          ) : (
            <><Navigation className="h-3.5 w-3.5" /> Retry Location</>
          )}
        </button>
      </div>
    );
  }

  return null;
};

export default LiveLocationTracker;
