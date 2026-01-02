// SocialAuthCallback.tsx
import {useEffect, useState} from 'react';
import {useParams} from 'react-router-dom';
import {Spin} from 'antd';
import {LoadingOutlined} from '@ant-design/icons';
import {API_BASE_URL} from "../../../consts.ts";

const SocialAuthCallback = () => {
  const {provider} = useParams<{ provider: string }>();
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [message, setMessage] = useState('Processing authentication...');

  useEffect(() => {
    const handleCallback = async () => {
      try {
        console.log('Callback started for provider:', provider);
        console.log('Current URL:', window.location.href);
        console.log('Query params:', window.location.search);

        // Call your Laravel backend callback endpoint with all query parameters
        const response = await fetch(
          `${API_BASE_URL}/api/auth/social/${provider}/callback${window.location.search}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
            },
            // credentials: 'include',
          }
        );

        const result = await response.json();

        if (result.success && result.data) {
          setStatus('success');
          setMessage('Authentication successful! Closing window...');

          if (result.data.token) {
            localStorage.setItem('token', result.data.token);
          }

          // Check if we're in a popup window
          if (window.opener && !window.opener.closed) {
            console.log('Sending message to parent window');

            // Send success message to parent window
            window.opener.postMessage({
              type: 'SOCIAL_AUTH_SUCCESS',
              token: result.data.token,
              user: result.data.user
            }, window.location.origin);

            // Close popup after a short delay
            setTimeout(() => {
              window.close();
            }, 1000);
          } else {
            // Not in popup - store directly and redirect
            console.log('Not in popup, storing directly');
            if (result.data.token) {
              localStorage.setItem('token', result.data.token);
            }
            if (result.data.user) {
              localStorage.setItem('user', JSON.stringify(result.data.user));
            }

            // Redirect to dashboard
            setTimeout(() => {
              window.location.href = '/';
            }, 1000);
          }
        } else {
          setStatus('error');
          setMessage(result.message || 'Authentication failed');

          if (window.opener && !window.opener.closed) {
            window.opener.postMessage({
              type: 'SOCIAL_AUTH_ERROR',
              error: result.message || 'Authentication failed'
            }, window.location.origin);

            setTimeout(() => {
              window.close();
            }, 2000);
          }
        }
      } catch (error) {
        console.error('Callback error:', error);
        setStatus('error');
        setMessage('An error occurred during authentication');

        if (window.opener && !window.opener.closed) {
          window.opener.postMessage({
            type: 'SOCIAL_AUTH_ERROR',
            error: 'An error occurred during authentication'
          }, window.location.origin);

          setTimeout(() => {
            window.close();
          }, 2000);
        }
      }
    };

    if (provider) {
      handleCallback();
    }
  }, [provider]);

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      flexDirection: 'column',
      gap: '20px',
      padding: '20px',
      textAlign: 'center'
    }}>
      {status === 'processing' && (
        <>
          <Spin indicator={<LoadingOutlined style={{fontSize: 48}} spin/>}/>
          <h2>{message}</h2>
          <p>Please wait while we complete your {provider} authentication...</p>
        </>
      )}

      {status === 'success' && (
        <>
          <div style={{fontSize: 48, color: '#52c41a'}}>✓</div>
          <h2>{message}</h2>
          <p>You will be redirected shortly...</p>
        </>
      )}

      {status === 'error' && (
        <>
          <div style={{fontSize: 48, color: '#ff4d4f'}}>✗</div>
          <h2>Authentication Failed</h2>
          <p>{message}</p>
          <p>This window will close automatically...</p>
        </>
      )}
    </div>
  );
};

export default SocialAuthCallback;