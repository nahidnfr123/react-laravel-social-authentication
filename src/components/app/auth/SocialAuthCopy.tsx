import { Button, Space, message } from "antd";
import { FacebookFilled, GithubOutlined, GoogleOutlined } from "@ant-design/icons";
import { useState, useEffect } from "react";

export const SocialAuthCopy = () => {
    const [loading, setLoading] = useState<string | null>(null);

    useEffect(() => {
        // Listen for messages from the popup window
        const handleMessage = (event: MessageEvent) => {
            // Verify the origin for security
            if (event.origin !== window.location.origin) {
                return;
            }

            if (event.data.type === 'SOCIAL_AUTH_SUCCESS') {
                const { token, user } = event.data;
                
                // Store the token
                localStorage.setItem('authToken', token);
                localStorage.setItem('user', JSON.stringify(user));
                
                message.success('Login successful!');
                setLoading(null);
                
                // Redirect to dashboard
                window.location.href = '/';
            } else if (event.data.type === 'SOCIAL_AUTH_ERROR') {
                message.error(event.data.error || 'Authentication failed');
                setLoading(null);
            }
        };

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, []);

    const handleSocialLogin = (provider: string) => {
        setLoading(provider);
        
        const width = 600;
        const height = 700;
        const left = (window.innerWidth - width) / 2;
        const top = (window.innerHeight - height) / 2;

        // Open OAuth flow in popup
        const popup = window.open(
            `http://localhost:8000/api/auth/social/${provider}`,
            'OAuth Login',
            `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,location=no,status=no`
        );

        // Check if popup was blocked
        if (!popup) {
            message.error('Popup was blocked. Please allow popups for this site.');
            setLoading(null);
            return;
        }

        // Poll to check if popup is closed
        const pollTimer = setInterval(() => {
            if (popup.closed) {
                clearInterval(pollTimer);
                setLoading(null);
            }
        }, 500);
    };

    const providers = [
        { name: 'google', icon: <GoogleOutlined />, color: '#db4437' },
        { name: 'facebook', icon: <FacebookFilled />, color: '#3b5998' },
        { name: 'github', icon: <GithubOutlined />, color: '#333' },
    ];

    return (
        <div style={{ maxWidth: '100%', margin: '0 auto', textAlign: 'center', padding: '20px' }}>
            <h2>Continue with:</h2>
            <Space direction="horizontal" style={{ width: '100%' }}>
                {providers.map((provider) => (
                    <Button
                        key={provider.name}
                        type="primary"
                        icon={provider.icon}
                        size="large"
                        loading={loading === provider.name}
                        onClick={() => handleSocialLogin(provider.name)}
                        style={{ 
                            marginBottom: '6px', 
                            backgroundColor: provider.color, 
                            borderColor: provider.color 
                        }}
                    >
                        {provider.name.charAt(0).toUpperCase() + provider.name.slice(1)}
                    </Button>
                ))}
            </Space>
        </div>
    );
};